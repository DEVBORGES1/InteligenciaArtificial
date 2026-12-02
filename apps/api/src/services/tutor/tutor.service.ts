import { logger } from '../../config/logger.js';
import type { DbClient } from '../../config/supabase.js';
import {
  NOT_FOUND_ANSWER,
  TUTOR_ANSWER_SCHEMA,
  tutorSystemPrompt,
  tutorUserTurn,
} from '../../prompts/tutor.js';
import {
  conversationsRepository,
  type ConversationDto,
  type MessageDto,
  type TutorModeValue,
} from '../../repositories/conversations.repository.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { AppError } from '../../utils/app-error.js';
import { generateJson, type ChatTurn } from '../ai/gemini-chat.js';
import { retrieveChunks } from '../rag/retrieval.service.js';
import { resolveCitations, tutorAnswerSchema } from './citations.js';

export interface TutorContext {
  db: DbClient;
  userId: string;
}

/** Previous turns sent to the model (the passages go only with the new question). */
const HISTORY_TURNS = 10;
const QUOTE_LENGTH = 600;
const TITLE_LENGTH = 80;

async function requireConversation(db: DbClient, id: string): Promise<ConversationDto> {
  const conversation = await conversationsRepository.findById(db, id);
  if (!conversation) throw AppError.notFound('Conversa não encontrada.');
  return conversation;
}

const titleFrom = (question: string) =>
  question.length > TITLE_LENGTH ? `${question.slice(0, TITLE_LENGTH - 1).trimEnd()}…` : question;

export const tutorService = {
  async list(ctx: TutorContext, notebookId: string) {
    const notebook = await notebooksRepository.findById(ctx.db, notebookId);
    if (!notebook) throw AppError.notFound('Caderno não encontrado.');
    return conversationsRepository.listByNotebook(ctx.db, notebookId);
  },

  async create(
    ctx: TutorContext,
    notebookId: string,
    input: { mode: TutorModeValue; title?: string | undefined },
  ) {
    const notebook = await notebooksRepository.findById(ctx.db, notebookId);
    if (!notebook) throw AppError.notFound('Caderno não encontrado.');
    return conversationsRepository.create(ctx.db, {
      user_id: ctx.userId,
      notebook_id: notebookId,
      mode: input.mode,
      title: input.title ?? null,
    });
  },

  async messages(ctx: TutorContext, conversationId: string) {
    await requireConversation(ctx.db, conversationId);
    return conversationsRepository.listMessages(ctx.db, conversationId);
  },

  async rename(ctx: TutorContext, conversationId: string, title: string) {
    const updated = await conversationsRepository.update(ctx.db, conversationId, { title });
    if (!updated) throw AppError.notFound('Conversa não encontrada.');
    return updated;
  },

  async remove(ctx: TutorContext, conversationId: string) {
    const removed = await conversationsRepository.remove(ctx.db, conversationId);
    if (!removed) throw AppError.notFound('Conversa não encontrada.');
  },

  /**
   * Answers a question with the notebook's materials: retrieves passages,
   * asks the model for a cited JSON answer, keeps only citations of retrieved
   * passages and stores both messages. Nothing is stored when it fails.
   */
  async ask(
    ctx: TutorContext,
    conversationId: string,
    input: { content: string; sourceIds?: string[] | undefined },
  ): Promise<{ conversation: ConversationDto; question: MessageDto; answer: MessageDto }> {
    const conversation = await requireConversation(ctx.db, conversationId);
    const history = await conversationsRepository.listMessages(ctx.db, conversationId);
    const started = Date.now();

    const chunks = await retrieveChunks(ctx.db, conversation.notebookId, input.content, {
      sourceIds: input.sourceIds,
    });

    let answerText = NOT_FOUND_ANSWER;
    let citations: ReturnType<typeof resolveCitations>['citations'] = [];
    let answeredFromSources = false;
    let model: string | null = null;
    let usage: Record<string, number | null> = {};

    if (chunks.length > 0) {
      const turns: ChatTurn[] = [
        ...history.slice(-HISTORY_TURNS).map((message): ChatTurn => ({
          role: message.role === 'user' ? 'user' : 'model',
          text: message.content,
        })),
        { role: 'user', text: tutorUserTurn(input.content, chunks) },
      ];
      const result = await generateJson({
        system: tutorSystemPrompt(conversation.mode),
        turns,
        schema: TUTOR_ANSWER_SCHEMA,
      });

      let parsed;
      try {
        parsed = tutorAnswerSchema.parse(JSON.parse(result.json));
      } catch {
        logger.warn({ model: result.model }, 'Tutor answer failed validation');
        throw new AppError(
          503,
          'SERVICE_UNAVAILABLE',
          'O tutor não conseguiu formular uma resposta. Tente novamente.',
        );
      }
      const resolved = resolveCitations(parsed, chunks);
      answerText = resolved.text;
      citations = resolved.citations;
      answeredFromSources = resolved.answeredFromSources;
      model = result.model;
      usage = result.usage;
    }

    // Both messages are stored only after a usable answer exists.
    const question = await conversationsRepository.addMessage(ctx.db, {
      user_id: ctx.userId,
      conversation_id: conversationId,
      role: 'user',
      content: input.content,
      selected_source_ids: input.sourceIds ?? [],
    });
    let answer: MessageDto;
    try {
      answer = await conversationsRepository.addMessage(
        ctx.db,
        {
          user_id: ctx.userId,
          conversation_id: conversationId,
          role: 'assistant',
          content: answerText,
          metadata: {
            model,
            answeredFromSources,
            retrievedChunks: chunks.length,
            latencyMs: Date.now() - started,
            usage,
          },
        },
        citations.map(({ index, chunk }) => ({
          citation_index: index,
          chunk_id: chunk.chunkId,
          source_id: chunk.sourceId,
          quote: chunk.content.slice(0, QUOTE_LENGTH),
          page_number: chunk.pageNumber,
          slide_number: chunk.slideNumber,
          similarity: chunk.similarity,
        })),
      );
    } catch (error) {
      await conversationsRepository.removeMessage(ctx.db, question.id).catch(() => undefined);
      throw error;
    }

    const updated =
      (await conversationsRepository.update(ctx.db, conversationId, {
        ...(conversation.title ? {} : { title: titleFrom(input.content) }),
      })) ?? conversation;
    await notebooksRepository.update(ctx.db, conversation.notebookId, {});

    return { conversation: updated, question, answer };
  },
};

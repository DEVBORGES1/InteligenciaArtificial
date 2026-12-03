import { logger } from '../../config/logger.js';
import type { DbClient } from '../../config/supabase.js';
import {
  FLASHCARD_SCHEMA,
  FLASHCARD_SYSTEM,
  MATERIAL_LABEL,
  MATERIAL_SCHEMA,
  flashcardUserTurn,
  materialSystemPrompt,
  materialUserTurn,
  type MaterialType,
} from '../../prompts/study.js';
import { chunkLabel } from '../../prompts/tutor.js';
import {
  studyRepository,
  type CardReference,
  type Difficulty,
  type FlashcardDto,
  type MaterialDto,
} from '../../repositories/study.repository.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { AppError } from '../../utils/app-error.js';
import { z } from 'zod';
import { generateJson } from '../ai/gemini-chat.js';
import { loadCoverage } from '../rag/coverage.service.js';
import { retrieveChunks, type RetrievedChunk } from '../rag/retrieval.service.js';
import { numberReferences } from './references.js';

export interface StudyContext {
  db: DbClient;
  userId: string;
}

const materialAnswerSchema = z.object({
  title: z.string().trim().min(1).max(300),
  sections: z
    .array(
      z.object({
        heading: z.string().trim().min(1).max(300),
        text: z.string().trim().min(1).max(8000),
        citations: z.array(z.string()).max(50).default([]),
      }),
    )
    .min(1)
    .max(40),
});

const cardSchema = z.object({
  front: z.string().trim().min(1),
  back: z.string().trim().min(1),
  difficulty: z.enum(['easy', 'medium', 'hard']).catch('medium'),
  citations: z.array(z.string()).max(20).default([]),
});

// Cards are validated one by one: a malformed card is dropped, not the whole batch.
const flashcardAnswerSchema = z.object({ cards: z.array(z.unknown()).max(40) });

const invalidAnswer = () =>
  new AppError(503, 'SERVICE_UNAVAILABLE', 'A IA não conseguiu gerar o material. Tente novamente.');

function parseModelJson<S extends z.ZodType>(schema: S, json: string): z.infer<S> {
  try {
    return schema.parse(JSON.parse(json));
  } catch {
    logger.warn('Study generation failed validation');
    throw invalidAnswer();
  }
}

async function requireNotebook(db: DbClient, notebookId: string) {
  const notebook = await notebooksRepository.findById(db, notebookId);
  if (!notebook) throw AppError.notFound('Caderno não encontrado.');
  return notebook;
}

/** Sources actually used: the ones that contributed passages. */
const usedSourceIds = (chunks: RetrievedChunk[]) => [...new Set(chunks.map((c) => c.sourceId))];

export const studyService = {
  async listMaterials(ctx: StudyContext, notebookId: string) {
    await requireNotebook(ctx.db, notebookId);
    return studyRepository.listMaterials(ctx.db, notebookId);
  },

  async getMaterial(ctx: StudyContext, id: string): Promise<MaterialDto> {
    const material = await studyRepository.findMaterial(ctx.db, id);
    if (!material) throw AppError.notFound('Material não encontrado.');
    return material;
  },

  async removeMaterial(ctx: StudyContext, id: string) {
    if (!(await studyRepository.removeMaterial(ctx.db, id))) {
      throw AppError.notFound('Material não encontrado.');
    }
  },

  /** Generates a summary, guide, concepts, glossary or review from the notebook's sources. */
  async generateMaterial(
    ctx: StudyContext,
    notebookId: string,
    input: { type: MaterialType; topic?: string | undefined; sourceIds?: string[] | undefined },
  ): Promise<MaterialDto> {
    await requireNotebook(ctx.db, notebookId);

    const chunks =
      input.type === 'topic_summary' && input.topic
        ? await retrieveChunks(ctx.db, notebookId, input.topic, {
            sourceIds: input.sourceIds,
            limit: 20,
            minSimilarity: 0.5,
          })
        : await loadCoverage(ctx.db, notebookId, { sourceIds: input.sourceIds });

    if (chunks.length === 0) {
      throw AppError.badRequest(
        'Não encontrei nos materiais deste caderno conteúdo sobre esse tópico.',
      );
    }

    const result = await generateJson({
      system: materialSystemPrompt(input.type),
      turns: [{ role: 'user', text: materialUserTurn(chunks, input.topic) }],
      schema: MATERIAL_SCHEMA,
      maxOutputTokens: 8192,
    });
    const parsed = parseModelJson(materialAnswerSchema, result.json);

    const numbered = numberReferences(
      parsed.sections.map((section) => section.text),
      parsed.sections.map((section) => section.citations),
      chunks,
    );
    // A material with no verifiable reference at all is not stored: nothing grounds it.
    if (numbered.references.length === 0) throw invalidAnswer();

    const title = input.topic
      ? `${MATERIAL_LABEL[input.type]}: ${input.topic}`.slice(0, 300)
      : parsed.title || MATERIAL_LABEL[input.type];

    return studyRepository.createMaterial(ctx.db, {
      user_id: ctx.userId,
      notebook_id: notebookId,
      type: input.type,
      title,
      content: {
        sections: parsed.sections.map((section, i) => ({
          heading: section.heading,
          text: numbered.texts[i]!,
          references: numbered.perText[i]!,
        })),
        references: numbered.references,
      },
      source_ids: usedSourceIds(chunks),
    });
  },

  async listFlashcards(ctx: StudyContext, notebookId: string) {
    await requireNotebook(ctx.db, notebookId);
    return studyRepository.listFlashcards(ctx.db, notebookId);
  },

  /** Creates flashcards; cards the model cannot ground in a passage are discarded. */
  async generateFlashcards(
    ctx: StudyContext,
    notebookId: string,
    input: { count: number; topic?: string | undefined; sourceIds?: string[] | undefined },
  ): Promise<FlashcardDto[]> {
    await requireNotebook(ctx.db, notebookId);

    const chunks = input.topic
      ? await retrieveChunks(ctx.db, notebookId, input.topic, {
          sourceIds: input.sourceIds,
          limit: 20,
          minSimilarity: 0.5,
        })
      : await loadCoverage(ctx.db, notebookId, { sourceIds: input.sourceIds });
    if (chunks.length === 0) {
      throw AppError.badRequest(
        'Não encontrei nos materiais deste caderno conteúdo sobre esse tópico.',
      );
    }

    const result = await generateJson({
      system: FLASHCARD_SYSTEM,
      turns: [{ role: 'user', text: flashcardUserTurn(chunks, input.count, input.topic) }],
      schema: FLASHCARD_SCHEMA,
      maxOutputTokens: 8192,
    });
    const parsed = parseModelJson(flashcardAnswerSchema, result.json);

    const byLabel = new Map(chunks.map((chunk, index) => [chunkLabel(index), chunk]));
    const seen = new Set<string>();
    const rows = [];
    for (const raw of parsed.cards) {
      const checked = cardSchema.safeParse(raw);
      if (!checked.success) continue;
      const card = checked.data;
      const key = card.front.toLowerCase();
      if (seen.has(key)) continue;
      const references: CardReference[] = [];
      for (const label of card.citations) {
        const chunk = byLabel.get(label.replace(/[[\]\s]/g, ''));
        if (
          !chunk ||
          references.some(
            (r) =>
              r.sourceId === chunk.sourceId &&
              r.pageNumber === chunk.pageNumber &&
              r.slideNumber === chunk.slideNumber,
          )
        )
          continue;
        references.push({
          sourceId: chunk.sourceId,
          sourceTitle: chunk.sourceTitle,
          pageNumber: chunk.pageNumber,
          slideNumber: chunk.slideNumber,
        });
      }
      if (references.length === 0) continue;
      seen.add(key);
      rows.push({
        user_id: ctx.userId,
        notebook_id: notebookId,
        front: card.front.slice(0, 2000),
        back: card.back.slice(0, 4000),
        difficulty: card.difficulty,
        source_references: references.slice(0, 3),
      });
      if (rows.length >= input.count) break;
    }
    if (rows.length === 0) throw invalidAnswer();

    return studyRepository.createFlashcards(ctx.db, rows);
  },

  async updateFlashcard(
    ctx: StudyContext,
    id: string,
    patch: {
      front?: string | undefined;
      back?: string | undefined;
      difficulty?: Difficulty | undefined;
    },
  ) {
    const clean = Object.fromEntries(Object.entries(patch).filter(([, v]) => v !== undefined));
    const updated = await studyRepository.updateFlashcard(ctx.db, id, clean);
    if (!updated) throw AppError.notFound('Flashcard não encontrado.');
    return updated;
  },

  /** Registers one review; the student's self-rating becomes the card difficulty. */
  async reviewFlashcard(ctx: StudyContext, id: string, rating?: Difficulty) {
    const card = await studyRepository.findFlashcard(ctx.db, id);
    if (!card) throw AppError.notFound('Flashcard não encontrado.');
    const updated = await studyRepository.updateFlashcard(ctx.db, id, {
      review_count: card.reviewCount + 1,
      last_reviewed_at: new Date().toISOString(),
      ...(rating && { difficulty: rating }),
    });
    if (!updated) throw AppError.notFound('Flashcard não encontrado.');
    return updated;
  },

  async removeFlashcard(ctx: StudyContext, id: string) {
    if (!(await studyRepository.removeFlashcard(ctx.db, id))) {
      throw AppError.notFound('Flashcard não encontrado.');
    }
  },
};

import { vi } from 'vitest';
import type { NotebookDto } from '@/services/notebooks';
import type { SourceDto } from '@/services/sources';
import type { AttemptResult, QuestionDto, QuizSummaryDto } from '@/services/quizzes';
import type { FlashcardDto, MaterialDto } from '@/services/study';
import type { ConversationDto, MessageDto } from '@/services/tutor';

const json = (status: number, body: unknown) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

const notFound = (what: string) =>
  json(404, { error: { code: 'NOT_FOUND', message: `${what} não encontrado.` } });

const TYPES: Record<string, SourceDto['type']> = {
  pdf: 'pdf',
  docx: 'docx',
  pptx: 'pptx',
  txt: 'txt',
  md: 'md',
};

/**
 * In-memory stand-in for the notebooks and sources endpoints of the REST API.
 * New sources start as `pending` and are `ready` in the next listing, like a
 * finished background job. Any other request fails like an unreachable network.
 */
export function createFakeNotebooksApi(
  initial: NotebookDto[] = [],
  initialSources: SourceDto[] = [],
) {
  let notebooks = [...initial];
  let sources = [...initialSources];
  let conversations: ConversationDto[] = [];
  let messages: (MessageDto & { conversationId: string })[] = [];
  let materials: MaterialDto[] = [];
  let flashcards: FlashcardDto[] = [];
  let quizzes: QuizSummaryDto[] = [];
  let attempts: AttemptResult[] = [];
  let sequence = 0;
  const pendingUploads = new Map<string, { size: number }>();
  const now = () => new Date(Date.UTC(2026, 11, 2, 12, 0, ++sequence)).toISOString();

  function newSource(notebookId: string, partial: Partial<SourceDto>): SourceDto {
    const at = now();
    return {
      id: `src-${sequence}`,
      notebookId,
      title: '',
      type: 'txt',
      status: 'pending',
      originalUrl: null,
      mimeType: null,
      sizeBytes: null,
      pageCount: null,
      chunkCount: 0,
      embeddedCount: 0,
      errorMessage: null,
      processedAt: null,
      createdAt: at,
      updatedAt: at,
      ...partial,
    };
  }

  const fetchMock = vi.fn(async (input: RequestInfo | URL, init: RequestInit = {}) => {
    const url = new URL(String(input), 'http://localhost');
    const method = (init.method ?? 'GET').toUpperCase();
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : {};

    const notebookConversations = /\/notebooks\/([^/]+)\/conversations$/.exec(url.pathname);
    if (notebookConversations) {
      const notebookId = notebookConversations[1]!;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (method === 'GET') {
        return json(200, { data: conversations.filter((c) => c.notebookId === notebookId) });
      }
      const at = now();
      const created: ConversationDto = {
        id: `conv-${sequence}`,
        notebookId,
        title: null,
        mode: body.mode ?? 'chat',
        createdAt: at,
        updatedAt: at,
      };
      conversations = [created, ...conversations];
      return json(201, { data: created });
    }

    const conversationMatch = /\/conversations\/([^/]+)(\/messages)?$/.exec(url.pathname);
    if (conversationMatch) {
      const [, conversationId, isMessages] = conversationMatch;
      const conversation = conversations.find((c) => c.id === conversationId);
      if (!conversation) return notFound('Conversa');
      if (!isMessages && method === 'DELETE') {
        conversations = conversations.filter((c) => c.id !== conversationId);
        messages = messages.filter((m) => m.conversationId !== conversationId);
        return json(204, null);
      }
      if (method === 'GET') {
        return json(200, { data: messages.filter((m) => m.conversationId === conversationId) });
      }
      // POST a question. "falha" simulates an AI outage; "bolo" is not in the materials.
      if (/falha/i.test(body.content)) {
        return json(503, {
          error: { code: 'SERVICE_UNAVAILABLE', message: 'O tutor está indisponível no momento.' },
        });
      }
      const source = sources.find(
        (item) => item.notebookId === conversation.notebookId && item.embeddedCount > 0,
      );
      const covered = !/bolo/i.test(body.content) && source;
      const question = {
        id: `msg-${++sequence}`,
        conversationId: conversationId!,
        role: 'user' as const,
        content: body.content,
        selectedSourceIds: body.sourceIds ?? [],
        answeredFromSources: null,
        citations: [],
        createdAt: now(),
      };
      const answer = {
        id: `msg-${++sequence}`,
        conversationId: conversationId!,
        role: 'assistant' as const,
        content: covered
          ? `**Resposta** sobre ${body.content} [1].\n\n- primeiro ponto\n- segundo ponto`
          : 'Não encontrei nos seus materiais deste caderno informações sobre isso.',
        selectedSourceIds: [],
        answeredFromSources: Boolean(covered),
        citations: covered
          ? [
              {
                index: 1,
                chunkId: 'chunk-1',
                sourceId: source.id,
                sourceTitle: source.title,
                quote: `Trecho citado de ${source.title}.`,
                pageNumber: 2,
                slideNumber: null,
              },
            ]
          : [],
        createdAt: now(),
      };
      messages = [...messages, question, answer];
      const updated = {
        ...conversation,
        title: conversation.title ?? body.content,
        updatedAt: now(),
      };
      conversations = conversations.map((c) => (c.id === conversationId ? updated : c));
      return json(201, { data: { conversation: updated, question, answer } });
    }

    const materialsList = /\/notebooks\/([^/]+)\/materials$/.exec(url.pathname);
    if (materialsList) {
      const notebookId = materialsList[1]!;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (method === 'GET') {
        return json(200, { data: materials.filter((m) => m.notebookId === notebookId) });
      }
      if (/falha/i.test(body.topic ?? '')) {
        return json(503, {
          error: { code: 'SERVICE_UNAVAILABLE', message: 'A IA não conseguiu gerar o material.' },
        });
      }
      const created: MaterialDto = {
        id: `mat-${++sequence}`,
        notebookId,
        type: body.type,
        title: body.topic ? `Resumo: ${body.topic}` : 'Resumo da mitose',
        content: {
          sections: [{ heading: 'Fases', text: 'A mitose tem quatro fases [1].', references: [1] }],
          references: [
            {
              index: 1,
              sourceId: 'src-pdf',
              sourceTitle: 'Mitose.pdf',
              pageNumber: 2,
              slideNumber: null,
              quote: 'Prófase, metáfase, anáfase e telófase.',
            },
          ],
        },
        sourceIds: ['src-pdf'],
        createdAt: now(),
      };
      materials = [created, ...materials];
      return json(201, { data: created });
    }

    const materialItem = /\/materials\/([^/]+)$/.exec(url.pathname);
    if (materialItem && method === 'DELETE') {
      materials = materials.filter((m) => m.id !== materialItem[1]);
      return json(204, null);
    }

    const flashcardsList = /\/notebooks\/([^/]+)\/flashcards(\/generate)?$/.exec(url.pathname);
    if (flashcardsList) {
      const [, notebookId, isGenerate] = flashcardsList;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (!isGenerate) {
        return json(200, { data: flashcards.filter((c) => c.notebookId === notebookId) });
      }
      const created = Array.from({ length: Math.min(body.count ?? 10, 2) }, (_, i) => ({
        id: `card-${++sequence}`,
        notebookId: notebookId!,
        front: `Pergunta ${i + 1}?`,
        back: `Resposta ${i + 1}`,
        difficulty: 'medium' as const,
        references: [
          { sourceId: 'src-pdf', sourceTitle: 'Mitose.pdf', pageNumber: 2, slideNumber: null },
        ],
        reviewCount: 0,
        lastReviewedAt: null,
        createdAt: now(),
      }));
      flashcards = [...flashcards, ...created];
      return json(201, { data: created });
    }

    const flashcardItem = /\/flashcards\/([^/]+)(\/review)?$/.exec(url.pathname);
    if (flashcardItem) {
      const [, cardId, isReview] = flashcardItem;
      const card = flashcards.find((c) => c.id === cardId);
      if (!card) return notFound('Flashcard');
      if (method === 'DELETE') {
        flashcards = flashcards.filter((c) => c.id !== cardId);
        return json(204, null);
      }
      const updated: FlashcardDto = isReview
        ? {
            ...card,
            reviewCount: card.reviewCount + 1,
            lastReviewedAt: now(),
            difficulty: body.rating ?? card.difficulty,
          }
        : { ...card, ...body };
      flashcards = flashcards.map((c) => (c.id === cardId ? updated : c));
      return json(200, { data: updated });
    }

    const quizQuestions: QuestionDto[] = [1, 2].map((position) => ({
      id: `q-${position}`,
      position,
      statement: `Questão ${position}?`,
      options: ['Alfa', 'Beta', 'Gama', 'Delta'],
      topic: 'Mitose',
      difficulty: 'easy',
      references: [
        { sourceId: 'src-pdf', sourceTitle: 'Mitose.pdf', pageNumber: 2, slideNumber: null },
      ],
    }));

    if (/\/dashboard$/.test(url.pathname)) {
      const deckIds = [...new Set(flashcards.map((card) => card.notebookId))];
      return json(200, {
        data: {
          flashcardDecks: deckIds.map((notebookId) => {
            const cards = flashcards.filter((card) => card.notebookId === notebookId);
            return {
              notebookId,
              notebookTitle: notebooks.find((nb) => nb.id === notebookId)?.title ?? '',
              cardCount: cards.length,
              reviewedCount: cards.filter((card) => card.reviewCount > 0).length,
              lastReviewedAt: null,
            };
          }),
          topics: attempts.length
            ? [{ topic: 'Mitose', notebookTitle: 'Citologia', answered: 4, correct: 1 }]
            : [],
          evolution: [...attempts].reverse().map((a) => ({
            attemptId: a.id,
            quizTitle: 'Simulado de mitose',
            percentage: a.percentage,
            submittedAt: a.submittedAt,
          })),
          activities: attempts.map((a) => ({
            id: `attempt-${a.id}`,
            kind: 'quiz_completed',
            title: `Simulado concluído: ${a.score}/${a.totalQuestions}`,
            notebookTitle: 'Citologia',
            occurredAt: a.submittedAt,
          })),
          quizzes,
        },
      });
    }
    if (/\/quizzes$/.test(url.pathname) && method === 'GET') return json(200, { data: quizzes });
    const notebookQuizzes = /\/notebooks\/([^/]+)\/quizzes$/.exec(url.pathname);
    if (notebookQuizzes) {
      const notebook = notebooks.find((nb) => nb.id === notebookQuizzes[1]);
      if (!notebook) return notFound('Caderno');
      if (/falha/i.test(body.topic ?? '')) {
        return json(503, {
          error: { code: 'SERVICE_UNAVAILABLE', message: 'A IA não conseguiu gerar o simulado.' },
        });
      }
      const created: QuizSummaryDto = {
        id: `quiz-${++sequence}`,
        notebookId: notebook.id,
        notebookTitle: notebook.title,
        title: 'Simulado de mitose',
        difficulty: body.difficulty,
        questionCount: 2,
        createdAt: now(),
        attemptCount: 0,
        bestScore: null,
      };
      quizzes = [created, ...quizzes];
      return json(201, { data: created });
    }
    const quizAttempts = /\/quizzes\/([^/]+)\/attempts$/.exec(url.pathname);
    if (quizAttempts) {
      const quiz = quizzes.find((q) => q.id === quizAttempts[1]);
      if (!quiz) return notFound('Simulado');
      if (method === 'GET')
        return json(200, { data: attempts.filter((a) => a.quizId === quiz.id) });
      // The fake key: option 1 ("Beta") is always the right one.
      const answers = quizQuestions.map((question) => {
        const given = body.answers.find(
          (a: { questionId: string }) => a.questionId === question.id,
        );
        const selectedOption = given?.selectedOption ?? null;
        return {
          questionId: question.id,
          position: question.position,
          statement: question.statement,
          options: question.options,
          selectedOption,
          correctOption: 1,
          isCorrect: selectedOption === 1,
          explanation: 'Beta é a correta.',
          topic: question.topic,
          references: question.references,
        };
      });
      const score = answers.filter((a) => a.isCorrect).length;
      const attempt: AttemptResult = {
        id: `att-${++sequence}`,
        quizId: quiz.id,
        score,
        totalQuestions: 2,
        percentage: (score / 2) * 100,
        submittedAt: now(),
        answers,
      };
      attempts = [attempt, ...attempts];
      return json(201, { data: attempt });
    }
    const attemptItem = /\/attempts\/([^/]+)$/.exec(url.pathname);
    if (attemptItem) {
      const attempt = attempts.find((a) => a.id === attemptItem[1]);
      return attempt ? json(200, { data: attempt }) : notFound('Tentativa');
    }
    const quizItem = /\/quizzes\/([^/]+)$/.exec(url.pathname);
    if (quizItem) {
      const quiz = quizzes.find((q) => q.id === quizItem[1]);
      if (!quiz) return notFound('Simulado');
      if (method === 'DELETE') {
        quizzes = quizzes.filter((q) => q.id !== quiz.id);
        return json(204, null);
      }
      return json(200, { data: { quiz, questions: quizQuestions } });
    }

    const search = /\/notebooks\/([^/]+)\/search$/.exec(url.pathname);
    if (search) {
      // Fake relevance: every indexed source "matches" unless the query mentions "bolo".
      const candidates = sources.filter(
        (source) =>
          source.notebookId === search[1] &&
          source.embeddedCount > 0 &&
          (!body.sourceIds || body.sourceIds.includes(source.id)),
      );
      const results = /bolo/i.test(body.query)
        ? []
        : candidates.map((source, index) => ({
            chunkId: `chunk-${source.id}`,
            sourceId: source.id,
            sourceTitle: source.title,
            sourceType: source.type,
            chunkIndex: 0,
            content: `Trecho de ${source.title} sobre ${body.query}`,
            pageNumber: source.type === 'pdf' ? 2 : null,
            slideNumber: source.type === 'pptx' ? 1 : null,
            similarity: 0.8 - index * 0.05,
          }));
      return json(200, { data: { query: body.query.trim(), results } });
    }

    // Direct upload: reserve a path, (Storage is mocked), then register the file.
    const upload = /\/notebooks\/([^/]+)\/sources\/uploads(?:\/([^/]+)\/complete)?$/.exec(
      url.pathname,
    );
    if (upload && method === 'POST') {
      const [, notebookId, sourceId] = upload;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (!sourceId) {
        const id = `src-up-${++sequence}`;
        const extension = (body.fileName as string).split('.').pop()!.toLowerCase();
        pendingUploads.set(id, { size: body.size });
        return json(201, {
          data: {
            sourceId: id,
            path: `user-1/${notebookId}/${id}/file.${extension}`,
            contentType: extension === 'pdf' ? 'application/pdf' : 'text/plain',
          },
        });
      }
      const extension = (body.fileName as string).split('.').pop()!.toLowerCase();
      const created = newSource(notebookId!, {
        id: sourceId,
        title: body.fileName,
        type: TYPES[extension] ?? 'txt',
        sizeBytes: pendingUploads.get(sourceId)?.size ?? null,
      });
      sources = [created, ...sources];
      notebooks = notebooks.map((nb) =>
        nb.id === notebookId ? { ...nb, sourceCount: nb.sourceCount + 1 } : nb,
      );
      return json(201, { data: created });
    }

    const notebookSources = /\/notebooks\/([^/]+)\/sources(\/url)?$/.exec(url.pathname);
    if (notebookSources) {
      const [, notebookId, isUrl] = notebookSources;
      if (!notebooks.some((nb) => nb.id === notebookId)) return notFound('Caderno');
      if (method === 'GET') {
        // Jobs queued before this listing have "finished".
        sources = sources.map((source) =>
          source.notebookId === notebookId && source.status === 'pending'
            ? { ...source, status: 'ready', chunkCount: 3, embeddedCount: 3 }
            : source,
        );
        return json(200, { data: sources.filter((source) => source.notebookId === notebookId) });
      }
      if (isUrl) {
        const created = newSource(notebookId!, {
          type: 'url',
          title: body.url,
          originalUrl: body.url,
        });
        sources = [created, ...sources];
        return json(201, { data: created });
      }
      return json(400, { error: { code: 'BAD_REQUEST', message: 'Use o envio direto.' } });
    }

    const sourceMatch = /\/sources\/([^/]+)(\/reprocess)?$/.exec(url.pathname);
    if (sourceMatch) {
      const [, id, reprocess] = sourceMatch;
      const existing = sources.find((source) => source.id === id);
      if (!existing) return notFound('Fonte');
      if (reprocess) {
        const updated = { ...existing, status: 'pending' as const, errorMessage: null };
        sources = sources.map((source) => (source.id === id ? updated : source));
        return json(202, { data: updated });
      }
      if (method === 'PATCH') {
        const updated = { ...existing, title: body.title };
        sources = sources.map((source) => (source.id === id ? updated : source));
        return json(200, { data: updated });
      }
      if (method === 'DELETE') {
        sources = sources.filter((source) => source.id !== id);
        return json(204, null);
      }
    }

    const match = /\/notebooks(?:\/([^/]+))?$/.exec(url.pathname);
    if (!match) throw new TypeError('Network disabled in tests');

    const id = match[1];
    if (!id && method === 'GET') return json(200, { data: notebooks });
    if (!id && method === 'POST') {
      const at = now();
      const created: NotebookDto = {
        id: `nb-${sequence}`,
        title: body.title,
        description: body.description ?? null,
        sourceCount: 0,
        sourceTypes: [],
        lastActivityAt: at,
        createdAt: at,
        updatedAt: at,
      };
      notebooks = [created, ...notebooks];
      return json(201, { data: created });
    }

    const existing = notebooks.find((notebook) => notebook.id === id);
    if (!existing) return notFound('Caderno');
    if (method === 'PATCH') {
      const updated = { ...existing, ...body };
      notebooks = notebooks.map((notebook) => (notebook.id === id ? updated : notebook));
      return json(200, { data: updated });
    }
    if (method === 'DELETE') {
      notebooks = notebooks.filter((notebook) => notebook.id !== id);
      sources = sources.filter((source) => source.notebookId !== id);
      return json(204, null);
    }
    return json(405, { error: { code: 'BAD_REQUEST', message: 'Método não suportado.' } });
  });

  return {
    fetchMock,
    get notebooks() {
      return notebooks;
    },
    get sources() {
      return sources;
    },
    get flashcards() {
      return flashcards;
    },
    get conversations() {
      return conversations;
    },
  };
}

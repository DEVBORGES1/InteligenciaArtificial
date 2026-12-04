/** Pure aggregation of a user's study records into dashboard, performance and history data. */
import { isDue } from '../flashcards/schedule.js';

export interface NotebookRef {
  id: string;
  title: string;
  createdAt: string;
}

export interface Records {
  notebooks: NotebookRef[];
  sources: { id: string; notebookId: string; title: string; type: string; createdAt: string }[];
  materials: { id: string; notebookId: string; title: string; type: string; createdAt: string }[];
  conversations: {
    id: string;
    notebookId: string;
    title: string | null;
    mode: 'chat' | 'teacher';
    createdAt: string;
    updatedAt: string;
  }[];
  flashcards: {
    id: string;
    notebookId: string;
    difficulty: string;
    reviewCount: number;
    lastReviewedAt: string | null;
    createdAt: string;
  }[];
  quizzes: { id: string; notebookId: string; title: string }[];
  attempts: {
    id: string;
    quizId: string;
    score: number;
    totalQuestions: number;
    percentage: number;
    submittedAt: string;
  }[];
  answers: { quizId: string; topic: string | null; isCorrect: boolean }[];
}

export type ActivityKind =
  | 'notebook_created'
  | 'source_added'
  | 'chat'
  | 'summary_generated'
  | 'flashcards_generated'
  | 'quiz_completed';

/** What an activity opens when clicked. */
export type ActivityTarget =
  | { type: 'notebook'; id: string }
  | { type: 'conversation'; id: string }
  | { type: 'material'; id: string }
  | { type: 'flashcards'; id: string }
  | { type: 'attempt'; id: string; quizId: string };

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  notebookId: string | null;
  notebookTitle: string;
  occurredAt: string;
  target: ActivityTarget | null;
  /** Short result shown next to the activity (e.g. "4/5 · 80%"). */
  result: string | null;
}

export interface FlashcardDeck {
  notebookId: string;
  notebookTitle: string;
  cardCount: number;
  reviewedCount: number;
  /** Cards due for review now (never reviewed or past their interval). */
  dueCount: number;
  lastReviewedAt: string | null;
}

export interface TopicStat {
  topic: string;
  notebookId: string;
  notebookTitle: string;
  answered: number;
  correct: number;
}

export interface NotebookPerformance {
  notebookId: string;
  notebookTitle: string;
  answered: number;
  correct: number;
  attempts: number;
}

export interface EvolutionPoint {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  score: number;
  totalQuestions: number;
  percentage: number;
  submittedAt: string;
}

export interface RecentConversation {
  id: string;
  notebookId: string;
  title: string | null;
  mode: 'chat' | 'teacher';
  updatedAt: string;
}

export interface RecentMaterial {
  id: string;
  notebookId: string;
  title: string;
  type: string;
  createdAt: string;
}

export interface DashboardData {
  flashcardDecks: FlashcardDeck[];
  topics: TopicStat[];
  notebookPerformance: NotebookPerformance[];
  evolution: EvolutionPoint[];
  activities: Activity[];
  recent: { conversation: RecentConversation | null; material: RecentMaterial | null };
}

const MAX_ACTIVITIES = 80;
const MAX_EVOLUTION = 30;

const SOURCE_LABEL: Record<string, string> = {
  pdf: 'PDF',
  docx: 'DOCX',
  pptx: 'PPTX',
  txt: 'TXT',
  md: 'Markdown',
  url: 'Página web',
};

const byNewest =
  <T>(pick: (item: T) => string) =>
  (a: T, b: T) =>
    pick(b).localeCompare(pick(a));

export function buildDashboard(records: Records, now: Date = new Date()): DashboardData {
  const notebookTitle = new Map(records.notebooks.map((nb) => [nb.id, nb.title]));
  const titleOf = (id: string) => notebookTitle.get(id) ?? '';
  const quizById = new Map(records.quizzes.map((quiz) => [quiz.id, quiz]));

  // Flashcard decks: only notebooks that have cards.
  const decks = new Map<string, FlashcardDeck>();
  for (const card of records.flashcards) {
    const deck = decks.get(card.notebookId) ?? {
      notebookId: card.notebookId,
      notebookTitle: titleOf(card.notebookId),
      cardCount: 0,
      reviewedCount: 0,
      dueCount: 0,
      lastReviewedAt: null,
    };
    deck.cardCount += 1;
    if (card.reviewCount > 0) deck.reviewedCount += 1;
    if (isDue(card, now)) deck.dueCount += 1;
    if (
      card.lastReviewedAt &&
      (!deck.lastReviewedAt || card.lastReviewedAt > deck.lastReviewedAt)
    ) {
      deck.lastReviewedAt = card.lastReviewedAt;
    }
    decks.set(card.notebookId, deck);
  }

  // Accuracy per notebook (every answer) and per topic (answers with a topic).
  const topics = new Map<string, TopicStat>();
  const perNotebook = new Map<string, NotebookPerformance>();
  for (const answer of records.answers) {
    const quiz = quizById.get(answer.quizId);
    if (!quiz) continue;
    const nb = perNotebook.get(quiz.notebookId) ?? {
      notebookId: quiz.notebookId,
      notebookTitle: titleOf(quiz.notebookId),
      answered: 0,
      correct: 0,
      attempts: 0,
    };
    nb.answered += 1;
    if (answer.isCorrect) nb.correct += 1;
    perNotebook.set(quiz.notebookId, nb);

    const topic = answer.topic?.trim();
    if (!topic) continue;
    const key = `${quiz.notebookId}\u0000${topic.toLowerCase()}`;
    const stat = topics.get(key) ?? {
      topic,
      notebookId: quiz.notebookId,
      notebookTitle: titleOf(quiz.notebookId),
      answered: 0,
      correct: 0,
    };
    stat.answered += 1;
    if (answer.isCorrect) stat.correct += 1;
    topics.set(key, stat);
  }
  for (const attempt of records.attempts) {
    const quiz = quizById.get(attempt.quizId);
    const nb = quiz && perNotebook.get(quiz.notebookId);
    if (nb) nb.attempts += 1;
  }

  const evolution = records.attempts
    .toSorted((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .slice(-MAX_EVOLUTION)
    .map((attempt) => ({
      attemptId: attempt.id,
      quizId: attempt.quizId,
      quizTitle: quizById.get(attempt.quizId)?.title ?? 'Simulado',
      score: attempt.score,
      totalQuestions: attempt.totalQuestions,
      percentage: attempt.percentage,
      submittedAt: attempt.submittedAt,
    }));

  const activities: Activity[] = [
    ...records.notebooks.map((notebook) => ({
      id: `notebook-${notebook.id}`,
      kind: 'notebook_created' as const,
      title: `Caderno criado: ${notebook.title}`,
      notebookId: notebook.id,
      notebookTitle: notebook.title,
      occurredAt: notebook.createdAt,
      target: { type: 'notebook' as const, id: notebook.id },
      result: null,
    })),
    ...records.sources.map((source) => ({
      id: `source-${source.id}`,
      kind: 'source_added' as const,
      title: `${SOURCE_LABEL[source.type] ?? 'Fonte'} adicionado: ${source.title}`,
      notebookId: source.notebookId,
      notebookTitle: titleOf(source.notebookId),
      occurredAt: source.createdAt,
      target: { type: 'notebook' as const, id: source.notebookId },
      result: null,
    })),
    ...records.materials.map((material) => ({
      id: `material-${material.id}`,
      kind: 'summary_generated' as const,
      title: `Material gerado: ${material.title}`,
      notebookId: material.notebookId,
      notebookTitle: titleOf(material.notebookId),
      occurredAt: material.createdAt,
      target: { type: 'material' as const, id: material.id },
      result: null,
    })),
    ...records.conversations.map((conversation) => ({
      id: `chat-${conversation.id}`,
      kind: 'chat' as const,
      title: conversation.title
        ? `Conversa com o tutor: ${conversation.title}`
        : 'Conversa com o tutor',
      notebookId: conversation.notebookId,
      notebookTitle: titleOf(conversation.notebookId),
      occurredAt: conversation.createdAt,
      target: { type: 'conversation' as const, id: conversation.id },
      result: null,
    })),
    ...flashcardBatches(records, titleOf),
    ...records.attempts.map((attempt) => {
      const quiz = quizById.get(attempt.quizId);
      return {
        id: `attempt-${attempt.id}`,
        kind: 'quiz_completed' as const,
        title: `Simulado concluído: ${quiz?.title ?? 'Simulado'}`,
        notebookId: quiz?.notebookId ?? null,
        notebookTitle: quiz ? titleOf(quiz.notebookId) : '',
        occurredAt: attempt.submittedAt,
        target: { type: 'attempt' as const, id: attempt.id, quizId: attempt.quizId },
        result: `${attempt.score}/${attempt.totalQuestions} · ${Math.round(attempt.percentage)}%`,
      };
    }),
  ]
    .toSorted(byNewest((activity) => activity.occurredAt))
    .slice(0, MAX_ACTIVITIES);

  const lastConversation = records.conversations.toSorted(byNewest((c) => c.updatedAt))[0];
  const lastMaterial = records.materials.toSorted(byNewest((m) => m.createdAt))[0];

  return {
    flashcardDecks: [...decks.values()],
    topics: [...topics.values()],
    notebookPerformance: [...perNotebook.values()],
    evolution,
    activities,
    recent: {
      conversation: lastConversation
        ? {
            id: lastConversation.id,
            notebookId: lastConversation.notebookId,
            title: lastConversation.title,
            mode: lastConversation.mode,
            updatedAt: lastConversation.updatedAt,
          }
        : null,
      material: lastMaterial
        ? {
            id: lastMaterial.id,
            notebookId: lastMaterial.notebookId,
            title: lastMaterial.title,
            type: lastMaterial.type,
            createdAt: lastMaterial.createdAt,
          }
        : null,
    },
  };
}

/** Cards created together (same notebook, same minute) count as one "generated" event. */
function flashcardBatches(records: Records, titleOf: (id: string) => string): Activity[] {
  const batches = new Map<string, { notebookId: string; count: number; at: string }>();
  for (const card of records.flashcards) {
    const key = `${card.notebookId}|${card.createdAt.slice(0, 16)}`;
    const batch = batches.get(key) ?? { notebookId: card.notebookId, count: 0, at: card.createdAt };
    batch.count += 1;
    if (card.createdAt > batch.at) batch.at = card.createdAt;
    batches.set(key, batch);
  }
  return [...batches.entries()].map(([key, batch]) => ({
    id: `cards-${key}`,
    kind: 'flashcards_generated' as const,
    title: `${batch.count} ${batch.count === 1 ? 'flashcard gerado' : 'flashcards gerados'}`,
    notebookId: batch.notebookId,
    notebookTitle: titleOf(batch.notebookId),
    occurredAt: batch.at,
    target: { type: 'flashcards' as const, id: batch.notebookId },
    result: null,
  }));
}

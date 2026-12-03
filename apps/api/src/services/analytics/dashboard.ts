/** Pure aggregation of a user's study records into dashboard and performance data. */

export interface NotebookRef {
  id: string;
  title: string;
}

export interface Records {
  notebooks: NotebookRef[];
  sources: { id: string; notebookId: string; title: string; createdAt: string }[];
  materials: { id: string; notebookId: string; title: string; createdAt: string }[];
  conversations: { id: string; notebookId: string; createdAt: string }[];
  flashcards: {
    id: string;
    notebookId: string;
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
  'source_added' | 'chat' | 'summary_generated' | 'flashcards_generated' | 'quiz_completed';

export interface Activity {
  id: string;
  kind: ActivityKind;
  title: string;
  notebookTitle: string;
  occurredAt: string;
}

export interface FlashcardDeck {
  notebookId: string;
  notebookTitle: string;
  cardCount: number;
  reviewedCount: number;
  lastReviewedAt: string | null;
}

export interface TopicStat {
  topic: string;
  notebookTitle: string;
  answered: number;
  correct: number;
}

export interface EvolutionPoint {
  attemptId: string;
  quizTitle: string;
  percentage: number;
  submittedAt: string;
}

export interface DashboardData {
  flashcardDecks: FlashcardDeck[];
  topics: TopicStat[];
  evolution: EvolutionPoint[];
  activities: Activity[];
}

const MAX_ACTIVITIES = 50;
const MAX_EVOLUTION = 30;

export function buildDashboard(records: Records): DashboardData {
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
      lastReviewedAt: null,
    };
    deck.cardCount += 1;
    if (card.reviewCount > 0) deck.reviewedCount += 1;
    if (
      card.lastReviewedAt &&
      (!deck.lastReviewedAt || card.lastReviewedAt > deck.lastReviewedAt)
    ) {
      deck.lastReviewedAt = card.lastReviewedAt;
    }
    decks.set(card.notebookId, deck);
  }

  // Topic accuracy: answers grouped by notebook and topic; answers without topic are skipped.
  const topics = new Map<string, TopicStat>();
  for (const answer of records.answers) {
    const quiz = quizById.get(answer.quizId);
    const topic = answer.topic?.trim();
    if (!quiz || !topic) continue;
    const key = `${quiz.notebookId}\u0000${topic.toLowerCase()}`;
    const stat = topics.get(key) ?? {
      topic,
      notebookTitle: titleOf(quiz.notebookId),
      answered: 0,
      correct: 0,
    };
    stat.answered += 1;
    if (answer.isCorrect) stat.correct += 1;
    topics.set(key, stat);
  }

  const evolution = records.attempts
    .toSorted((a, b) => a.submittedAt.localeCompare(b.submittedAt))
    .slice(-MAX_EVOLUTION)
    .map((attempt) => ({
      attemptId: attempt.id,
      quizTitle: quizById.get(attempt.quizId)?.title ?? 'Simulado',
      percentage: attempt.percentage,
      submittedAt: attempt.submittedAt,
    }));

  const activities: Activity[] = [
    ...records.sources.map((source) => ({
      id: `source-${source.id}`,
      kind: 'source_added' as const,
      title: `Fonte adicionada: ${source.title}`,
      notebookTitle: titleOf(source.notebookId),
      occurredAt: source.createdAt,
    })),
    ...records.materials.map((material) => ({
      id: `material-${material.id}`,
      kind: 'summary_generated' as const,
      title: `Material gerado: ${material.title}`,
      notebookTitle: titleOf(material.notebookId),
      occurredAt: material.createdAt,
    })),
    ...records.conversations.map((conversation) => ({
      id: `chat-${conversation.id}`,
      kind: 'chat' as const,
      title: 'Conversa com o tutor',
      notebookTitle: titleOf(conversation.notebookId),
      occurredAt: conversation.createdAt,
    })),
    ...flashcardBatches(records, titleOf),
    ...records.attempts.map((attempt) => {
      const quiz = quizById.get(attempt.quizId);
      return {
        id: `attempt-${attempt.id}`,
        kind: 'quiz_completed' as const,
        title: `Simulado concluído: ${attempt.score}/${attempt.totalQuestions} (${Math.round(attempt.percentage)}%)`,
        notebookTitle: quiz ? titleOf(quiz.notebookId) : '',
        occurredAt: attempt.submittedAt,
      };
    }),
  ]
    .toSorted((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, MAX_ACTIVITIES);

  return {
    flashcardDecks: [...decks.values()],
    topics: [...topics.values()],
    evolution,
    activities,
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
    notebookTitle: titleOf(batch.notebookId),
    occurredAt: batch.at,
  }));
}

import type { DashboardDto } from '@/services/dashboard';
import type { NotebookDto } from '@/services/notebooks';
import type {
  ActivityItem,
  EvolutionPoint,
  FlashcardDeckSummary,
  NotebookPerformance,
  NotebookSummary,
  QuizSummary,
  RecentStudy,
  SourceType,
  StudyStats,
  TopicPerformance,
  WorkspaceData,
} from '@/types/domain';

export interface WorkspaceRecords {
  aggregatesLoaded: boolean;
  notebooks: NotebookSummary[];
  activities: ActivityItem[];
  flashcardDecks: FlashcardDeckSummary[];
  quizzes: QuizSummary[];
  topics: TopicPerformance[];
  notebookPerformance: NotebookPerformance[];
  evolution: EvolutionPoint[];
  recent: RecentStudy;
}

export const EMPTY_RECORDS: WorkspaceRecords = {
  aggregatesLoaded: false,
  notebooks: [],
  activities: [],
  flashcardDecks: [],
  quizzes: [],
  topics: [],
  notebookPerformance: [],
  evolution: [],
  recent: { conversation: null, material: null },
};

const SOURCE_TYPES = new Set<string>(['pdf', 'docx', 'pptx', 'txt', 'md', 'url']);
export const isSourceType = (value: string): value is SourceType => SOURCE_TYPES.has(value);

const byNewest = (a: { occurredAt: string }, b: { occurredAt: string }) =>
  b.occurredAt.localeCompare(a.occurredAt);

/** API notebook → view model (unknown source types are dropped). */
export function toNotebookSummary(notebook: NotebookDto): NotebookSummary {
  return {
    id: notebook.id,
    title: notebook.title,
    description: notebook.description,
    sourceCount: notebook.sourceCount,
    sourceTypes: notebook.sourceTypes.filter(isSourceType),
    cover: notebook.cover,
    createdAt: notebook.createdAt,
    updatedAt: notebook.updatedAt,
  };
}

/**
 * Real workspace from the notebooks list alone. Until `GET /dashboard`
 * answers, the only activity derived from it is notebook creation.
 */
export function recordsFromNotebooks(notebooks: NotebookDto[]): WorkspaceRecords {
  return {
    ...EMPTY_RECORDS,
    notebooks: notebooks.map(toNotebookSummary),
    activities: notebooks
      .map((notebook): ActivityItem => ({
        id: `notebook-${notebook.id}`,
        kind: 'notebook_created',
        title: `Caderno criado: ${notebook.title}`,
        notebookId: notebook.id,
        notebookTitle: notebook.title,
        occurredAt: notebook.createdAt,
        target: { type: 'notebook', id: notebook.id },
        result: null,
      }))
      .toSorted(byNewest),
  };
}

/** Indicators are always derived from records — never typed in by hand. */
export function computeStats(records: WorkspaceRecords): StudyStats {
  // Every answer counts towards accuracy; topics only cover answers with a topic.
  const perNotebook = records.notebookPerformance.length > 0;
  const source = perNotebook ? records.notebookPerformance : records.topics;
  const answered = source.reduce((sum, item) => sum + item.answered, 0);
  const correct = source.reduce((sum, item) => sum + item.correct, 0);

  return {
    notebooks: records.notebooks.length,
    sources: records.notebooks.reduce((sum, notebook) => sum + notebook.sourceCount, 0),
    flashcards: records.flashcardDecks.reduce((sum, deck) => sum + deck.cardCount, 0),
    dueFlashcards: records.flashcardDecks.reduce((sum, deck) => sum + deck.dueCount, 0),
    quizzesTaken: records.quizzes.reduce((sum, quiz) => sum + quiz.attemptCount, 0),
    questionsAnswered: answered,
    accuracy: answered === 0 ? null : correct / answered,
  };
}

export function buildWorkspace(records: WorkspaceRecords, isDemo: boolean): WorkspaceData {
  return { ...records, isDemo, stats: computeStats(records) };
}

export const ratio = (item: { answered: number; correct: number }) =>
  item.answered === 0 ? 0 : item.correct / item.answered;

/** Topics sorted by lowest accuracy first (only topics with answers). */
export function topicsNeedingReview(topics: TopicPerformance[], limit = 5): TopicPerformance[] {
  return topics
    .filter((topic) => topic.answered > 0)
    .toSorted((a, b) => ratio(a) - ratio(b))
    .slice(0, limit);
}

/** Topics answered below the 70% target. */
export const WEAK_THRESHOLD = 0.7;
export function weakTopics(topics: TopicPerformance[]): TopicPerformance[] {
  return topicsNeedingReview(topics, Number.POSITIVE_INFINITY).filter(
    (topic) => ratio(topic) < WEAK_THRESHOLD,
  );
}

export function filterNotebooks(notebooks: NotebookSummary[], query: string): NotebookSummary[] {
  const needle = normalize(query);
  if (!needle) return notebooks;
  return notebooks.filter((notebook) =>
    normalize(`${notebook.title} ${notebook.description ?? ''}`).includes(needle),
  );
}

/** Case- and accent-insensitive "contains". */
export function matches(text: string, query: string): boolean {
  const needle = normalize(query);
  return !needle || normalize(text).includes(needle);
}

export function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/** Adds what the API aggregates (flashcards, quizzes, topics, activity) to the notebook records. */
export function mergeDashboard(base: WorkspaceRecords, dashboard: DashboardDto): WorkspaceRecords {
  return {
    ...base,
    aggregatesLoaded: true,
    flashcardDecks: dashboard.flashcardDecks,
    quizzes: dashboard.quizzes.map((quiz) => ({
      id: quiz.id,
      title: quiz.title,
      notebookId: quiz.notebookId,
      notebookTitle: quiz.notebookTitle,
      questionCount: quiz.questionCount,
      difficulty: quiz.difficulty,
      attemptCount: quiz.attemptCount,
      bestScore: quiz.bestScore === null ? null : quiz.bestScore / 100,
      createdAt: quiz.createdAt,
    })),
    topics: dashboard.topics,
    notebookPerformance: dashboard.notebookPerformance,
    evolution: dashboard.evolution,
    // The API already includes "notebook created" events.
    activities: dashboard.activities.toSorted(byNewest),
    recent: dashboard.recent,
  };
}

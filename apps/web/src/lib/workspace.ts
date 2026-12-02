import type { NotebookDto } from '@/services/notebooks';
import type {
  ActivityItem,
  FlashcardDeckSummary,
  NotebookSummary,
  QuizSummary,
  SourceType,
  StudyStats,
  TopicPerformance,
  WorkspaceData,
} from '@/types/domain';

export interface WorkspaceRecords {
  notebooks: NotebookSummary[];
  activities: ActivityItem[];
  flashcardDecks: FlashcardDeckSummary[];
  quizzes: QuizSummary[];
  topics: TopicPerformance[];
}

export const EMPTY_RECORDS: WorkspaceRecords = {
  notebooks: [],
  activities: [],
  flashcardDecks: [],
  quizzes: [],
  topics: [],
};

const SOURCE_TYPES = new Set<string>(['pdf', 'docx', 'pptx', 'txt', 'md', 'url']);
const isSourceType = (value: string): value is SourceType => SOURCE_TYPES.has(value);

/**
 * Real workspace from the API. Until sources, flashcards and quizzes exist
 * (Sprints 3+), the only activity derived from real data is notebook creation.
 */
export function recordsFromNotebooks(notebooks: NotebookDto[]): WorkspaceRecords {
  return {
    ...EMPTY_RECORDS,
    notebooks: notebooks.map((notebook) => ({
      id: notebook.id,
      title: notebook.title,
      description: notebook.description,
      sourceCount: notebook.sourceCount,
      sourceTypes: notebook.sourceTypes.filter(isSourceType),
      updatedAt: notebook.updatedAt,
    })),
    activities: notebooks
      .map((notebook) => ({
        id: `notebook-created-${notebook.id}`,
        kind: 'notebook_created' as const,
        title: 'Caderno criado',
        notebookTitle: notebook.title,
        occurredAt: notebook.createdAt,
      }))
      .toSorted((a, b) => b.occurredAt.localeCompare(a.occurredAt)),
  };
}

/** Indicators are always derived from records — never typed in by hand. */
export function computeStats(records: WorkspaceRecords): StudyStats {
  const answered = records.topics.reduce((sum, topic) => sum + topic.answered, 0);
  const correct = records.topics.reduce((sum, topic) => sum + topic.correct, 0);

  return {
    notebooks: records.notebooks.length,
    sources: records.notebooks.reduce((sum, notebook) => sum + notebook.sourceCount, 0),
    flashcards: records.flashcardDecks.reduce((sum, deck) => sum + deck.cardCount, 0),
    quizzesTaken: records.quizzes.reduce((sum, quiz) => sum + quiz.attemptCount, 0),
    questionsAnswered: answered,
    accuracy: answered === 0 ? null : correct / answered,
  };
}

export function buildWorkspace(records: WorkspaceRecords, isDemo: boolean): WorkspaceData {
  return { ...records, isDemo, stats: computeStats(records) };
}

/** Topics sorted by lowest accuracy first (only topics with answers). */
export function topicsNeedingReview(topics: TopicPerformance[], limit = 5): TopicPerformance[] {
  return topics
    .filter((topic) => topic.answered > 0)
    .toSorted((a, b) => a.correct / a.answered - b.correct / b.answered)
    .slice(0, limit);
}

export function filterNotebooks(notebooks: NotebookSummary[], query: string): NotebookSummary[] {
  const needle = normalize(query);
  if (!needle) return notebooks;
  return notebooks.filter((notebook) =>
    normalize(`${notebook.title} ${notebook.description ?? ''}`).includes(needle),
  );
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

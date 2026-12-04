import {
  ClipboardCheck,
  FilePlus2,
  FolderPlus,
  Layers,
  MessageSquare,
  ScrollText,
  type LucideIcon,
} from 'lucide-react';
import {
  attemptPath,
  flashcardsPath,
  notebookPath,
  summaryPath,
} from '@/components/layout/nav-items';
import type { ActivityItem, ActivityKind } from '@/types/domain';

export const ACTIVITY_ICON: Record<ActivityKind, LucideIcon> = {
  notebook_created: FolderPlus,
  source_added: FilePlus2,
  chat: MessageSquare,
  summary_generated: ScrollText,
  flashcards_generated: Layers,
  quiz_completed: ClipboardCheck,
};

/** Where an activity leads when clicked, or null when it has no target (demo data). */
export function activityHref(activity: ActivityItem): string | null {
  const target = activity.target;
  if (!target) return null;
  switch (target.type) {
    case 'notebook':
      return notebookPath(target.id);
    case 'conversation':
      return activity.notebookId ? notebookPath(activity.notebookId, target.id) : null;
    case 'material':
      return summaryPath(target.id);
    case 'flashcards':
      return flashcardsPath(target.id);
    case 'attempt':
      return attemptPath(target.quizId, target.id);
  }
}

export const HISTORY_GROUPS = ['Hoje', 'Ontem', 'Esta semana', 'Anteriores'] as const;
export type HistoryGroup = (typeof HISTORY_GROUPS)[number];

const DAY_MS = 24 * 60 * 60 * 1000;

/** Calendar-day bucket of an activity, relative to `now` (local time). */
export function groupOf(iso: string, now: Date = new Date()): HistoryGroup {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const time = new Date(iso).getTime();
  if (time >= startOfToday) return 'Hoje';
  if (time >= startOfToday - DAY_MS) return 'Ontem';
  if (time >= startOfToday - 6 * DAY_MS) return 'Esta semana';
  return 'Anteriores';
}

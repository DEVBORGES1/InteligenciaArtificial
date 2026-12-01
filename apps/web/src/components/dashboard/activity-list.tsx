import {
  ClipboardCheck,
  FilePlus2,
  FolderPlus,
  Layers,
  MessageSquare,
  ScrollText,
  type LucideIcon,
} from 'lucide-react';
import { formatRelativeTime } from '@/lib/format';
import type { ActivityItem, ActivityKind } from '@/types/domain';

const ACTIVITY_ICON: Record<ActivityKind, LucideIcon> = {
  notebook_created: FolderPlus,
  source_added: FilePlus2,
  chat: MessageSquare,
  summary_generated: ScrollText,
  flashcards_generated: Layers,
  quiz_completed: ClipboardCheck,
};

export function ActivityList({ items }: { items: ActivityItem[] }) {
  return (
    <ol className="space-y-1">
      {items.map((item) => {
        const Icon = ACTIVITY_ICON[item.kind];
        return (
          <li key={item.id} className="flex items-start gap-3 rounded-xl px-2 py-2.5">
            <span
              className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-muted"
              aria-hidden
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{item.title}</p>
              <p className="truncate text-xs text-subtle">
                {item.notebookTitle} ·{' '}
                <time dateTime={item.occurredAt}>{formatRelativeTime(item.occurredAt)}</time>
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

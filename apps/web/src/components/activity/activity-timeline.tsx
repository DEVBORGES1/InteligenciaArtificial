import { Link } from 'react-router';
import { ACTIVITY_ICON, activityHref } from '@/lib/activity';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/format';
import type { ActivityItem } from '@/types/domain';
import { NotebookDot } from '../ui/notebook-tile';

/** Vertical timeline of study activities; items with a target are links. */
export function ActivityTimeline({
  items,
  showResult = false,
}: {
  items: ActivityItem[];
  showResult?: boolean;
}) {
  return (
    <ol>
      {items.map((item, index) => {
        const Icon = ACTIVITY_ICON[item.kind];
        const href = activityHref(item);
        const body = (
          <>
            <span
              aria-hidden
              className="flex size-[27px] shrink-0 items-center justify-center rounded-lg border border-border-input bg-[#1f1f1f] text-dim"
            >
              <Icon className="size-3.5" />
            </span>
            <span className="min-w-0 flex-1 pt-0.5">
              <span className="block text-[13px] leading-snug text-pretty">{item.title}</span>
              <span className="mt-[3px] flex items-center gap-1.5 overflow-hidden text-[11.5px] whitespace-nowrap text-subtle">
                {item.notebookId && <NotebookDot id={item.notebookId} className="size-1.5" />}
                {item.notebookTitle && <span className="truncate">{item.notebookTitle}</span>}
                {item.notebookTitle && <span aria-hidden>·</span>}
                <time dateTime={item.occurredAt} className="font-mono text-[11px]">
                  {formatRelativeTime(item.occurredAt)}
                </time>
              </span>
            </span>
            {showResult && item.result && (
              <span className="shrink-0 self-center rounded-md border border-border-strong bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-dim">
                {item.result}
              </span>
            )}
          </>
        );
        return (
          <li key={item.id} className="relative pb-3.5 last:pb-0">
            {index < items.length - 1 && (
              <span
                aria-hidden
                className="absolute top-[30px] bottom-0 left-[13px] w-px bg-[#262626]"
              />
            )}
            {href ? (
              <Link
                to={href}
                className={cn(
                  '-mx-1.5 flex gap-3 rounded-lg px-1.5 py-0.5 transition-colors hover:bg-[#1c1c1c]',
                )}
              >
                {body}
              </Link>
            ) : (
              <div className="flex gap-3">{body}</div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

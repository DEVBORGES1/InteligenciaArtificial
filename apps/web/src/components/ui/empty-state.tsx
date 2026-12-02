import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
  compact = false,
  titleAs: Title = 'p',
}: {
  icon: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
  compact?: boolean;
  /** Heading level for the title when the empty state is the page's main content. */
  titleAs?: 'p' | 'h1' | 'h2';
}) {
  return (
    <div
      className={cn(
        'flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-border text-center',
        compact ? 'gap-2 px-4 py-6' : 'gap-3 px-6 py-12',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center rounded-2xl border border-primary/30 bg-primary-subtle text-primary-light',
          compact ? 'size-10' : 'size-12',
        )}
        aria-hidden
      >
        <Icon className={compact ? 'size-5' : 'size-6'} />
      </span>
      <div className="max-w-sm">
        <Title className="font-semibold">{title}</Title>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      </div>
      {action && <div className="mt-1">{action}</div>}
    </div>
  );
}

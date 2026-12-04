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
        'flex flex-1 flex-col items-center justify-center rounded-(--radius-card) border border-dashed border-[#2e2e2e] text-center',
        compact ? 'gap-2.5 px-4 py-7' : 'gap-3.5 px-6 py-12',
        className,
      )}
    >
      <span
        className={cn(
          'flex items-center justify-center border border-[#2e2e2e] bg-[#1f1f1f] text-[#e5e5e5]',
          compact ? 'size-9 rounded-[10px]' : 'size-11 rounded-xl',
        )}
        aria-hidden
      >
        <Icon className={compact ? 'size-[17px]' : 'size-5'} />
      </span>
      <div className="max-w-sm">
        <Title
          className={cn('font-semibold tracking-[-0.01em]', compact ? 'text-sm' : 'text-[15px]')}
        >
          {title}
        </Title>
        {description && (
          <p className="mt-1 text-[13px] leading-normal text-muted text-pretty">{description}</p>
        )}
      </div>
      {action && <div className="mt-1 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

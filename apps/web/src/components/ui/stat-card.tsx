import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Stat tile: label with icon, headline value and an optional hint. */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  className,
}: {
  icon: LucideIcon;
  label: string;
  value: ReactNode;
  hint?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5 bg-inset px-3.5 py-[13px]', className)}>
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Icon className="size-[13px]" aria-hidden />
        {label}
      </p>
      <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">{value}</p>
      {hint && <p className="truncate text-[11.5px] text-subtle">{hint}</p>}
    </div>
  );
}

/** Grid of stat tiles separated by 1px hairlines (mockup "Seu progresso"). */
export function StatGrid({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div
      className={cn(
        'grid gap-px overflow-hidden rounded-xl border border-[#262626] bg-[#262626]',
        className,
      )}
    >
      {children}
    </div>
  );
}

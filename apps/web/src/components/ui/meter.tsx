import { cn } from '@/lib/cn';

/**
 * Horizontal bar for a single ratio (0–1). The figure itself is always printed
 * next to it in text; `tone="alert"` marks values below the 70% target.
 */
export function Meter({
  value,
  label,
  tone = 'neutral',
  className,
}: {
  value: number;
  label: string;
  tone?: 'neutral' | 'alert' | 'primary' | 'success';
  className?: string;
}) {
  const clamped = Math.min(1, Math.max(0, value));
  return (
    <div
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-[#242424]', className)}
    >
      <div
        className={cn(
          'h-full rounded-full transition-[width] duration-500',
          tone === 'alert' && 'bg-primary',
          tone === 'primary' && 'bg-primary',
          tone === 'success' && 'bg-success',
          tone === 'neutral' && 'bg-[#bdbdbd]',
        )}
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}

/** Indeterminate progress bar shown while a source is being processed. */
export function ActivityBar({ label, className }: { label: string; className?: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      className={cn('h-[3px] w-full overflow-hidden rounded-full bg-[#242424]', className)}
    >
      <div className="h-full w-2/5 animate-bar rounded-full bg-primary" />
    </div>
  );
}

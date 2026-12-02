import { cn } from '@/lib/cn';

/**
 * Horizontal meter for a single ratio (0–1). Fill and track share one hue so
 * the bar reads as "how much of the whole"; the figure is printed in text ink.
 */
export function Meter({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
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
      className={cn('h-2 w-full overflow-hidden rounded-full bg-fg/10', className)}
    >
      <div
        className="h-full rounded-full bg-fg/70 transition-[width] duration-500"
        style={{ width: `${clamped * 100}%` }}
      />
    </div>
  );
}

import type { LucideIcon } from 'lucide-react';
import type { ComponentProps, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Pill toggle. Active = light fill with dark text (mockup pattern). */
export function Chip({
  active = false,
  icon: Icon,
  count,
  className,
  children,
  ...props
}: ComponentProps<'button'> & { active?: boolean; icon?: LucideIcon; count?: number }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={cn(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[12.5px] whitespace-nowrap transition-colors',
        active
          ? 'border-fg bg-fg text-[#111]'
          : 'border-[#2c2c2c] text-[#a1a1a1] hover:border-border-hover hover:text-fg',
        className,
      )}
      {...props}
    >
      {Icon && <Icon className="size-[13px]" aria-hidden />}
      {children}
      {count !== undefined && (
        <span className={cn('font-mono text-[10.5px]', active ? 'text-[#555]' : 'text-faint')}>
          {count}
        </span>
      )}
    </button>
  );
}

/** Horizontal, scrollable list of chips with a group label for screen readers. */
export function ChipGroup({
  label,
  className,
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('scrollbar-none flex gap-1.5 overflow-x-auto', className)}
    >
      {children}
    </div>
  );
}

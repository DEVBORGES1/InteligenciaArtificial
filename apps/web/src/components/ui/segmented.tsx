import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  /** Hide the text and show only the icon (the label stays as accessible name). */
  iconOnly?: boolean;
}

/** Compact segmented control (e.g. Estudar / Lista, grade / lista). */
export function SegmentedControl<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: SegmentOption<T>[];
  label: string;
  className?: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={cn(
        'inline-flex h-9 shrink-0 items-center gap-0.5 rounded-(--radius-control) border border-border-input bg-[#161616] p-[3px]',
        className,
      )}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.iconOnly ? option.label : undefined}
            title={option.iconOnly ? option.label : undefined}
            onClick={() => onChange(option.value)}
            className={cn(
              'inline-flex h-full items-center gap-1.5 rounded-[7px] text-[12.5px] transition-colors',
              option.iconOnly ? 'w-8 justify-center' : 'px-2.5',
              active ? 'bg-[#262626] text-fg' : 'text-subtle hover:text-fg',
            )}
          >
            {Icon && <Icon className="size-[14px]" aria-hidden />}
            {!option.iconOnly && option.label}
          </button>
        );
      })}
    </div>
  );
}

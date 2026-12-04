import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { tabId, tabPanelId } from '@/lib/tab-ids';

export interface TabOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
  count?: number;
}

/**
 * Underlined tabs (Biblioteca, Configurações). They switch views on the same
 * page, so they behave as a tablist; the panel is rendered by the caller with
 * `id={tabPanelId(idBase, value)}`.
 */
export function UnderlineTabs<T extends string>({
  value,
  onChange,
  options,
  label,
  idBase,
  className,
}: {
  value: T;
  onChange: (value: T) => void;
  options: TabOption<T>[];
  label: string;
  idBase: string;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn(
        'scrollbar-none flex gap-5 overflow-x-auto border-b border-[#232323]',
        className,
      )}
      onKeyDown={(event) => {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        const index = options.findIndex((option) => option.value === value);
        const step = event.key === 'ArrowRight' ? 1 : -1;
        const next = options[(index + step + options.length) % options.length];
        if (!next) return;
        onChange(next.value);
        document.getElementById(tabId(idBase, next.value))?.focus();
      }}
    >
      {options.map((option) => {
        const active = option.value === value;
        const Icon = option.icon;
        return (
          <button
            key={option.value}
            id={tabId(idBase, option.value)}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={tabPanelId(idBase, option.value)}
            tabIndex={active ? 0 : -1}
            onClick={() => onChange(option.value)}
            className={cn(
              '-mb-px inline-flex shrink-0 items-center gap-2 border-b-2 pt-1 pb-2.5 text-[13.5px] transition-colors',
              active ? 'border-primary text-fg' : 'border-transparent text-subtle hover:text-fg',
            )}
          >
            {Icon && <Icon className="size-[15px]" aria-hidden />}
            {option.label}
            {option.count !== undefined && (
              <span
                className={cn(
                  'rounded-md px-1.5 py-0.5 font-mono text-[10.5px] leading-none',
                  active ? 'bg-primary/14 text-primary-light' : 'bg-elevated text-subtle',
                )}
              >
                {option.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

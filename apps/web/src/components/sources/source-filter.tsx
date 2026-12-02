import { cn } from '@/lib/cn';
import type { SourceDto } from '@/services/sources';

/** Toggle chips to limit an AI request to some sources (none selected = all). */
export function SourceFilter({
  sources,
  selected,
  onToggle,
}: {
  sources: SourceDto[];
  selected: string[];
  onToggle: (id: string) => void;
}) {
  if (sources.length < 2) return null;
  return (
    <fieldset>
      <legend className="mb-1.5 text-xs text-subtle">
        {selected.length === 0
          ? 'Usando todas as fontes. Toque para limitar:'
          : 'Usando apenas as fontes marcadas:'}
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {sources.map((source) => {
          const on = selected.includes(source.id);
          return (
            <button
              key={source.id}
              type="button"
              aria-pressed={on}
              onClick={() => onToggle(source.id)}
              className={cn(
                'max-w-full truncate rounded-full border px-2.5 py-1 text-xs transition-colors',
                on
                  ? 'border-primary-light bg-primary-subtle text-fg'
                  : 'border-border bg-card text-muted hover:border-border-strong hover:text-fg',
              )}
            >
              {source.title}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

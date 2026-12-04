import { cn } from '@/lib/cn';
import { NotebookDot } from '../ui/notebook-tile';
import { FieldLabel } from '../ui/text-field';
import { useId } from 'react';

/** Grid of notebooks to choose from (modals: add material, generate flashcards/quiz). */
export function NotebookPicker({
  notebooks,
  value,
  onChange,
  label = 'Caderno',
}: {
  notebooks: { id: string; title: string }[];
  value: string;
  onChange: (id: string) => void;
  label?: string;
}) {
  const labelId = useId();
  return (
    <div className="flex flex-col gap-[7px]">
      <FieldLabel id={labelId}>{label}</FieldLabel>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        className="grid max-h-[188px] grid-cols-[repeat(auto-fill,minmax(150px,1fr))] gap-1.5 overflow-y-auto"
      >
        {notebooks.map((notebook) => {
          const active = notebook.id === value;
          return (
            <button
              key={notebook.id}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => onChange(notebook.id)}
              className={cn(
                'flex items-center gap-2 rounded-(--radius-control) border px-2.5 py-[9px] text-left text-[12.5px] transition-colors',
                active
                  ? 'border-primary bg-primary/8'
                  : 'border-border-input bg-[#161616] hover:border-border-hover',
              )}
            >
              <NotebookDot id={notebook.id} />
              <span className="truncate">{notebook.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

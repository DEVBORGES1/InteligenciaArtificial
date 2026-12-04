import { FlaskConical } from 'lucide-react';
import { useDemoMode } from '@/hooks/use-demo-mode';

/** Thin strip shown while demo mode is on (every demo section also carries a badge). */
export function DemoBanner() {
  const { enabled, setEnabled } = useDemoMode();
  if (!enabled) return null;

  return (
    <div
      role="note"
      className="flex shrink-0 flex-wrap items-center justify-center gap-x-2 gap-y-1 border-b border-demo/15 bg-demo/5 px-3 py-1.5 text-xs text-demo"
    >
      <FlaskConical className="size-[13px]" aria-hidden />
      <span>
        <strong className="font-medium">Modo demonstração:</strong> os dados exibidos são fictícios.
      </span>
      <button
        type="button"
        onClick={() => setEnabled(false)}
        className="text-fg underline underline-offset-2"
      >
        Desativar
      </button>
    </div>
  );
}

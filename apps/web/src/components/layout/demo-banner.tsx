import { FlaskConical } from 'lucide-react';
import { useDemoMode } from '@/hooks/use-demo-mode';

export function DemoBanner() {
  const { enabled, setEnabled } = useDemoMode();
  if (!enabled) return null;

  return (
    <div
      role="note"
      className="border-b border-warning/30 bg-warning/10 px-4 py-2 text-center text-sm text-warning"
    >
      <FlaskConical className="mr-1.5 inline size-4 align-[-3px]" aria-hidden />
      <strong className="font-semibold">Modo demonstração:</strong> os dados exibidos são fictícios
      e servem apenas para visualizar a interface.{' '}
      <button
        type="button"
        onClick={() => setEnabled(false)}
        className="font-semibold underline underline-offset-2 hover:text-fg"
      >
        Desativar
      </button>
    </div>
  );
}

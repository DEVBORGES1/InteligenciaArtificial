import { useCallback } from 'react';
import type { CoverChange } from '@/contexts/notebooks-context';
import { errorMessage } from '@/lib/errors';
import { useNotebooks } from './use-notebooks';
import { useToast } from './use-toast';

const SUCCESS: Record<CoverChange['kind'], string> = {
  file: 'Capa atualizada',
  preset: 'Capa atualizada',
  position: 'Posição da capa salva',
  remove: 'Capa removida',
};

/**
 * Saves a cover change with feedback: the cover changes at once, a toast
 * confirms it, and on failure the previous cover comes back with an error toast.
 */
export function useCoverActions() {
  const { saveCover } = useNotebooks();
  const { showToast } = useToast();

  return useCallback(
    async (
      notebookId: string,
      change: CoverChange,
      { title, quiet = false }: { title?: string; quiet?: boolean } = {},
    ) => {
      try {
        await saveCover(notebookId, change);
        // `quiet`: the caller already confirmed the action (e.g. "Caderno criado").
        if (!quiet)
          showToast({ title: SUCCESS[change.kind], description: title, variant: 'success' });
        return true;
      } catch (error) {
        showToast({
          title:
            change.kind === 'remove'
              ? 'Não foi possível remover a capa'
              : 'Não foi possível salvar a capa',
          description: errorMessage(error, 'Tente novamente em instantes.'),
          variant: 'error',
        });
        return false;
      }
    },
    [saveCover, showToast],
  );
}

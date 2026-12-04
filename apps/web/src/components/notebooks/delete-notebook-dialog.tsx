import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import type { NotebookSummary } from '@/types/domain';
import { notebookPath, ROUTES } from '../layout/nav-items';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FormError } from '../ui/text-field';

/** Rendered with a `key` per notebook, so its state starts fresh each time. */
export function DeleteNotebookDialog({
  notebook,
  onClose,
}: {
  notebook: NotebookSummary | null;
  onClose: () => void;
}) {
  const { remove } = useNotebooks();
  const { showToast } = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!notebook) return;
    setDeleting(true);
    setError(null);
    try {
      await remove(notebook.id);
      if (location.pathname === notebookPath(notebook.id)) {
        navigate(ROUTES.materials, { replace: true });
      }
      showToast({ title: 'Caderno excluído', description: notebook.title, variant: 'success' });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível excluir o caderno.');
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={notebook !== null}
      onClose={onClose}
      title="Excluir caderno?"
      description={
        <>
          <strong className="text-fg">{notebook?.title}</strong> e tudo o que pertence a ele (fontes
          e arquivos enviados, conversas, flashcards e simulados) serão excluídos. Esta ação não
          pode ser desfeita.
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Excluindo…' : 'Excluir caderno'}
          </Button>
        </>
      }
    >
      <FormError message={error} />
    </Dialog>
  );
}

import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import type { NotebookSummary } from '@/types/domain';
import { libraryPath } from '../layout/nav-items';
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
      if (location.pathname.startsWith(`/cadernos/${notebook.id}`)) {
        navigate(libraryPath('cadernos'), { replace: true });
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
      size="sm"
      tone="danger"
      icon={Trash2}
      title="Excluir caderno?"
      description="Esta ação não pode ser desfeita."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Excluindo…' : 'Excluir caderno'}
          </Button>
        </>
      }
    >
      <p className="text-[13.5px] leading-relaxed text-dim">
        <strong className="text-fg">{notebook?.title}</strong> e tudo o que pertence a ele (fontes e
        arquivos enviados, conversas, flashcards e simulados) serão excluídos.
      </p>
      <FormError message={error} />
    </Dialog>
  );
}

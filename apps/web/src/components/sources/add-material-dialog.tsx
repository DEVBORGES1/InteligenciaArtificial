import { ArrowRight, FolderPlus } from 'lucide-react';
import { useId, useState } from 'react';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useNotebooks } from '@/hooks/use-notebooks';
import { sourcesApi } from '@/services/sources';
import { notebookPath } from '../layout/nav-items';
import { Button, ButtonLink } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { SourceUploader } from './source-uploader';

/** Adds files or a web page to a notebook chosen in the dialog. */
export function AddMaterialDialog({
  open,
  onClose,
  onCreateNotebook,
}: {
  open: boolean;
  onClose: () => void;
  onCreateNotebook: () => void;
}) {
  const { notebooks, refresh } = useNotebooks();
  const { enabled: demo } = useDemoMode();
  const selectId = useId();
  const [chosenId, setChosenId] = useState('');
  const [added, setAdded] = useState(false);
  const notebookId = notebooks.some((item) => item.id === chosenId)
    ? chosenId
    : (notebooks[0]?.id ?? '');

  const afterAdd = () => {
    setAdded(true);
    refresh();
  };

  function close() {
    setAdded(false);
    onClose();
  }

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Adicionar material"
      description="Envie arquivos ou importe páginas da web para um caderno."
      footer={
        <>
          {added && notebookId && (
            <ButtonLink to={notebookPath(notebookId)} variant="secondary" onClick={close}>
              Abrir caderno <ArrowRight />
            </ButtonLink>
          )}
          <Button variant={added ? 'primary' : 'secondary'} onClick={close}>
            {added ? 'Concluir' : 'Fechar'}
          </Button>
        </>
      }
    >
      {!open ? null : demo ? (
        <p className="text-sm text-muted">
          Desative o modo demonstração em Configurações para adicionar materiais aos seus cadernos.
        </p>
      ) : notebooks.length === 0 ? (
        <div className="space-y-4 text-sm text-muted">
          <p>Os materiais ficam organizados em cadernos. Crie o primeiro para começar.</p>
          <Button
            onClick={() => {
              close();
              onCreateNotebook();
            }}
          >
            <FolderPlus /> Criar caderno
          </Button>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor={selectId} className="block text-sm font-medium">
              Caderno
            </label>
            <select
              id={selectId}
              value={notebookId}
              onChange={(event) => setChosenId(event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-card px-3 text-sm text-fg hover:border-border-strong focus:border-primary-light focus:outline-none"
            >
              {notebooks.map((notebook) => (
                <option key={notebook.id} value={notebook.id}>
                  {notebook.title}
                </option>
              ))}
            </select>
          </div>
          <SourceUploader
            key={notebookId}
            onUpload={(file) => sourcesApi.upload(notebookId, file).then(afterAdd)}
            onAddUrl={(url) => sourcesApi.addUrl(notebookId, url).then(afterAdd)}
          />
        </div>
      )}
    </Dialog>
  );
}

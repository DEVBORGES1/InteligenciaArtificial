import { ArrowRight, FolderPlus, Link2, Upload } from 'lucide-react';
import { useCallback, useId, useState } from 'react';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useRefreshAggregates } from '@/hooks/use-workspace-data';
import { sourcesApi } from '@/services/sources';
import { notebookPath } from '../layout/nav-items';
import { NotebookPicker } from '../notebooks/notebook-picker';
import { Button, ButtonLink } from '../ui/button';
import { Chip } from '../ui/chips';
import { Dialog } from '../ui/dialog';
import { useUploadQueue } from '@/hooks/use-upload-queue';
import { FileDropzone, UploadList, UrlImportForm } from './source-uploader';

/** Adds files or a web page to a notebook chosen in the dialog. */
export function AddMaterialDialog({
  open,
  initialNotebookId = null,
  onClose,
  onCreateNotebook,
}: {
  open: boolean;
  initialNotebookId?: string | null;
  onClose: () => void;
  onCreateNotebook: () => void;
}) {
  const { notebooks, refresh } = useNotebooks();
  const refreshAggregates = useRefreshAggregates();
  const { enabled: demo } = useDemoMode();
  const urlFormId = useId();
  const [chosenId, setChosenId] = useState(initialNotebookId ?? '');
  const [kind, setKind] = useState<'file' | 'url'>('file');
  const [added, setAdded] = useState(false);
  const [importing, setImporting] = useState(false);
  const notebookId = notebooks.some((item) => item.id === chosenId)
    ? chosenId
    : (notebooks[0]?.id ?? '');

  const afterAdd = useCallback(() => {
    setAdded(true);
    refresh();
    refreshAggregates();
  }, [refresh, refreshAggregates]);

  const upload = useCallback(
    (file: File) => sourcesApi.upload(notebookId, file).then(afterAdd),
    [notebookId, afterAdd],
  );
  const { items, sendFiles } = useUploadQueue(upload);

  const ready = open && !demo && notebooks.length > 0;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      icon={Upload}
      title="Adicionar material"
      description="Envie arquivos ou importe uma página pública da web."
      footer={
        <>
          {added && notebookId && (
            <ButtonLink to={notebookPath(notebookId)} variant="secondary" onClick={onClose}>
              Abrir caderno <ArrowRight />
            </ButtonLink>
          )}
          <Button
            variant={added || !ready || kind === 'file' ? 'primary' : 'secondary'}
            onClick={onClose}
          >
            {added ? 'Concluir' : 'Fechar'}
          </Button>
          {ready && kind === 'url' && (
            <Button type="submit" form={urlFormId} disabled={importing}>
              {importing ? 'Importando…' : 'Adicionar fonte'}
            </Button>
          )}
        </>
      }
    >
      {!open ? null : demo ? (
        <p className="text-[13.5px] text-dim">
          Desative o modo demonstração em Configurações para adicionar materiais aos seus cadernos.
        </p>
      ) : notebooks.length === 0 ? (
        <div className="flex flex-col items-start gap-4 text-[13.5px] text-dim">
          <p>Os materiais ficam organizados em cadernos. Crie o primeiro para começar.</p>
          <Button
            onClick={() => {
              onClose();
              onCreateNotebook();
            }}
          >
            <FolderPlus /> Criar caderno
          </Button>
        </div>
      ) : (
        <>
          <NotebookPicker notebooks={notebooks} value={notebookId} onChange={setChosenId} />
          <div className="flex gap-1.5" role="group" aria-label="Tipo de material">
            <Chip active={kind === 'file'} icon={Upload} onClick={() => setKind('file')}>
              Arquivo
            </Chip>
            <Chip active={kind === 'url'} icon={Link2} onClick={() => setKind('url')}>
              Link da web
            </Chip>
          </div>
          {kind === 'file' ? (
            <FileDropzone onFiles={(files) => void sendFiles(files)} />
          ) : (
            <UrlImportForm
              key={notebookId}
              formId={urlFormId}
              onAddUrl={(url) => sourcesApi.addUrl(notebookId, url).then(afterAdd)}
              onBusyChange={setImporting}
            />
          )}
          <UploadList items={items} />
          {added && kind === 'url' && (
            <p className="text-xs text-success" role="status">
              Página adicionada — processando. Você pode importar outra.
            </p>
          )}
        </>
      )}
    </Dialog>
  );
}

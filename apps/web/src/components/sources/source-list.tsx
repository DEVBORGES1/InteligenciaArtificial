import {
  CircleAlert,
  FileText,
  Globe,
  LoaderCircle,
  Pencil,
  Presentation,
  RotateCw,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { formatRelativeTime, plural } from '@/lib/format';
import { SOURCE_TYPE_LABEL } from '@/lib/labels';
import { ApiError } from '@/services/api';
import {
  needsReindex,
  type SourceDto,
  type SourceStatus,
  type SourceType,
} from '@/services/sources';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FormError, TextField } from '../ui/text-field';

const TYPE_ICON: Record<SourceType, LucideIcon> = {
  pdf: FileText,
  docx: FileText,
  pptx: Presentation,
  txt: FileText,
  md: FileText,
  url: Globe,
};

const STATUS: Record<
  SourceStatus,
  { label: string; tone: 'neutral' | 'warning' | 'success' | 'primary' }
> = {
  pending: { label: 'Na fila', tone: 'neutral' },
  processing: { label: 'Processando', tone: 'warning' },
  ready: { label: 'Pronta', tone: 'success' },
  failed: { label: 'Falhou', tone: 'primary' },
};

const sizeFormatter = new Intl.NumberFormat('pt-BR', { maximumFractionDigits: 1 });
function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${sizeFormatter.format(bytes / 1024)} KB`;
  return `${sizeFormatter.format(bytes / (1024 * 1024))} MB`;
}

function details(source: SourceDto): string[] {
  const parts: string[] = [];
  if (source.type === 'url' && source.originalUrl) {
    try {
      parts.push(new URL(source.originalUrl).hostname);
    } catch {
      parts.push(source.originalUrl);
    }
  }
  if (source.sizeBytes !== null) parts.push(formatSize(source.sizeBytes));
  if (source.pageCount !== null) {
    parts.push(
      source.type === 'pptx'
        ? plural(source.pageCount, 'slide', 'slides')
        : plural(source.pageCount, 'página', 'páginas'),
    );
  }
  if (source.status === 'ready') parts.push(plural(source.chunkCount, 'trecho', 'trechos'));
  parts.push(`adicionada ${formatRelativeTime(source.createdAt)}`);
  return parts;
}

export interface SourceActions {
  rename: (id: string, title: string) => Promise<void>;
  remove: (id: string) => Promise<void>;
  reprocess: (id: string) => Promise<void>;
}

export function SourceList({ sources, actions }: { sources: SourceDto[]; actions: SourceActions }) {
  const { showToast } = useToast();
  const [renaming, setRenaming] = useState<SourceDto | null>(null);
  const [deleting, setDeleting] = useState<SourceDto | null>(null);

  async function handleReprocess(source: SourceDto) {
    try {
      await actions.reprocess(source.id);
      showToast({ title: 'Reprocessando fonte', description: source.title, variant: 'info' });
    } catch (error) {
      showToast({
        title: 'Não foi possível reprocessar',
        description: error instanceof ApiError ? error.message : undefined,
        variant: 'error',
      });
    }
  }

  return (
    <>
      <ul className="divide-y divide-border rounded-xl border border-border">
        {sources.map((source) => {
          const Icon = TYPE_ICON[source.type];
          const status = STATUS[source.status];
          const busy = source.status === 'pending' || source.status === 'processing';
          return (
            <li key={source.id} className="flex items-start gap-3 p-4" aria-label={source.title}>
              <span
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-elevated text-muted"
                aria-hidden
              >
                <Icon className="size-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="max-w-full truncate font-medium">{source.title}</p>
                  <Badge>{SOURCE_TYPE_LABEL[source.type]}</Badge>
                  <Badge tone={status.tone}>
                    {busy && <LoaderCircle className="size-3 animate-spin" aria-hidden />}
                    {source.status === 'failed' && <CircleAlert className="size-3" aria-hidden />}
                    {status.label}
                  </Badge>
                </div>
                <p className="mt-0.5 text-xs break-words text-subtle">
                  {details(source).join(' · ')}
                </p>
                {needsReindex(source) && (
                  <p className="mt-1.5 text-sm text-warning">
                    Sem índice de busca (adicionada antes da busca inteligente). Use “Reprocessar”
                    para incluí-la nas buscas.
                  </p>
                )}
                {source.status === 'failed' && source.errorMessage && (
                  <p className="mt-1.5 text-sm text-primary-light">{source.errorMessage}</p>
                )}
              </div>
              <div className="-mr-2 flex shrink-0">
                {(source.status === 'failed' || source.status === 'ready') && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8"
                    onClick={() => void handleReprocess(source)}
                    aria-label={`Reprocessar ${source.title}`}
                    title="Reprocessar"
                  >
                    <RotateCw />
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => setRenaming(source)}
                  aria-label={`Renomear ${source.title}`}
                  title="Renomear"
                >
                  <Pencil />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 hover:text-primary-light"
                  onClick={() => setDeleting(source)}
                  aria-label={`Excluir ${source.title}`}
                  title="Excluir"
                >
                  <Trash2 />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>

      <RenameSourceDialog
        key={renaming?.id ?? 'none'}
        source={renaming}
        onRename={actions.rename}
        onClose={() => setRenaming(null)}
      />
      <DeleteSourceDialog
        key={`delete-${deleting?.id ?? 'none'}`}
        source={deleting}
        onDelete={actions.remove}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function RenameSourceDialog({
  source,
  onRename,
  onClose,
}: {
  source: SourceDto | null;
  onRename: SourceActions['rename'];
  onClose: () => void;
}) {
  const [title, setTitle] = useState(source?.title ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!source) return;
    const value = title.trim();
    if (!value) return setError('Informe um título.');
    setSaving(true);
    setError(null);
    try {
      await onRename(source.id, value);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível renomear.');
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={source !== null}
      onClose={onClose}
      title="Renomear fonte"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form="rename-source-form" disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <form id="rename-source-form" onSubmit={handleSubmit} noValidate className="space-y-4">
        <TextField
          label="Título"
          maxLength={300}
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={error}
        />
      </form>
    </Dialog>
  );
}

function DeleteSourceDialog({
  source,
  onDelete,
  onClose,
}: {
  source: SourceDto | null;
  onDelete: SourceActions['remove'];
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!source) return;
    setDeleting(true);
    setError(null);
    try {
      await onDelete(source.id);
      showToast({ title: 'Fonte excluída', description: source.title, variant: 'success' });
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível excluir a fonte.');
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={source !== null}
      onClose={onClose}
      title="Excluir fonte?"
      description={
        <>
          <strong className="text-fg">{source?.title}</strong> e o texto extraído dela serão
          excluídos. Esta ação não pode ser desfeita.
        </>
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Excluindo…' : 'Excluir fonte'}
          </Button>
        </>
      }
    >
      <FormError message={error} />
    </Dialog>
  );
}

import {
  ArrowLeft,
  Bot,
  Check,
  File,
  FileText,
  Globe,
  LoaderCircle,
  Pencil,
  Plus,
  Presentation,
  RotateCw,
  SearchX,
  TextSearch,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { useId, useState, type DragEvent, type FormEvent } from 'react';
import { useToast } from '@/hooks/use-toast';
import type { SourcesState } from '@/hooks/use-sources';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatLocation, formatPercent, plural } from '@/lib/format';
import { SOURCE_STATUS_LABEL, sourceTypeTag } from '@/lib/source-labels';
import { isUsable, usageLabel } from '@/lib/source-usage';
import { matches } from '@/lib/workspace';
import { searchApi, type SearchResult } from '@/services/search';
import {
  MAX_UPLOAD_MB,
  needsReindex,
  validateFile,
  type SourceDto,
  type SourceType,
} from '@/services/sources';
import { IconButton } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { Dialog } from '../ui/dialog';
import { Button } from '../ui/button';
import { ActivityBar } from '../ui/meter';
import { Skeleton } from '../ui/skeleton';
import { FormError, TextField } from '../ui/text-field';

const TYPE_ICON: Record<SourceType, LucideIcon> = {
  pdf: FileText,
  docx: FileText,
  pptx: Presentation,
  txt: File,
  md: File,
  url: Globe,
};

const STATUS_COLOR: Record<SourceDto['status'], string> = {
  ready: 'text-success',
  processing: 'text-warning',
  pending: 'text-dim',
  failed: 'text-primary-strong',
};

/** Left column of the study environment: sources, their status and the tutor selection. */
export function SourcesPanel({
  notebookId,
  state,
  excluded,
  onToggle,
  onAdd,
  isDemo = false,
}: {
  notebookId: string;
  state: SourcesState;
  /** Ready sources the student unchecked ("Usar no tutor"). */
  excluded: string[];
  onToggle: (id: string) => void;
  onAdd: () => void;
  isDemo?: boolean;
}) {
  const { showToast } = useToast();
  const searchId = useId();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<{ query: string; items: SearchResult[] } | null>(null);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [renaming, setRenaming] = useState<SourceDto | null>(null);
  const [deleting, setDeleting] = useState<SourceDto | null>(null);
  const [dragging, setDragging] = useState(false);

  const usable = state.sources.filter(isUsable);
  const used = usable.filter((source) => !excluded.includes(source.id));
  const visible = state.sources.filter((source) => matches(source.title, query));

  async function search(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2) {
      setSearchError('Digite ao menos 2 caracteres.');
      return;
    }
    if (usable.length === 0) {
      setSearchError('Nenhuma fonte pronta para buscar ainda.');
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const data = await searchApi.search(
        notebookId,
        value,
        used.length < usable.length ? used.map((source) => source.id) : undefined,
      );
      setResults({ query: data.query, items: data.results });
    } catch (err) {
      setSearchError(errorMessage(err, 'Não foi possível buscar agora.'));
    } finally {
      setSearching(false);
    }
  }

  async function reprocess(source: SourceDto) {
    try {
      await state.reprocess(source.id);
      showToast({ title: 'Reprocessando fonte', description: source.title, variant: 'info' });
    } catch (err) {
      showToast({
        title: 'Não foi possível reprocessar',
        description: errorMessage(err, ''),
        variant: 'error',
      });
    }
  }

  async function uploadFiles(files: File[]) {
    for (const file of files) {
      const invalid = validateFile(file);
      if (invalid) {
        showToast({ title: file.name, description: invalid, variant: 'error' });
        continue;
      }
      try {
        await state.upload(file);
        showToast({
          title: 'Fonte adicionada',
          description: 'Processando… avisaremos quando estiver pronta.',
          variant: 'info',
        });
      } catch (err) {
        showToast({
          title: `Não foi possível enviar ${file.name}`,
          description: errorMessage(err, ''),
          variant: 'error',
        });
      }
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!isDemo) void uploadFiles([...event.dataTransfer.files]);
  }

  return (
    <section
      aria-label="Fontes do caderno"
      className="flex h-full min-h-0 flex-col bg-panel"
      onDragOver={(event) => {
        if (isDemo) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) setDragging(false);
      }}
      onDrop={handleDrop}
    >
      <div className="flex shrink-0 flex-col gap-2.5 px-3.5 pt-3.5 pb-2.5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-[13.5px] font-semibold">
            Fontes
            <span className="rounded-[5px] bg-elevated px-1.5 py-px font-mono text-[10.5px] font-normal text-subtle">
              {state.sources.length}
            </span>
          </h2>
          <Button variant="secondary" size="xs" onClick={onAdd} disabled={isDemo}>
            <Plus /> Adicionar
          </Button>
        </div>
        <form role="search" onSubmit={search}>
          <label htmlFor={searchId} className="sr-only">
            Buscar nos materiais
          </label>
          <span className="flex h-[34px] items-center gap-2 rounded-[9px] border border-[#262626] bg-[#181818] px-2.5 focus-within:border-primary-light">
            <TextSearch className="size-3.5 shrink-0 text-icon" aria-hidden />
            <input
              id={searchId}
              type="search"
              value={query}
              maxLength={1000}
              onChange={(event) => {
                setQuery(event.target.value);
                setSearchError(null);
                if (!event.target.value) setResults(null);
              }}
              placeholder="Buscar nos materiais…"
              className="h-full min-w-0 flex-1 bg-transparent text-[12.5px] outline-none [&::-webkit-search-cancel-button]:hidden"
            />
            {searching && (
              <LoaderCircle className="size-3.5 animate-spin text-subtle" aria-hidden />
            )}
          </span>
        </form>
        {query.trim().length >= 2 && !results && !searching && (
          <p className="text-[11px] text-faint">Enter busca o assunto dentro do conteúdo.</p>
        )}
        <FormError message={searchError} />
        <p className="flex items-center gap-1.5 text-[11.5px] text-subtle">
          <Bot className="size-[13px]" aria-hidden />
          {usageLabel(usable.length, used.length)}
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {results ? (
          <SearchResults
            results={results}
            onBack={() => {
              setResults(null);
              setQuery('');
            }}
          />
        ) : state.status === 'loading' ? (
          <div className="space-y-2 p-1.5" role="status" aria-label="Carregando fontes">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : state.status === 'error' ? (
          <div className="space-y-2 p-2 text-[12.5px] text-muted">
            <p>{state.errorMessage ?? 'Não foi possível carregar as fontes.'}</p>
            <Button variant="secondary" size="xs" onClick={state.reload}>
              Tentar novamente
            </Button>
          </div>
        ) : state.sources.length === 0 ? (
          <p className="mx-1.5 my-2 text-[12.5px] leading-normal text-subtle">
            Nenhuma fonte neste caderno ainda.
          </p>
        ) : visible.length === 0 ? (
          <p className="mx-1.5 my-2 text-[12.5px] text-subtle">Nenhuma fonte com esse nome.</p>
        ) : (
          <ul className="flex flex-col gap-0.5" aria-label="Fontes">
            {visible.map((source) => {
              const Icon = TYPE_ICON[source.type];
              const canUse = isUsable(source);
              const checked = canUse && !excluded.includes(source.id);
              const busy = source.status === 'pending' || source.status === 'processing';
              const canReprocess = !isDemo && (source.status === 'failed' || needsReindex(source));
              return (
                <li
                  key={source.id}
                  aria-label={source.title}
                  className="group relative flex items-start gap-2.5 rounded-[10px] px-2 py-[9px] transition-colors hover:bg-[#1a1a1a]"
                >
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    aria-label={`Usar ${source.title} no tutor`}
                    title={canUse ? 'Usar no tutor' : 'Disponível quando a fonte estiver pronta'}
                    disabled={!canUse}
                    onClick={() => onToggle(source.id)}
                    className={cn(
                      'mt-2 flex size-4 shrink-0 items-center justify-center rounded-[5px] border-[1.5px] text-white',
                      checked ? 'border-primary bg-primary' : 'border-[#3a3a3a] bg-transparent',
                      !canUse && 'cursor-not-allowed opacity-40',
                    )}
                  >
                    <Check className={cn('size-[11px] stroke-3', !checked && 'opacity-0')} />
                  </button>
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-border-input bg-[#1e1e1e] text-dim"
                  >
                    <Icon className="size-[15px]" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p
                      className={cn(
                        'line-clamp-2 text-[12.5px] leading-[1.35] font-medium wrap-anywhere',
                        checked || !canUse ? 'text-fg' : 'text-subtle',
                      )}
                    >
                      {source.title}
                    </p>
                    <p className="mt-[3px] flex items-center gap-1.5 overflow-hidden text-[11px] whitespace-nowrap text-subtle">
                      <span className="font-mono">{sourceTypeTag(source.type)}</span>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1',
                          STATUS_COLOR[source.status],
                        )}
                      >
                        {busy ? (
                          <LoaderCircle className="size-[11px] animate-spin" aria-hidden />
                        ) : (
                          <span aria-hidden className="size-[5px] rounded-full bg-current" />
                        )}
                        {SOURCE_STATUS_LABEL[source.status]}
                      </span>
                      {source.status === 'ready' && (
                        <span className="truncate">
                          · {plural(source.chunkCount, 'trecho', 'trechos')}
                        </span>
                      )}
                    </p>
                    {busy && <ActivityBar label="Processando fonte" className="mt-[7px]" />}
                    {source.status === 'failed' && (
                      <p className="mt-[5px] text-[11.5px] leading-[1.35] text-primary-light">
                        {source.errorMessage ?? 'Não foi possível processar esta fonte.'}
                      </p>
                    )}
                    {needsReindex(source) && (
                      <p className="mt-[5px] text-[11.5px] leading-[1.35] text-warning">
                        Indexação incompleta: reprocesse para o tutor usar toda a fonte.
                      </p>
                    )}
                  </div>
                  {!isDemo && (
                    <div className="flex shrink-0 md:absolute md:top-1.5 md:right-1.5 md:rounded-lg md:bg-[#1a1a1a] md:opacity-0 md:shadow-[-8px_0_10px_#1a1a1a] md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                      {canReprocess && (
                        <IconButton
                          size="icon-sm"
                          label={`Reprocessar ${source.title}`}
                          onClick={() => void reprocess(source)}
                        >
                          <RotateCw />
                        </IconButton>
                      )}
                      <IconButton
                        size="icon-sm"
                        label={`Renomear ${source.title}`}
                        onClick={() => setRenaming(source)}
                      >
                        <Pencil />
                      </IconButton>
                      <IconButton
                        size="icon-sm"
                        tone="danger"
                        label={`Remover ${source.title}`}
                        onClick={() => setDeleting(source)}
                      >
                        <Trash2 />
                      </IconButton>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {!isDemo && (
        <div className="shrink-0 px-3 pt-2.5 pb-3">
          <button
            type="button"
            onClick={onAdd}
            className={cn(
              'flex w-full flex-col items-center gap-1.5 rounded-xl border border-dashed px-2.5 py-3.5 transition-colors',
              dragging
                ? 'border-primary bg-primary/6 text-fg'
                : 'border-[#333] text-subtle hover:border-primary hover:bg-primary/4 hover:text-fg',
            )}
          >
            <Upload className="size-[17px]" aria-hidden />
            <span className="text-[12.5px]">
              {dragging ? 'Solte para enviar' : 'Arraste arquivos ou cole um link'}
            </span>
            <span className="font-mono text-[10px] tracking-[0.04em] text-faint">
              PDF · DOCX · PPTX · TXT · MD · URL · até {MAX_UPLOAD_MB} MB
            </span>
          </button>
        </div>
      )}

      <RenameSourceDialog
        key={renaming?.id ?? 'none'}
        source={renaming}
        onClose={() => setRenaming(null)}
        onRename={state.rename}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Excluir fonte?"
        confirmLabel="Excluir fonte"
        onClose={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          await state.remove(deleting.id);
          showToast({ title: 'Fonte excluída', description: deleting.title, variant: 'success' });
        }}
      >
        <strong className="text-fg">{deleting?.title}</strong> e o texto extraído dela serão
        excluídos. O tutor deixará de citá-la.
      </ConfirmDialog>
    </section>
  );
}

function SearchResults({
  results,
  onBack,
}: {
  results: { query: string; items: SearchResult[] };
  onBack: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 px-1">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 self-start rounded-md px-1 py-1 text-xs text-[#a1a1a1] hover:text-fg"
      >
        <ArrowLeft className="size-3.5" aria-hidden /> Voltar às fontes
      </button>
      {results.items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 px-2 py-6 text-center">
          <SearchX className="size-5 text-icon" aria-hidden />
          <p className="text-[13px] font-medium">Nenhum trecho relevante encontrado</p>
          <p className="text-xs text-muted">
            Nada nas fontes responde bem a “{results.query}”. Tente outras palavras.
          </p>
        </div>
      ) : (
        <ol className="flex flex-col gap-2" aria-label="Resultados da busca">
          {results.items.map((result) => (
            <li key={result.chunkId} className="rounded-[10px] border border-[#262626] bg-card p-3">
              <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px]">
                <span className="max-w-full truncate font-medium text-fg">
                  {result.sourceTitle}
                </span>
                {formatLocation(result) && (
                  <span className="font-mono text-subtle">{formatLocation(result)}</span>
                )}
                <span className="text-faint">
                  {formatPercent(result.similarity)} de similaridade
                </span>
              </p>
              <p className="mt-1.5 line-clamp-5 text-xs leading-relaxed whitespace-pre-line text-muted">
                {result.content}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function RenameSourceDialog({
  source,
  onClose,
  onRename,
}: {
  source: SourceDto | null;
  onClose: () => void;
  onRename: (id: string, title: string) => Promise<void>;
}) {
  const formId = useId();
  const [title, setTitle] = useState(source?.title ?? '');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!source) return;
    const value = title.trim();
    if (value.length < 1) {
      setError('Informe um título.');
      return;
    }
    setSaving(true);
    try {
      await onRename(source.id, value);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível renomear.'));
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={source !== null}
      onClose={onClose}
      size="md"
      icon={Pencil}
      title="Renomear fonte"
      description="O novo título aparece nas citações do tutor."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate>
        <TextField
          label="Título"
          value={title}
          maxLength={300}
          onChange={(event) => setTitle(event.target.value)}
          error={error}
        />
      </form>
    </Dialog>
  );
}

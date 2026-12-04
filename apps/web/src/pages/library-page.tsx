import {
  ArrowUpDown,
  File,
  FileText,
  FolderPlus,
  Globe,
  LayoutGrid,
  List,
  Plus,
  Presentation,
  RotateCw,
  ScrollText,
  SearchX,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import {
  libraryPath,
  notebookPath,
  summaryPath,
  type LibraryTab,
} from '@/components/layout/nav-items';
import { NotebookCard, NotebookListRow } from '@/components/notebooks/notebook-card';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { DemoBadge } from '@/components/ui/badge';
import { Button, IconButton } from '@/components/ui/button';
import { Chip, ChipGroup } from '@/components/ui/chips';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookDot } from '@/components/ui/notebook-tile';
import { PageHeader } from '@/components/ui/page-header';
import { SearchInput } from '@/components/ui/search-input';
import { SegmentedControl } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { SourceStatusBadge } from '@/components/ui/source-status';
import { sourceTypeTag } from '@/lib/source-labels';
import { UnderlineTabs } from '@/components/ui/tabs';
import { tabPanelId } from '@/lib/tab-ids';
import { useLayout } from '@/hooks/use-layout';
import { useLibrary } from '@/hooks/use-library';
import { useToast } from '@/hooks/use-toast';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { formatRelativeTime, isNew, plural } from '@/lib/format';
import { filterNotebooks, matches } from '@/lib/workspace';
import { ApiError } from '@/services/api';
import { type SourceDto, type SourceType } from '@/services/sources';
import { MATERIAL_LABEL, type MaterialSummaryDto } from '@/services/study';
import type { NotebookSummary } from '@/types/domain';

type TypeFilter = 'all' | SourceType;
type SortKey = 'recent' | 'name' | 'sources';
type ViewMode = 'grid' | 'list';

const TYPE_FILTERS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'pdf', label: 'PDF' },
  { value: 'docx', label: 'DOCX' },
  { value: 'pptx', label: 'PPTX' },
  { value: 'txt', label: 'TXT' },
  { value: 'md', label: 'MD' },
  { value: 'url', label: 'URL' },
];

const SOURCE_ICON: Record<SourceType, LucideIcon> = {
  pdf: FileText,
  docx: FileText,
  pptx: Presentation,
  txt: File,
  md: File,
  url: Globe,
};

const VIEW_KEY = 'docsense:library-view';

const readView = (): ViewMode => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'list' ? 'list' : 'grid';
  } catch {
    return 'grid';
  }
};

function sortNotebooks(notebooks: NotebookSummary[], key: SortKey) {
  if (key === 'name') return notebooks.toSorted((a, b) => a.title.localeCompare(b.title, 'pt-BR'));
  if (key === 'sources') return notebooks.toSorted((a, b) => b.sourceCount - a.sourceCount);
  return notebooks.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function LibraryPage() {
  const { openCreateNotebook } = useLayout();
  const workspace = useWorkspaceData({ refresh: false });
  const library = useLibrary({ poll: true });
  const [params, setParams] = useSearchParams();
  const tabParam = params.get('aba');
  const tab: LibraryTab = tabParam === 'fontes' || tabParam === 'recentes' ? tabParam : 'cadernos';
  const query = params.get('q') ?? '';
  const [type, setType] = useState<TypeFilter>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const [view, setView] = useState<ViewMode>(readView);

  function setTab(next: LibraryTab) {
    setParams(new URLSearchParams(libraryPath(next, query || undefined).split('?')[1] ?? ''), {
      replace: true,
    });
  }

  function setQuery(value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set('q', value);
    else next.delete('q');
    setParams(next, { replace: true });
  }

  function clearFilters() {
    setQuery('');
    setType('all');
  }

  function changeView(next: ViewMode) {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Preference is only kept for this session.
    }
  }

  const noNotebooks = workspace.status === 'ready' && workspace.notebooks.length === 0;

  return (
    <div className="flex flex-col gap-[18px]">
      <PageHeader
        title={<>Biblioteca {workspace.isDemo && <DemoBadge />}</>}
        description="Seus cadernos, fontes e materiais gerados em um só lugar."
        actions={
          <Button onClick={openCreateNotebook}>
            <FolderPlus /> Novo caderno
          </Button>
        }
      />

      <UnderlineTabs
        label="Seções da biblioteca"
        idBase="library"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'cadernos', label: 'Cadernos', count: workspace.notebooks.length },
          {
            value: 'fontes',
            label: 'Todas as fontes',
            ...(library.status === 'ready' && { count: library.sources.length }),
          },
          {
            value: 'recentes',
            label: 'Materiais recentes',
            ...(library.status === 'ready' && { count: library.materials.length }),
          },
        ]}
      />

      <div
        role="tabpanel"
        id={tabPanelId('library', tab)}
        aria-labelledby={`library-tab-${tab}`}
        className="flex flex-col gap-[18px]"
      >
        {workspace.status === 'error' ? (
          <NotebooksLoadError
            message={workspace.errorMessage ?? 'Tente novamente em instantes.'}
            onRetry={workspace.reload}
          />
        ) : noNotebooks ? (
          <FirstNotebook onCreate={openCreateNotebook} />
        ) : (
          <>
            {tab !== 'recentes' && (
              <div className="flex flex-wrap items-center gap-2.5">
                <SearchInput
                  aria-label={tab === 'cadernos' ? 'Filtrar cadernos' : 'Filtrar fontes'}
                  placeholder={
                    tab === 'cadernos'
                      ? 'Filtrar por nome ou descrição'
                      : 'Filtrar por nome da fonte'
                  }
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  className="max-w-[340px] min-w-[200px] flex-[1_1_220px] bg-[#181818]"
                />
                <ChipGroup label="Tipo de fonte">
                  {TYPE_FILTERS.map((filter) => (
                    <Chip
                      key={filter.value}
                      active={type === filter.value}
                      onClick={() => setType(filter.value)}
                      className="h-[30px] px-[11px] font-mono text-[11px]"
                    >
                      {filter.label}
                    </Chip>
                  ))}
                </ChipGroup>
                {tab === 'cadernos' && (
                  <div className="ml-auto flex items-center gap-2">
                    <label className="flex h-[34px] items-center gap-1.5 rounded-(--radius-control) border border-border-input bg-[#181818] pr-1 pl-2.5 text-[12.5px] text-muted">
                      <ArrowUpDown className="size-3.5" aria-hidden />
                      <span className="sr-only">Ordenar por</span>
                      <select
                        value={sort}
                        onChange={(event) => setSort(event.target.value as SortKey)}
                        className="cursor-pointer bg-transparent px-1 text-[12.5px] text-fg outline-none"
                      >
                        <option value="recent">Mais recentes</option>
                        <option value="name">Nome (A–Z)</option>
                        <option value="sources">Mais fontes</option>
                      </select>
                    </label>
                    <SegmentedControl
                      label="Visualização"
                      value={view}
                      onChange={changeView}
                      className="h-[34px]"
                      options={[
                        { value: 'grid', label: 'Grade', icon: LayoutGrid, iconOnly: true },
                        { value: 'list', label: 'Lista', icon: List, iconOnly: true },
                      ]}
                    />
                  </div>
                )}
              </div>
            )}

            {tab === 'cadernos' && (
              <NotebooksTab
                notebooks={workspace.notebooks}
                loading={workspace.status === 'loading'}
                isDemo={workspace.isDemo}
                query={query}
                type={type}
                sort={sort}
                view={view}
                onClear={clearFilters}
              />
            )}
            {tab === 'fontes' && (
              <SourcesTab
                library={library}
                notebooks={workspace.notebooks}
                query={query}
                type={type}
                onClear={clearFilters}
              />
            )}
            {tab === 'recentes' && <RecentTab library={library} notebooks={workspace.notebooks} />}
          </>
        )}
      </div>
    </div>
  );
}

function FirstNotebook({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="flex flex-col items-center gap-[18px] rounded-[18px] border border-dashed border-border-strong bg-[radial-gradient(ellipse_at_top,rgba(229,57,37,.05),transparent_60%)] px-6 py-12 text-center">
      <div className="flex gap-2" aria-hidden>
        {['PDF', 'PPTX', 'URL'].map((label, index) => (
          <span
            key={label}
            className={cn(
              'rounded-lg border border-[#2e2e2e] bg-raised px-2.5 py-1.5 font-mono text-[11px] text-dim',
              index === 0 && '-rotate-[4deg]',
              index === 2 && 'rotate-[4deg]',
            )}
          >
            {label}
          </span>
        ))}
      </div>
      <div className="max-w-[440px]">
        <h2 className="text-xl font-semibold tracking-[-0.02em]">
          Seu primeiro caderno começa com um material
        </h2>
        <p className="mt-2 text-sm leading-normal text-muted text-pretty">
          Crie um caderno para um assunto, adicione PDFs, slides, documentos ou links e estude com
          um tutor que cita as próprias fontes.
        </p>
      </div>
      <ol className="grid w-full max-w-[620px] grid-cols-[repeat(auto-fit,minmax(160px,1fr))] gap-2.5">
        {['Crie um caderno', 'Adicione suas fontes', 'Converse e pratique'].map((step, index) => (
          <li key={step} className="rounded-xl border border-[#262626] bg-card p-3 text-left">
            <span className="font-mono text-[11px] text-primary">0{index + 1}</span>
            <p className="mt-1.5 text-[13px]">{step}</p>
          </li>
        ))}
      </ol>
      <Button size="lg" onClick={onCreate}>
        <FolderPlus /> Criar primeiro caderno
      </Button>
    </div>
  );
}

function NoResults({ onClear }: { onClear: () => void }) {
  return (
    <EmptyState
      compact
      icon={SearchX}
      title="Nada encontrado"
      description="Tente outro termo ou remova os filtros."
      action={
        <Button variant="secondary" size="sm" onClick={onClear}>
          Limpar filtros
        </Button>
      }
    />
  );
}

function NotebooksTab({
  notebooks,
  loading,
  isDemo,
  query,
  type,
  sort,
  view,
  onClear,
}: {
  notebooks: NotebookSummary[];
  loading: boolean;
  isDemo: boolean;
  query: string;
  type: TypeFilter;
  sort: SortKey;
  view: ViewMode;
  onClear: () => void;
}) {
  const { openCreateNotebook, openEditNotebook, openDeleteNotebook, openCover } = useLayout();
  const actions = isDemo
    ? {}
    : {
        onEdit: openEditNotebook,
        onDelete: openDeleteNotebook,
        onCover: (notebook: NotebookSummary) => openCover(notebook),
      };
  const filtered = sortNotebooks(
    filterNotebooks(notebooks, query).filter(
      (notebook) => type === 'all' || notebook.sourceTypes.includes(type),
    ),
    sort,
  );

  if (loading) {
    return (
      <div
        className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5"
        role="status"
        aria-label="Carregando cadernos"
      >
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-[252px] rounded-[14px]" />
        ))}
      </div>
    );
  }

  if (filtered.length === 0) return <NoResults onClear={onClear} />;

  if (view === 'list') {
    return (
      <div className="overflow-hidden rounded-[14px] border border-[#262626] bg-inset">
        <div
          aria-hidden
          className="hidden grid-cols-[minmax(0,2.2fr)_1.1fr_90px_110px_104px] gap-3 border-b border-[#222] bg-[#181818] px-4 py-2.5 font-mono text-[10.5px] tracking-[0.08em] text-[#777] uppercase md:grid"
        >
          <span>Caderno</span>
          <span>Tipos</span>
          <span>Fontes</span>
          <span>Atualizado</span>
          <span />
        </div>
        <ul aria-label="Cadernos">
          {filtered.map((notebook) => (
            <NotebookListRow key={notebook.id} notebook={notebook} {...actions} />
          ))}
        </ul>
      </div>
    );
  }

  return (
    <ul
      className="grid grid-cols-[repeat(auto-fill,minmax(250px,1fr))] gap-3.5"
      aria-label="Cadernos"
    >
      {filtered.map((notebook) => (
        <li key={notebook.id}>
          <NotebookCard notebook={notebook} {...actions} />
        </li>
      ))}
      {!isDemo && (
        <li>
          <button
            type="button"
            onClick={openCreateNotebook}
            className="flex h-full min-h-[252px] w-full flex-col items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-[#333] text-[13.5px] text-subtle transition-colors hover:border-primary hover:bg-primary/4 hover:text-fg"
          >
            <span className="flex size-[38px] items-center justify-center rounded-[11px] border border-[#333]">
              <Plus className="size-[18px]" aria-hidden />
            </span>
            Criar caderno
          </button>
        </li>
      )}
    </ul>
  );
}

function SourcesTab({
  library,
  notebooks,
  query,
  type,
  onClear,
}: {
  library: ReturnType<typeof useLibrary>;
  notebooks: NotebookSummary[];
  query: string;
  type: TypeFilter;
  onClear: () => void;
}) {
  const { showToast } = useToast();
  const [toDelete, setToDelete] = useState<SourceDto | null>(null);
  const titles = useMemo(
    () => new Map(notebooks.map((notebook) => [notebook.id, notebook.title])),
    [notebooks],
  );
  const filtered = library.sources.filter(
    (source) => (type === 'all' || source.type === type) && matches(source.title, query),
  );

  async function reprocess(source: SourceDto) {
    try {
      await library.reprocessSource(source.id);
      showToast({ title: 'Reprocessando fonte', description: source.title, variant: 'info' });
    } catch (error) {
      showToast({
        title: 'Não foi possível reprocessar',
        description: error instanceof ApiError ? error.message : undefined,
        variant: 'error',
      });
    }
  }

  if (library.status === 'loading') {
    return (
      <div className="space-y-2" role="status" aria-label="Carregando fontes">
        {[0, 1, 2, 3].map((key) => (
          <Skeleton key={key} className="h-14" />
        ))}
      </div>
    );
  }
  if (library.status === 'error') {
    return (
      <EmptyState
        compact
        icon={SearchX}
        title="Não foi possível carregar as fontes"
        description={library.errorMessage ?? undefined}
        action={
          <Button variant="secondary" size="sm" onClick={library.reload}>
            Tentar novamente
          </Button>
        }
      />
    );
  }
  if (library.sources.length === 0) {
    return (
      <EmptyState
        compact
        icon={FileText}
        title="Nenhuma fonte ainda"
        description="Use “Adicionar material” para enviar arquivos ou importar páginas da web."
      />
    );
  }
  if (filtered.length === 0) return <NoResults onClear={onClear} />;

  const grid = 'md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.2fr)_60px_118px_96px_68px]';

  return (
    <>
      <div className="overflow-hidden rounded-[14px] border border-[#262626] bg-inset">
        <div
          aria-hidden
          className={cn(
            'hidden gap-3 border-b border-[#222] bg-[#181818] px-4 py-2.5 font-mono text-[10.5px] tracking-[0.08em] text-[#777] uppercase md:grid',
            grid,
          )}
        >
          <span>Fonte</span>
          <span>Caderno</span>
          <span>Tipo</span>
          <span>Status</span>
          <span>Adicionada</span>
          <span />
        </div>
        <ul aria-label="Fontes">
          {filtered.map((source) => {
            const Icon = SOURCE_ICON[source.type];
            const canReprocess =
              !library.isDemo && (source.status === 'failed' || source.status === 'ready');
            const notebookTitle = titles.get(source.notebookId) ?? '';
            return (
              <li
                key={source.id}
                className={cn(
                  'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-divider px-4 py-[11px] transition-colors last:border-b-0 hover:bg-[#1a1a1a]',
                  grid,
                )}
              >
                <div className="flex min-w-0 items-center gap-[11px]">
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-border-input bg-[#1f1f1f] text-dim"
                  >
                    <Icon className="size-[15px]" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{source.title}</p>
                    <p className="truncate text-[11.5px] text-subtle">
                      {source.status === 'ready'
                        ? plural(source.chunkCount, 'trecho indexado', 'trechos indexados')
                        : (source.originalUrl ?? sourceTypeTag(source.type))}
                      <span className="md:hidden"> · {notebookTitle}</span>
                    </p>
                    {source.status === 'failed' && source.errorMessage && (
                      <p className="mt-1 text-[11.5px] leading-snug text-primary-light">
                        {source.errorMessage}
                      </p>
                    )}
                    <span className="mt-1 inline-block md:hidden">
                      <SourceStatusBadge status={source.status} />
                    </span>
                  </div>
                </div>
                {library.isDemo ? (
                  <span className="hidden min-w-0 items-center gap-[7px] text-[12.5px] text-dim md:flex">
                    <NotebookDot id={source.notebookId} />
                    <span className="truncate">{notebookTitle}</span>
                  </span>
                ) : (
                  <Link
                    to={notebookPath(source.notebookId)}
                    className="hidden min-w-0 items-center gap-[7px] text-[12.5px] text-dim hover:text-fg md:flex"
                  >
                    <NotebookDot id={source.notebookId} />
                    <span className="truncate">{notebookTitle}</span>
                  </Link>
                )}
                <span className="hidden font-mono text-[11px] text-[#a1a1a1] md:block">
                  {sourceTypeTag(source.type)}
                </span>
                <span className="hidden md:block">
                  <SourceStatusBadge status={source.status} />
                </span>
                <span className="hidden font-mono text-[11.5px] text-subtle md:block">
                  {formatRelativeTime(source.createdAt)}
                </span>
                <div className="flex justify-end gap-0.5">
                  {canReprocess && (
                    <IconButton
                      label={`Reprocessar ${source.title}`}
                      onClick={() => void reprocess(source)}
                    >
                      <RotateCw />
                    </IconButton>
                  )}
                  {!library.isDemo && (
                    <IconButton
                      label={`Excluir ${source.title}`}
                      tone="danger"
                      onClick={() => setToDelete(source)}
                    >
                      <Trash2 />
                    </IconButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
      <ConfirmDialog
        open={toDelete !== null}
        title="Excluir fonte?"
        confirmLabel="Excluir fonte"
        onClose={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return;
          await library.removeSource(toDelete.id);
          showToast({ title: 'Fonte excluída', description: toDelete.title, variant: 'success' });
        }}
      >
        <strong className="text-fg">{toDelete?.title}</strong> e o texto extraído dela serão
        excluídos. O tutor deixará de citá-la.
      </ConfirmDialog>
    </>
  );
}

function RecentTab({
  library,
  notebooks,
}: {
  library: ReturnType<typeof useLibrary>;
  notebooks: NotebookSummary[];
}) {
  const navigate = useNavigate();
  const titles = new Map(notebooks.map((notebook) => [notebook.id, notebook.title]));
  const materials = library.materials.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));

  if (library.status === 'loading') {
    return (
      <div
        className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5"
        role="status"
        aria-label="Carregando materiais"
      >
        {[0, 1, 2].map((key) => (
          <Skeleton key={key} className="h-[190px] rounded-[14px]" />
        ))}
      </div>
    );
  }
  if (materials.length === 0) {
    return (
      <EmptyState
        compact
        icon={ScrollText}
        title="Nenhum material gerado ainda"
        description="Abra um caderno e use as ferramentas para gerar resumos, guias de estudo, conceitos-chave, glossários e revisões."
      />
    );
  }

  return (
    <ul
      className="grid grid-cols-[repeat(auto-fill,minmax(230px,1fr))] gap-3.5"
      aria-label="Materiais recentes"
    >
      {materials.map((material: MaterialSummaryDto) => {
        const fresh = isNew(material.createdAt);
        return (
          <li key={material.id}>
            <button
              type="button"
              disabled={library.isDemo}
              onClick={() => navigate(summaryPath(material.id))}
              className="block w-full rounded-[14px] border border-border bg-card p-2 text-left transition-[border-color,transform] enabled:hover:-translate-y-px enabled:hover:border-border-hover"
            >
              <span
                aria-hidden
                className="relative flex h-28 flex-col gap-2 overflow-hidden rounded-[9px] border border-[#262626] bg-[#1e1e1e] p-3.5"
              >
                <span className="self-start rounded-[5px] bg-[#262626] px-[7px] py-[3px] font-mono text-[10px] tracking-[0.06em] text-dim uppercase">
                  {MATERIAL_LABEL[material.type]}
                </span>
                <span className="h-1.5 w-[78%] rounded-[3px] bg-[#2a2a2a]" />
                <span className="h-1.5 w-[92%] rounded-[3px] bg-[#262626]" />
                <span className="h-1.5 w-[64%] rounded-[3px] bg-[#262626]" />
                {fresh && (
                  <span className="absolute top-3 right-3 rounded-[5px] bg-primary px-1.5 py-0.5 font-mono text-[10px] text-white">
                    NOVO
                  </span>
                )}
              </span>
              <span className="block px-1.5 pt-3 pb-1">
                <span className="block text-[13.5px] leading-snug font-medium">
                  {material.title}
                </span>
                <span className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-subtle">
                  <NotebookDot id={material.notebookId} className="size-1.5" />
                  <span className="truncate">{titles.get(material.notebookId) ?? ''}</span>
                  <span aria-hidden>·</span>
                  <span className="shrink-0">{formatRelativeTime(material.createdAt)}</span>
                </span>
                <span className="sr-only">
                  {fresh ? 'Novo. ' : ''}
                  {plural(material.sectionCount, 'seção', 'seções')}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

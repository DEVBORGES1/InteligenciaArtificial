import {
  Bot,
  Files,
  ImagePlus,
  Layers,
  Pencil,
  Sparkles,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { NotebookCoverBanner } from '@/components/covers/notebook-cover-banner';
import { flashcardsPath, rememberNotebook } from '@/components/layout/nav-items';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { SourcesPanel } from '@/components/study/sources-panel';
import { ToolsPanel, type GeneratedItem, type ToolId } from '@/components/study/tools-panel';
import { TutorPanel } from '@/components/tutor/tutor-panel';
import { ButtonLink, IconButton } from '@/components/ui/button';
import { Button } from '@/components/ui/button';
import { NotebookTile } from '@/components/ui/notebook-tile';
import { PageSkeleton } from '@/components/ui/skeleton';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useLayout } from '@/hooks/use-layout';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useSources } from '@/hooks/use-sources';
import { useToast } from '@/hooks/use-toast';
import { useRefreshAggregates, useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatRelativeTime, plural } from '@/lib/format';
import { isUsable, usageLabel } from '@/lib/source-usage';
import { toNotebookSummary, weakTopics } from '@/lib/workspace';
import { isInProgress } from '@/services/sources';
import { MATERIAL_LABEL, studyApi } from '@/services/study';
import type { NotebookSummary } from '@/types/domain';
import { NotFoundPage } from './not-found-page';

type MobileTab = 'fontes' | 'tutor' | 'ferramentas';

const MOBILE_TABS: { value: MobileTab; label: string; icon: LucideIcon }[] = [
  { value: 'fontes', label: 'Fontes', icon: Files },
  { value: 'tutor', label: 'Tutor', icon: Bot },
  { value: 'ferramentas', label: 'Ferramentas', icon: Sparkles },
];

const MAX_SUGGESTIONS = 3;

export function NotebookPage() {
  const { id = '' } = useParams();
  const { status, notebooks, errorMessage: loadError, reload } = useNotebooks();

  if (status === 'loading') return <PageSkeleton />;
  if (status === 'error') {
    return (
      <div className="p-6">
        <NotebooksLoadError
          message={loadError ?? 'Tente novamente em instantes.'}
          onRetry={reload}
        />
      </div>
    );
  }
  const notebook = notebooks.find((item) => item.id === id);
  if (!notebook) {
    return (
      <div className="p-6">
        <NotFoundPage />
      </div>
    );
  }

  const summary = toNotebookSummary(notebook);
  // Keyed by id: switching notebooks starts fresh sources, selection and tools state.
  return <StudyEnvironment key={notebook.id} notebook={summary} />;
}

/** Notebook study environment: sources, tutor and tools side by side. */
function StudyEnvironment({ notebook }: { notebook: NotebookSummary }) {
  const { openAddMaterial, openEditNotebook, openDeleteNotebook, openGenerate, openCover } =
    useLayout();
  const { showToast } = useToast();
  const { enabled: demo } = useDemoMode();
  const { topics } = useWorkspaceData({ refresh: false });
  const refreshAggregates = useRefreshAggregates();
  const sources = useSources(notebook.id, `${notebook.sourceCount}:${notebook.updatedAt}`);
  const [params, setParams] = useSearchParams();
  const [excluded, setExcluded] = useState<string[]>([]);
  const [mobileTab, setMobileTab] = useState<MobileTab>('tutor');
  const [toolsOpen, setToolsOpen] = useState(false);
  const [materials, setMaterials] = useState<GeneratedItem[] | null>(null);
  const [busy, setBusy] = useState<ToolId | null>(null);

  const isMobile = useMediaQuery('(max-width: 767px)');
  const wide = useMediaQuery('(min-width: 1280px)');

  useEffect(() => rememberNotebook(notebook.id), [notebook.id]);

  useEffect(() => {
    let active = true;
    studyApi
      .listMaterials(notebook.id)
      .then((data) => active && setMaterials(data))
      .catch(() => active && setMaterials([]));
    return () => {
      active = false;
    };
  }, [notebook.id]);

  const conversationId = params.get('c');
  const changeConversation = useCallback(
    (next: string | null, options?: { replace?: boolean }) => {
      setParams(
        (current) => {
          const updated = new URLSearchParams(current);
          if (next) updated.set('c', next);
          else updated.delete('c');
          return updated;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setParams],
  );

  const usable = sources.sources.filter(isUsable);
  const used = usable.filter((source) => !excluded.includes(source.id));
  const usedIds = used.map((source) => source.id);
  // Every ready source checked: let the API use the whole notebook.
  const sourceFilter = used.length < usable.length ? usedIds : undefined;
  const processing = sources.sources.filter(isInProgress).length;
  const label = usageLabel(usable.length, used.length);

  const suggestions = useMemo(() => {
    const items: string[] = [];
    if (!demo) {
      for (const topic of weakTopics(topics.filter((item) => item.notebookId === notebook.id))) {
        items.push(`Explique ${topic.topic} com um exemplo`);
      }
    }
    const first = usable[0];
    if (first) items.push(`Quais são os pontos principais de “${first.title}”?`);
    if (usable.length > 1) items.push('Compare as ideias centrais das minhas fontes');
    if (usable.length > 0) items.push('Quais conceitos mais aparecem nas minhas fontes?');
    return items.slice(0, MAX_SUGGESTIONS);
    // `usable` is derived from sources: depend on the list itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [demo, topics, notebook.id, sources.sources]);

  const toolsDisabled =
    sources.status === 'loading'
      ? 'Carregando fontes…'
      : usable.length === 0
        ? 'As ferramentas ficam disponíveis quando houver ao menos uma fonte pronta.'
        : used.length === 0
          ? 'Marque ao menos uma fonte para gerar materiais.'
          : null;

  async function runTool(tool: ToolId, topic?: string) {
    if (tool === 'flashcards' || tool === 'quiz') {
      openGenerate({ kind: tool, notebookId: notebook.id, sourceIds: sourceFilter });
      return;
    }
    setBusy(tool);
    try {
      const created = await studyApi.generateMaterial(notebook.id, {
        type: tool,
        ...(topic && { topic }),
        ...(sourceFilter && { sourceIds: sourceFilter }),
      });
      setMaterials((current) => [created, ...(current ?? [])]);
      refreshAggregates();
      showToast({
        title: `${MATERIAL_LABEL[created.type]} gerado`,
        description: `${created.title} · disponível em Resumos e guias`,
        variant: 'success',
      });
    } catch (err) {
      showToast({
        title: 'Não foi possível gerar',
        description: errorMessage(err, 'Tente novamente em instantes.'),
        variant: 'error',
      });
    } finally {
      setBusy(null);
    }
  }

  const meta = [
    plural(sources.sources.length || notebook.sourceCount, 'fonte', 'fontes'),
    processing > 0 ? `${processing} em processamento` : null,
    `atualizado ${formatRelativeTime(notebook.updatedAt)}`,
  ]
    .filter(Boolean)
    .join(' · ');

  const sourcesPanel = (
    <SourcesPanel
      notebookId={notebook.id}
      state={sources}
      excluded={excluded}
      onToggle={(id) =>
        setExcluded((current) =>
          current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
        )
      }
      onAdd={() => openAddMaterial(notebook.id)}
    />
  );
  const tutorPanel = (
    <TutorPanel
      notebookId={notebook.id}
      conversationId={conversationId}
      onConversationChange={changeConversation}
      usableCount={usable.length}
      usedSourceIds={usedIds}
      usageLabel={label}
      suggestions={suggestions}
      onShowSources={() => (isMobile ? setMobileTab('fontes') : undefined)}
    />
  );
  const toolsPanel = (onClose?: () => void) => (
    <ToolsPanel
      materials={materials}
      busy={busy}
      disabled={toolsDisabled}
      onRun={(tool, topic) => void runTool(tool, topic)}
      onClose={onClose}
    />
  );

  return (
    <div className="flex h-full animate-fade-in flex-col">
      <header className="shrink-0 border-b border-divider">
        {notebook.cover && (
          <NotebookCoverBanner
            notebookId={notebook.id}
            cover={notebook.cover}
            onChange={() => openCover(notebook)}
            onReposition={() => openCover(notebook, 'adjust')}
          />
        )}
        <div
          className={cn(
            'flex flex-wrap items-center gap-3 pr-4 pl-5',
            notebook.cover ? 'pt-0 pb-3' : 'py-3',
          )}
        >
          <NotebookTile
            id={notebook.id}
            title={notebook.title}
            size={notebook.cover ? 'lg' : 'md'}
            className={cn(
              notebook.cover &&
                'relative -mt-4 self-start shadow-[0_0_0_3px_var(--color-surface)] md:-mt-5',
            )}
          />
          <div className={cn('min-w-40 flex-1', notebook.cover && 'pt-2.5')}>
            <h1 className="truncate text-base font-semibold tracking-[-0.01em] md:text-[17px]">
              {notebook.title}
            </h1>
            {notebook.description && (
              <p className="mt-0.5 line-clamp-1 text-[12.5px] text-muted">{notebook.description}</p>
            )}
            <p className="mt-px truncate text-xs text-subtle">{meta}</p>
          </div>
          <div className={cn('flex items-center gap-1.5', notebook.cover && 'pt-2.5')}>
            {!notebook.cover && (
              <IconButton label="Adicionar capa" onClick={() => openCover(notebook)}>
                <ImagePlus />
              </IconButton>
            )}
            {!isMobile && !wide && (
              <Button
                size="sm"
                variant="secondary"
                aria-pressed={toolsOpen}
                onClick={() => setToolsOpen((open) => !open)}
                className={cn(toolsOpen && 'border-primary/40 bg-primary/12 text-primary-light')}
              >
                <Sparkles /> Ferramentas
              </Button>
            )}
            <ButtonLink
              to={flashcardsPath(notebook.id)}
              variant="secondary"
              size="icon-sm"
              aria-label="Flashcards do caderno"
              title="Flashcards do caderno"
            >
              <Layers />
            </ButtonLink>
            <IconButton label="Editar caderno" onClick={() => openEditNotebook(notebook)}>
              <Pencil />
            </IconButton>
            <IconButton
              label="Excluir caderno"
              tone="danger"
              onClick={() => openDeleteNotebook(notebook)}
            >
              <Trash2 />
            </IconButton>
          </div>
        </div>
      </header>

      {isMobile ? (
        <>
          <div
            role="tablist"
            aria-label="Seções do caderno"
            className="flex shrink-0 gap-1.5 border-b border-divider px-3 py-2.5"
          >
            {MOBILE_TABS.map((tab) => {
              const active = mobileTab === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setMobileTab(tab.value)}
                  className={cn(
                    'flex h-9 flex-1 items-center justify-center gap-1.5 rounded-[10px] border text-[12.5px] font-medium',
                    active
                      ? 'border-primary/40 bg-primary/12 text-fg'
                      : 'border-border-input bg-[#181818] text-muted',
                  )}
                >
                  <tab.icon className="size-3.5" aria-hidden />
                  {tab.label}
                </button>
              );
            })}
          </div>
          <div role="tabpanel" aria-label={mobileTab} className="min-h-0 flex-1">
            {mobileTab === 'fontes'
              ? sourcesPanel
              : mobileTab === 'tutor'
                ? tutorPanel
                : toolsPanel()}
          </div>
        </>
      ) : (
        <div
          className={cn(
            'relative grid min-h-0 flex-1',
            wide ? 'grid-cols-[296px_1fr_300px]' : 'grid-cols-[272px_1fr]',
          )}
        >
          <div className="min-h-0 border-r border-divider">{sourcesPanel}</div>
          <div className="min-h-0 min-w-0">{tutorPanel}</div>
          {wide ? (
            <div className="min-h-0 border-l border-divider">{toolsPanel()}</div>
          ) : (
            toolsOpen && (
              <div className="absolute inset-y-0 right-0 z-8 w-full max-w-[340px] animate-fade-in border-l border-border shadow-[-18px_0_48px_rgba(0,0,0,.45)]">
                {toolsPanel(() => setToolsOpen(false))}
              </div>
            )
          )}
        </div>
      )}
    </div>
  );
}

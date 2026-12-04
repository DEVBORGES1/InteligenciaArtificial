import { useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useSearchParams } from 'react-router';
import { DashboardProvider } from '@/contexts/dashboard-provider';
import { NotebooksProvider } from '@/contexts/notebooks-provider';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import type { NotebookSummary } from '@/types/domain';
import { useCoverActions } from '@/hooks/use-cover-actions';
import { CoverDialog } from '../covers/cover-dialog';
import { DeleteNotebookDialog } from '../notebooks/delete-notebook-dialog';
import { NotebookFormDialog } from '../notebooks/notebook-form-dialog';
import { AddMaterialDialog } from '../sources/add-material-dialog';
import { GenerateDialog, type GenerateRequest } from '../study/generate-dialog';
import { Toaster } from '../ui/toaster';
import { DemoBanner } from './demo-banner';
import { BottomNav, MobileDrawer } from './mobile-nav';
import { crumbsFor } from './nav-items';
import { SidebarContent } from './sidebar';
import { MobileHeader, Topbar } from './topbar';

export interface LayoutOutletContext {
  /** Opens "Adicionar material", preselecting a notebook when given. */
  openAddMaterial: (notebookId?: string) => void;
  openCreateNotebook: () => void;
  openEditNotebook: (notebook: NotebookSummary) => void;
  openDeleteNotebook: (notebook: NotebookSummary) => void;
  /** Opens "Alterar capa"; `adjust` goes straight to the framing of the current cover. */
  openCover: (notebook: NotebookSummary, step?: 'choose' | 'adjust') => void;
  /** Opens "Gerar flashcards" / "Criar simulado". */
  openGenerate: (request: GenerateRequest) => void;
  /** Title of the current item for the breadcrumbs (e.g. the quiz being taken). */
  setPageTitle: (title: string | null) => void;
}

const SIDEBAR_KEY = 'docsense:sidebar';

/** Protected app shell. Notebooks and aggregates are loaded once here for every page. */
export function AppLayout() {
  return (
    <NotebooksProvider>
      <DashboardProvider>
        <AppShell />
      </DashboardProvider>
    </NotebooksProvider>
  );
}

function readSidebarPreference(): boolean | null {
  try {
    const value = localStorage.getItem(SIDEBAR_KEY);
    return value === 'collapsed' ? true : value === 'expanded' ? false : null;
  } catch {
    return null;
  }
}

function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [addMaterial, setAddMaterial] = useState<{ notebookId: string | null } | null>(null);
  const [notebookForm, setNotebookForm] = useState<{ notebook: NotebookSummary | null } | null>(
    null,
  );
  const [notebookToDelete, setNotebookToDelete] = useState<NotebookSummary | null>(null);
  const [coverTarget, setCoverTarget] = useState<{
    notebookId: string;
    step: 'choose' | 'adjust';
    opening: number;
  } | null>(null);
  const openCover = useCallback(
    (notebook: NotebookSummary, step: 'choose' | 'adjust' = 'choose') => {
      setCoverTarget((current) => ({
        notebookId: notebook.id,
        step,
        opening: (current?.opening ?? 0) + 1,
      }));
    },
    [],
  );
  const saveCoverChange = useCoverActions();
  const [pageTitle, setPageTitle] = useState<string | null>(null);
  const [generate, setGenerate] = useState<GenerateRequest | null>(null);
  const [generateKey, setGenerateKey] = useState(0);
  const openGenerate = useCallback((request: GenerateRequest) => {
    setGenerateKey((key) => key + 1);
    setGenerate(request);
  }, []);
  const location = useLocation();
  const [search] = useSearchParams();
  const { enabled: demo } = useDemoMode();
  const { showToast } = useToast();
  const { notebooks } = useNotebooks();
  const mainRef = useRef<HTMLElement>(null);

  // Sidebar: collapsed automatically below 1100 px unless the user chose otherwise.
  const narrow = useMediaQuery('(max-width: 1099px)');
  const [collapsePreference, setCollapsePreference] = useState(readSidebarPreference);
  const collapsed = collapsePreference ?? narrow;
  const toggleCollapse = useCallback(() => {
    const next = !collapsed;
    setCollapsePreference(next);
    try {
      localStorage.setItem(SIDEBAR_KEY, next ? 'collapsed' : 'expanded');
    } catch {
      // Preference is only kept for this session.
    }
  }, [collapsed]);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openAddMaterial = useCallback(
    (notebookId?: string) => setAddMaterial({ notebookId: notebookId ?? null }),
    [],
  );
  const openCreateNotebook = useCallback(() => {
    if (demo) {
      showToast({
        title: 'Modo demonstração ativo',
        description: 'Desative o modo demonstração para criar seus cadernos.',
        variant: 'info',
      });
      return;
    }
    setNotebookForm({ notebook: null });
  }, [demo, showToast]);
  const openEditNotebook = useCallback(
    (notebook: NotebookSummary) => setNotebookForm({ notebook }),
    [],
  );

  const notebookId = /^\/cadernos\/([^/]+)/.exec(location.pathname)?.[1];
  const notebookTitle = notebookId
    ? (notebooks.find((notebook) => notebook.id === notebookId)?.title ?? null)
    : null;
  // Always the current cover: the dialog opens on what is saved now.
  const coverNotebook = coverTarget
    ? (notebooks.find((notebook) => notebook.id === coverTarget.notebookId) ?? null)
    : null;
  const crumbs = crumbsFor(location.pathname, search, { notebook: notebookTitle, page: pageTitle });
  const currentTitle = crumbs.at(-1)?.label ?? 'DOCSENSE AI';
  // The study environment manages its own columns and scrolling.
  const fullBleed = /^\/cadernos\/[^/]+$/.test(location.pathname);

  useEffect(() => {
    document.title = `${currentTitle} · DOCSENSE AI`;
  }, [currentTitle]);

  // A new page starts without the previous page's title.
  const [titlePath, setTitlePath] = useState(location.pathname);
  if (titlePath !== location.pathname) {
    setTitlePath(location.pathname);
    setPageTitle(null);
  }

  useEffect(() => {
    mainRef.current?.scrollTo?.({ top: 0 });
  }, [location.pathname]);

  const outletContext: LayoutOutletContext = {
    openAddMaterial,
    openCreateNotebook,
    openEditNotebook,
    openDeleteNotebook: setNotebookToDelete,
    openCover,
    openGenerate,
    setPageTitle,
  };

  return (
    <div className="flex h-dvh overflow-hidden bg-app md:gap-2.5 md:p-2.5">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <aside
        className={cn(
          'hidden shrink-0 overflow-hidden rounded-2xl border border-line bg-sidebar transition-[width] duration-200 md:block',
          collapsed ? 'w-16' : 'w-[248px]',
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          onToggleCollapse={toggleCollapse}
          onCreateNotebook={openCreateNotebook}
        />
      </aside>
      <MobileDrawer open={menuOpen} onClose={closeMenu} onCreateNotebook={openCreateNotebook} />

      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden bg-surface md:rounded-2xl md:border md:border-[#222]">
        <MobileHeader
          title={currentTitle}
          onOpenMenu={() => setMenuOpen(true)}
          onAddMaterial={() => openAddMaterial(notebookId)}
        />
        <Topbar crumbs={crumbs} onAddMaterial={() => openAddMaterial(notebookId)} />
        <DemoBanner />
        <main
          ref={mainRef}
          id="main-content"
          className={cn(
            'relative min-h-0 flex-1',
            fullBleed ? 'overflow-hidden' : 'overflow-y-auto',
          )}
        >
          <div
            key={location.pathname}
            className={cn(
              'animate-slide-up',
              fullBleed
                ? 'h-full'
                : 'mx-auto max-w-[1240px] px-3.5 pt-[18px] pb-7 md:px-8 md:pt-7 md:pb-12',
            )}
          >
            <Outlet context={outletContext} />
          </div>
        </main>
        <BottomNav onOpenMenu={() => setMenuOpen(true)} />
      </div>

      <AddMaterialDialog
        key={addMaterial ? `add-${addMaterial.notebookId ?? ''}` : 'add-closed'}
        open={addMaterial !== null}
        initialNotebookId={addMaterial?.notebookId ?? null}
        onClose={() => setAddMaterial(null)}
        onCreateNotebook={openCreateNotebook}
      />
      <NotebookFormDialog
        key={notebookForm ? `form-${notebookForm.notebook?.id ?? 'new'}` : 'form-closed'}
        open={notebookForm !== null}
        notebook={notebookForm?.notebook ?? null}
        onClose={() => setNotebookForm(null)}
      />
      <DeleteNotebookDialog
        key={`delete-${notebookToDelete?.id ?? 'none'}`}
        notebook={notebookToDelete}
        onClose={() => setNotebookToDelete(null)}
      />
      {coverNotebook && coverTarget && (
        <CoverDialog
          key={`cover-${coverTarget.notebookId}-${coverTarget.opening}`}
          open
          title={coverNotebook.title}
          cover={coverNotebook.cover}
          initialStep={coverTarget.step}
          onSubmit={(change) =>
            void saveCoverChange(coverNotebook.id, change, { title: coverNotebook.title })
          }
          onClose={() => setCoverTarget(null)}
        />
      )}
      <GenerateDialog key={generateKey} request={generate} onClose={() => setGenerate(null)} />
      <Toaster />
    </div>
  );
}

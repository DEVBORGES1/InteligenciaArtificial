import { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { NotebooksProvider } from '@/contexts/notebooks-provider';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { useToast } from '@/hooks/use-toast';
import type { NotebookSummary } from '@/types/domain';
import { DeleteNotebookDialog } from '../notebooks/delete-notebook-dialog';
import { NotebookFormDialog } from '../notebooks/notebook-form-dialog';
import { AddMaterialDialog } from '../sources/add-material-dialog';
import { Toaster } from '../ui/toaster';
import { DemoBanner } from './demo-banner';
import { MobileNav } from './mobile-nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export interface LayoutOutletContext {
  openAddMaterial: () => void;
  openCreateNotebook: () => void;
  openEditNotebook: (notebook: NotebookSummary) => void;
  openDeleteNotebook: (notebook: NotebookSummary) => void;
}

/** Protected app shell. Notebooks are loaded once here for every page. */
export function AppLayout() {
  return (
    <NotebooksProvider>
      <AppShell />
    </NotebooksProvider>
  );
}

function AppShell() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const [notebookForm, setNotebookForm] = useState<{ notebook: NotebookSummary | null } | null>(
    null,
  );
  const [notebookToDelete, setNotebookToDelete] = useState<NotebookSummary | null>(null);
  const location = useLocation();
  const { enabled: demo } = useDemoMode();
  const { showToast } = useToast();

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openAddMaterial = useCallback(() => setAddMaterialOpen(true), []);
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
  const outletContext: LayoutOutletContext = {
    openAddMaterial,
    openCreateNotebook,
    openEditNotebook,
    openDeleteNotebook: setNotebookToDelete,
  };

  return (
    <div className="min-h-dvh">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2"
      >
        Pular para o conteúdo
      </a>
      <Sidebar />
      <MobileNav open={menuOpen} onClose={closeMenu} />

      <div className="lg:pl-64">
        <DemoBanner />
        <Topbar onOpenMenu={() => setMenuOpen(true)} onAddMaterial={openAddMaterial} />
        <main
          id="main-content"
          key={location.pathname}
          className="mx-auto max-w-7xl animate-slide-up px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
        >
          <Outlet context={outletContext} />
        </main>
      </div>

      <AddMaterialDialog
        open={addMaterialOpen}
        onClose={() => setAddMaterialOpen(false)}
        onCreateNotebook={openCreateNotebook}
      />
      <NotebookFormDialog
        key={notebookForm ? (notebookForm.notebook?.id ?? 'new') : 'closed'}
        open={notebookForm !== null}
        notebook={notebookForm?.notebook ?? null}
        onClose={() => setNotebookForm(null)}
      />
      <DeleteNotebookDialog
        key={notebookToDelete?.id ?? 'none'}
        notebook={notebookToDelete}
        onClose={() => setNotebookToDelete(null)}
      />
      <Toaster />
    </div>
  );
}

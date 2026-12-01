import { useCallback, useState } from 'react';
import { Outlet, useLocation } from 'react-router';
import { AddMaterialDialog } from '../sources/add-material-dialog';
import { Toaster } from '../ui/toaster';
import { DemoBanner } from './demo-banner';
import { MobileNav } from './mobile-nav';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

export interface LayoutOutletContext {
  openAddMaterial: () => void;
}

export function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [addMaterialOpen, setAddMaterialOpen] = useState(false);
  const location = useLocation();

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  const openAddMaterial = useCallback(() => setAddMaterialOpen(true), []);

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
          <Outlet context={{ openAddMaterial } satisfies LayoutOutletContext} />
        </main>
      </div>

      <AddMaterialDialog open={addMaterialOpen} onClose={() => setAddMaterialOpen(false)} />
      <Toaster />
    </div>
  );
}

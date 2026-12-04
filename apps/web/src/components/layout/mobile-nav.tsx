import { Bot, Home, Layers, Menu, NotebookText } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';
import { useNotebooks } from '@/hooks/use-notebooks';
import { cn } from '@/lib/cn';
import { lastNotebookId, libraryPath, notebookPath, ROUTES } from './nav-items';
import { SidebarContent } from './sidebar';

/** Off-canvas navigation drawer for small screens. */
export function MobileDrawer({
  open,
  onClose,
  onCreateNotebook,
}: {
  open: boolean;
  onClose: () => void;
  onCreateNotebook: () => void;
}) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 md:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={onClose} aria-hidden />
      <aside className="absolute inset-y-0 left-0 w-[280px] max-w-[85vw] animate-[slide-in_.28s_cubic-bezier(.2,.8,.2,1)_both] rounded-r-2xl border border-line bg-sidebar">
        <SidebarContent
          onNavigate={onClose}
          onClose={onClose}
          onCreateNotebook={onCreateNotebook}
        />
      </aside>
    </div>
  );
}

/** Bottom navigation bar for small screens (Início, Cadernos, Tutor, Flashcards, Menu). */
export function BottomNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { notebooks } = useNotebooks();

  function openTutor() {
    const remembered = lastNotebookId();
    const target = notebooks.find((notebook) => notebook.id === remembered) ?? notebooks[0];
    navigate(target ? notebookPath(target.id) : libraryPath('cadernos'));
  }

  const items = [
    { label: 'Início', icon: Home, to: ROUTES.dashboard, active: pathname === '/' },
    {
      label: 'Cadernos',
      icon: NotebookText,
      to: ROUTES.library,
      active: pathname === ROUTES.library,
    },
    { label: 'Tutor', icon: Bot, onClick: openTutor, active: pathname.startsWith('/cadernos/') },
    {
      label: 'Flashcards',
      icon: Layers,
      to: ROUTES.flashcards,
      active: pathname === ROUTES.flashcards,
    },
    { label: 'Menu', icon: Menu, onClick: onOpenMenu, active: false },
  ];

  return (
    <nav
      aria-label="Navegação rápida"
      className="grid h-16 shrink-0 grid-cols-5 border-t border-divider bg-[#141414] pb-1 md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const className = cn(
          'flex flex-col items-center justify-center gap-1 text-[10.5px]',
          item.active ? 'text-fg' : 'text-subtle',
        );
        const content = (
          <>
            <Icon
              className={cn('size-5', item.active ? 'text-primary' : 'text-subtle')}
              aria-hidden
            />
            {item.label}
          </>
        );
        return item.to ? (
          <Link
            key={item.label}
            to={item.to}
            className={className}
            aria-current={item.active ? 'page' : undefined}
          >
            {content}
          </Link>
        ) : (
          <button
            key={item.label}
            type="button"
            onClick={item.onClick}
            className={className}
            aria-current={item.active ? 'page' : undefined}
          >
            {content}
          </button>
        );
      })}
    </nav>
  );
}

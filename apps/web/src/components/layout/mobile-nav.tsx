import { useEffect } from 'react';
import { SidebarContent } from './sidebar';

/** Off-canvas navigation drawer for small screens. */
export function MobileNav({ open, onClose }: { open: boolean; onClose: () => void }) {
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
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
      <div className="absolute inset-0 animate-fade-in bg-black/60" onClick={onClose} aria-hidden />
      <aside className="absolute inset-y-0 left-0 w-72 max-w-[85vw] animate-slide-up border-r border-border bg-sidebar">
        <SidebarContent onNavigate={onClose} onClose={onClose} />
      </aside>
    </div>
  );
}

import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { Outlet } from 'react-router';
import { Sidebar } from './Sidebar';

function Brand() {
  return (
    <div className="px-3">
      <p className="text-lg font-bold tracking-tight">DOCSENSE AI</p>
      <p className="text-xs text-muted">Transforme seus materiais em conhecimento.</p>
    </div>
  );
}

export function AppShell() {
  const [open, setOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[16rem_1fr]">
      <aside className="hidden border-r border-border bg-sidebar py-6 lg:flex lg:flex-col lg:gap-8">
        <Brand />
        <div className="px-3">
          <Sidebar />
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <header className="flex items-center gap-3 border-b border-border bg-sidebar px-4 py-3 lg:hidden">
          <button
            type="button"
            aria-label={open ? 'Fechar menu' : 'Abrir menu'}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg p-2 text-muted hover:bg-card hover:text-fg"
          >
            {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
          </button>
          <span className="font-bold">DOCSENSE AI</span>
        </header>

        {open && (
          <div className="border-b border-border bg-sidebar p-3 lg:hidden">
            <Sidebar onNavigate={() => setOpen(false)} />
          </div>
        )}

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

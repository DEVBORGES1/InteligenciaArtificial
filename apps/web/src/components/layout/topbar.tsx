import { ChevronRight, Menu, Plus, Search } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useDemoMode } from '@/hooks/use-demo-mode';
import { cn } from '@/lib/cn';
import { DemoBadge } from '../ui/badge';
import { Button } from '../ui/button';
import { SearchInput } from '../ui/search-input';
import { libraryPath, ROUTES, type Crumb } from './nav-items';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Desktop header: breadcrumbs, notebook search (⌘K / Ctrl+K) and "Adicionar material". */
export function Topbar({ crumbs, onAddMaterial }: { crumbs: Crumb[]; onAddMaterial: () => void }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { enabled: demo } = useDemoMode();
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Keep the box in sync when the library filter changes elsewhere.
  const currentQuery = params.get('q') ?? '';
  const [syncedQuery, setSyncedQuery] = useState(currentQuery);
  if (syncedQuery !== currentQuery) {
    setSyncedQuery(currentQuery);
    setQuery(currentQuery);
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, []);

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    navigate(libraryPath('cadernos', query.trim() || undefined));
  }

  return (
    <header className="hidden h-[58px] shrink-0 items-center gap-3.5 border-b border-divider pr-4 pl-6 md:flex">
      <Breadcrumbs crumbs={crumbs} />
      {demo && <DemoBadge />}

      <form role="search" onSubmit={handleSearch} className="ml-auto w-[min(320px,30vw)]">
        <label htmlFor="global-search" className="sr-only">
          Pesquisar cadernos
        </label>
        <SearchInput
          ref={inputRef}
          id="global-search"
          placeholder="Pesquisar cadernos…"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Escape') event.currentTarget.blur();
          }}
          className="bg-[#181818] pr-1.5"
          trailing={
            <kbd className="hidden rounded-md border border-border-strong px-1.5 py-0.5 font-mono text-[10.5px] text-subtle lg:inline">
              {isMac ? '⌘K' : 'Ctrl K'}
            </kbd>
          }
        />
      </form>

      <Button onClick={onAddMaterial} aria-label="Adicionar material">
        <Plus />
        <span className="hidden lg:inline">Adicionar material</span>
      </Button>
    </header>
  );
}

function Breadcrumbs({ crumbs }: { crumbs: Crumb[] }) {
  return (
    <nav aria-label="Trilha de navegação" className="min-w-0 flex-1">
      <ol className="flex min-w-0 items-center gap-2 text-[13px]">
        {crumbs.map((crumb, index) => {
          const last = index === crumbs.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className="flex min-w-0 items-center gap-2">
              {index > 0 && (
                <ChevronRight className="size-3.5 shrink-0 text-[#4a4a4a]" aria-hidden />
              )}
              {crumb.to && !last ? (
                <Link to={crumb.to} className="truncate text-subtle hover:text-fg">
                  {crumb.label}
                </Link>
              ) : (
                <span
                  aria-current={last ? 'page' : undefined}
                  className={cn('truncate', last ? 'font-medium text-fg' : 'text-subtle')}
                >
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** Mobile header: menu, page title, search and "+". */
export function MobileHeader({
  title,
  onOpenMenu,
  onAddMaterial,
}: {
  title: string;
  onOpenMenu: () => void;
  onAddMaterial: () => void;
}) {
  return (
    <header className="flex h-14 shrink-0 items-center gap-1.5 border-b border-divider bg-[#141414] px-2.5 md:hidden">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Abrir menu"
        className="inline-flex size-11 items-center justify-center rounded-[10px] text-soft"
      >
        <Menu className="size-5" />
      </button>
      <span className="min-w-0 flex-1 truncate text-[15px] font-semibold tracking-[-0.01em]">
        {title}
      </span>
      <Link
        to={ROUTES.library}
        aria-label="Pesquisar cadernos"
        className="inline-flex size-11 items-center justify-center rounded-[10px] text-soft"
      >
        <Search className="size-[19px]" />
      </Link>
      <button
        type="button"
        onClick={onAddMaterial}
        aria-label="Adicionar material"
        className="inline-flex size-10 items-center justify-center rounded-[10px] bg-primary text-white"
      >
        <Plus className="size-[19px]" />
      </button>
    </header>
  );
}

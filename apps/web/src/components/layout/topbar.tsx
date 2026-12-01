import { Menu, Plus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { Button } from '../ui/button';
import { SearchInput } from '../ui/search-input';
import { BrandMark } from './brand';
import { ROUTES } from './nav-items';

export function Topbar({
  onOpenMenu,
  onAddMaterial,
}: {
  onOpenMenu: () => void;
  onAddMaterial: () => void;
}) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  function handleSearch(event: FormEvent) {
    event.preventDefault();
    const term = query.trim();
    navigate(term ? `${ROUTES.materials}?q=${encodeURIComponent(term)}` : ROUTES.materials);
  }

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6 lg:px-8">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          onClick={onOpenMenu}
          aria-label="Abrir menu"
        >
          <Menu />
        </Button>
        <BrandMark className="size-7 lg:hidden" />

        <form role="search" onSubmit={handleSearch} className="min-w-0 flex-1 md:max-w-md">
          <label htmlFor="global-search" className="sr-only">
            Pesquisar cadernos
          </label>
          <SearchInput
            id="global-search"
            placeholder="Pesquisar cadernos…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </form>

        <Button onClick={onAddMaterial} className="ml-auto" aria-label="Adicionar material">
          <Plus />
          <span className="hidden sm:inline">Adicionar material</span>
        </Button>
      </div>
    </header>
  );
}

import { Search, SearchX } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { cn } from '@/lib/cn';
import { formatPercent } from '@/lib/format';
import { ApiError } from '@/services/api';
import { searchApi, type SearchResult } from '@/services/search';
import type { SourceDto } from '@/services/sources';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/empty-state';
import { FormError } from '../ui/text-field';

function location(result: SearchResult): string | null {
  if (result.pageNumber !== null) return `pág. ${result.pageNumber}`;
  if (result.slideNumber !== null) return `slide ${result.slideNumber}`;
  return null;
}

/** Semantic search over the notebook's sources, optionally limited to some of them. */
export function NotebookSearch({
  notebookId,
  sources,
}: {
  notebookId: string;
  sources: SourceDto[];
}) {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<string[]>([]);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [searchedFor, setSearchedFor] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [searching, setSearching] = useState(false);

  const searchable = sources.filter(
    (source) => source.status === 'ready' && source.embeddedCount > 0,
  );
  // Drop selections whose source disappeared or stopped being searchable.
  const activeSelection = selected.filter((id) => searchable.some((source) => source.id === id));

  function toggle(id: string) {
    setSelected((current) =>
      current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
    );
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    if (value.length < 2) {
      setError('Digite ao menos 2 caracteres.');
      return;
    }
    setSearching(true);
    setError(null);
    try {
      const data = await searchApi.search(notebookId, value, activeSelection);
      setResults(data.results);
      setSearchedFor(data.query);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível buscar agora.');
    } finally {
      setSearching(false);
    }
  }

  if (searchable.length === 0) {
    return (
      <EmptyState
        compact
        icon={Search}
        title="Nada para buscar ainda"
        description="Adicione fontes e aguarde o processamento para buscar por assunto nos seus materiais."
      />
    );
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} noValidate className="space-y-3" role="search">
        <label htmlFor={inputId} className="sr-only">
          O que você quer encontrar?
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <input
              id={inputId}
              type="search"
              placeholder="Ex.: quais são as fases da mitose?"
              maxLength={1000}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-10 w-full rounded-xl border border-border bg-card pr-3 pl-9 text-sm text-fg placeholder:text-subtle transition-colors hover:border-border-strong focus:border-primary-light focus:outline-none"
            />
          </div>
          <Button type="submit" disabled={searching}>
            {searching ? 'Buscando…' : 'Buscar'}
          </Button>
        </div>

        {searchable.length > 1 && (
          <fieldset>
            <legend className="mb-1.5 text-xs text-subtle">
              {activeSelection.length === 0
                ? 'Buscando em todas as fontes. Toque para limitar:'
                : 'Buscando apenas nas fontes marcadas:'}
            </legend>
            <div className="flex flex-wrap gap-1.5">
              {searchable.map((source) => {
                const on = activeSelection.includes(source.id);
                return (
                  <button
                    key={source.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggle(source.id)}
                    className={cn(
                      'max-w-full truncate rounded-full border px-2.5 py-1 text-xs transition-colors',
                      on
                        ? 'border-primary-light bg-primary-subtle text-fg'
                        : 'border-border bg-card text-muted hover:border-border-strong hover:text-fg',
                    )}
                  >
                    {source.title}
                  </button>
                );
              })}
            </div>
          </fieldset>
        )}
        <FormError message={error} />
      </form>

      {results !== null &&
        (results.length === 0 ? (
          <EmptyState
            compact
            icon={SearchX}
            title="Nenhum trecho relevante encontrado"
            description={`Nada nas fontes responde bem a “${searchedFor}”. Tente outras palavras.`}
          />
        ) : (
          <ol className="space-y-3" aria-label="Resultados da busca">
            {results.map((result) => (
              <li key={result.chunkId} className="rounded-xl border border-border bg-surface p-4">
                <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
                  <span className="max-w-full truncate font-medium text-fg">
                    {result.sourceTitle}
                  </span>
                  {location(result) && <Badge>{location(result)}</Badge>}
                  <span className="text-subtle">
                    {formatPercent(result.similarity)} de similaridade
                  </span>
                </div>
                <p className="line-clamp-5 text-sm whitespace-pre-line text-muted">
                  {result.content}
                </p>
              </li>
            ))}
          </ol>
        ))}
    </div>
  );
}

import { History, SearchX } from 'lucide-react';
import { useState } from 'react';
import { ActivityTimeline } from '@/components/activity/activity-timeline';
import { DemoBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Chip, ChipGroup } from '@/components/ui/chips';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { SearchInput } from '@/components/ui/search-input';
import { Skeleton } from '@/components/ui/skeleton';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { groupOf, HISTORY_GROUPS } from '@/lib/activity';
import { matches } from '@/lib/workspace';
import type { ActivityItem, ActivityKind } from '@/types/domain';

const FILTERS: { label: string; kind: ActivityKind | null }[] = [
  { label: 'Todas', kind: null },
  { label: 'Simulados', kind: 'quiz_completed' },
  { label: 'Tutor', kind: 'chat' },
  { label: 'Materiais', kind: 'summary_generated' },
  { label: 'Flashcards', kind: 'flashcards_generated' },
  { label: 'Fontes', kind: 'source_added' },
  { label: 'Cadernos', kind: 'notebook_created' },
];

/** Everything that happened in the notebooks, grouped by period, with filters and search. */
export function HistoryPage() {
  const workspace = useWorkspaceData();
  const [kind, setKind] = useState<ActivityKind | null>(null);
  const [query, setQuery] = useState('');

  const all = workspace.activities;
  const visible = all.filter(
    (item) =>
      (kind === null || item.kind === kind) &&
      (matches(item.title, query) || matches(item.notebookTitle, query)),
  );
  const groups = HISTORY_GROUPS.map((label) => ({
    label,
    items: visible.filter((item) => groupOf(item.occurredAt) === label),
  })).filter((group) => group.items.length > 0);
  const loading = !workspace.isDemo && !workspace.aggregatesLoaded && workspace.status !== 'error';

  return (
    <div className="mx-auto flex max-w-[900px] flex-col gap-[18px]">
      <PageHeader
        title={
          <>
            Histórico
            {workspace.isDemo && <DemoBadge />}
          </>
        }
        description="Tudo o que aconteceu nos seus cadernos, em ordem."
        actions={
          all.length > 0 && (
            <SearchInput
              aria-label="Buscar atividade"
              placeholder="Buscar atividade"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="w-full sm:w-[280px]"
            />
          )
        }
      />

      {loading && all.length === 0 ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Carregando histórico">
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
          <Skeleton className="h-14" />
        </div>
      ) : all.length === 0 ? (
        <EmptyState
          icon={History}
          title="Nenhuma atividade registrada"
          description="Cadernos, fontes, conversas com o tutor, resumos, flashcards e simulados aparecerão aqui."
        />
      ) : (
        <>
          <ChipGroup label="Tipo de atividade">
            {FILTERS.map((filter) => (
              <Chip
                key={filter.label}
                active={kind === filter.kind}
                count={
                  filter.kind === null
                    ? all.length
                    : all.filter((item) => item.kind === filter.kind).length
                }
                onClick={() => setKind(filter.kind)}
              >
                {filter.label}
              </Chip>
            ))}
          </ChipGroup>

          {groups.length === 0 ? (
            <EmptyState
              compact
              icon={SearchX}
              title="Nenhuma atividade encontrada"
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setKind(null);
                    setQuery('');
                  }}
                >
                  Limpar filtros
                </Button>
              }
            />
          ) : (
            groups.map((group) => (
              <HistoryGroup key={group.label} label={group.label} items={group.items} />
            ))
          )}
        </>
      )}
    </div>
  );
}

function HistoryGroup({ label, items }: { label: string; items: ActivityItem[] }) {
  const id = `history-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <section aria-labelledby={id} className="flex flex-col gap-1">
      <h2 id={id} className="eyebrow mt-1.5 mb-2 text-[#777]">
        {label}
      </h2>
      <ActivityTimeline items={items} showResult />
    </section>
  );
}

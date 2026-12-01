import { ArrowRight, History, Library, Plus } from 'lucide-react';
import { ActivityList } from '@/components/dashboard/activity-list';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { StudyStatsRow } from '@/components/dashboard/study-stats';
import { ROUTES } from '@/components/layout/nav-items';
import { NotebookCard } from '@/components/notebooks/notebook-card';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useLayout } from '@/hooks/use-layout';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { greeting } from '@/lib/labels';

const RECENT_NOTEBOOKS = 4;
const RECENT_ACTIVITIES = 5;

export function DashboardPage() {
  const { openAddMaterial } = useLayout();
  const workspace = useWorkspaceData();
  const demo = workspace.isDemo && <DemoBadge />;
  const recentNotebooks = workspace.notebooks
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, RECENT_NOTEBOOKS);

  return (
    <div className="space-y-8">
      <header>
        <div>
          <p className="text-sm font-medium text-primary-light">{greeting()}!</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">
            Boas-vindas ao DOCSENSE AI
          </h1>
          <p className="mt-1 text-muted">Transforme seus materiais em conhecimento.</p>
        </div>
      </header>

      <section aria-labelledby="stats-title" className="space-y-3">
        <h2 id="stats-title" className="flex items-center gap-2 text-sm font-semibold text-muted">
          Indicadores de estudo {demo}
        </h2>
        <StudyStatsRow stats={workspace.stats} />
      </section>

      <div className="grid gap-6 xl:grid-cols-3">
        <SectionCard
          className="xl:col-span-2"
          titleId="recent-notebooks-title"
          title={<>Cadernos recentes {demo}</>}
          actions={
            recentNotebooks.length > 0 && (
              <ButtonLink to={ROUTES.materials} variant="ghost" size="sm">
                Ver todos <ArrowRight />
              </ButtonLink>
            )
          }
        >
          {recentNotebooks.length === 0 ? (
            <EmptyState
              icon={Library}
              title="Nenhum caderno ainda"
              description="Crie um caderno e adicione PDFs, slides, documentos ou links para começar a estudar com a IA."
              action={
                <Button onClick={openAddMaterial} variant="secondary">
                  <Plus /> Adicionar material
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {recentNotebooks.map((notebook) => (
                <NotebookCard key={notebook.id} notebook={notebook} />
              ))}
            </div>
          )}
        </SectionCard>

        <SectionCard
          titleId="recent-activity-title"
          title={<>Atividades recentes {demo}</>}
          actions={
            workspace.activities.length > 0 && (
              <ButtonLink to={ROUTES.history} variant="ghost" size="sm">
                Histórico <ArrowRight />
              </ButtonLink>
            )
          }
        >
          {workspace.activities.length === 0 ? (
            <EmptyState
              compact
              icon={History}
              title="Sem atividades"
              description="Suas ações de estudo aparecerão aqui."
            />
          ) : (
            <ActivityList items={workspace.activities.slice(0, RECENT_ACTIVITIES)} />
          )}
        </SectionCard>
      </div>

      <section aria-labelledby="shortcuts-title" className="space-y-3">
        <h2 id="shortcuts-title" className="text-sm font-semibold text-muted">
          Ferramentas de estudo
        </h2>
        <QuickActions />
      </section>
    </div>
  );
}

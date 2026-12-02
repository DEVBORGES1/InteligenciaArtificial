import { ArrowRight, FolderPlus, History, Library } from 'lucide-react';
import { ActivityList } from '@/components/dashboard/activity-list';
import { QuickActions } from '@/components/dashboard/quick-actions';
import { StudyStatsRow } from '@/components/dashboard/study-stats';
import { ROUTES } from '@/components/layout/nav-items';
import { NotebookCard } from '@/components/notebooks/notebook-card';
import {
  NotebookGridSkeleton,
  NotebooksLoadError,
} from '@/components/notebooks/notebooks-load-state';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { useAuth } from '@/hooks/use-auth';
import { useLayout } from '@/hooks/use-layout';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { greeting } from '@/lib/labels';

const RECENT_NOTEBOOKS = 4;
const RECENT_ACTIVITIES = 5;

export function DashboardPage() {
  const { user } = useAuth();
  const { openCreateNotebook, openEditNotebook, openDeleteNotebook } = useLayout();
  const workspace = useWorkspaceData();
  const notebookActions = workspace.isDemo
    ? {}
    : { onEdit: openEditNotebook, onDelete: openDeleteNotebook };
  const demo = workspace.isDemo && <DemoBadge />;
  const recentNotebooks = workspace.notebooks
    .toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .slice(0, RECENT_NOTEBOOKS);

  return (
    <div className="space-y-8">
      <header>
        <div>
          <p className="text-sm font-medium text-primary-light">
            {greeting()}
            {user ? `, ${user.displayName}` : ''}!
          </p>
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

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <SectionCard
          className="min-w-0 xl:col-span-2"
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
          {workspace.status === 'loading' ? (
            <NotebookGridSkeleton count={2} />
          ) : workspace.status === 'error' ? (
            <NotebooksLoadError
              message={workspace.errorMessage ?? 'Tente novamente em instantes.'}
              onRetry={workspace.reload}
            />
          ) : recentNotebooks.length === 0 ? (
            <EmptyState
              icon={Library}
              title="Nenhum caderno ainda"
              description="Crie um caderno para reunir PDFs, slides, documentos ou links sobre um assunto e estudar com a IA."
              action={
                <Button onClick={openCreateNotebook} variant="secondary">
                  <FolderPlus /> Criar caderno
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {recentNotebooks.map((notebook) => (
                <NotebookCard key={notebook.id} notebook={notebook} {...notebookActions} />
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

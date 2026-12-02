import { ChartColumn, ClipboardCheck, ListChecks, Target, TrendingUp } from 'lucide-react';
import { ROUTES } from '@/components/layout/nav-items';
import { DemoBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Meter } from '@/components/ui/meter';
import { PageHeader } from '@/components/ui/page-header';
import { StatCard } from '@/components/ui/stat-card';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { formatNumber, formatPercent } from '@/lib/format';
import { topicsNeedingReview } from '@/lib/workspace';

export function PerformancePage() {
  const workspace = useWorkspaceData();
  const { stats } = workspace;
  const topics = topicsNeedingReview(workspace.topics);
  const demo = workspace.isDemo && <DemoBadge />;

  return (
    <div className="space-y-6">
      <PageHeader
        title={<span className="flex items-center gap-3">Desempenho {demo}</span>}
        description="Indicadores calculados a partir das suas tentativas nos simulados."
      />

      {stats.questionsAnswered === 0 ? (
        <EmptyState
          icon={ChartColumn}
          title="Ainda não há dados de desempenho"
          description="Responda a um simulado para ver sua taxa de acerto, evolução e os assuntos que precisam de revisão."
          action={
            <ButtonLink to={ROUTES.quizzes} variant="secondary">
              Ver simulados
            </ButtonLink>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <StatCard
              icon={ClipboardCheck}
              label="Simulados realizados"
              value={formatNumber(stats.quizzesTaken)}
            />
            <StatCard
              icon={ListChecks}
              label="Questões respondidas"
              value={formatNumber(stats.questionsAnswered)}
            />
            <StatCard icon={Target} label="Taxa de acerto" value={formatPercent(stats.accuracy)} />
          </div>

          <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
            <SectionCard
              titleId="review-topics-title"
              title={<>Assuntos para revisar {demo}</>}
              description="Ordenados pela menor taxa de acerto."
            >
              <ul className="space-y-4">
                {topics.map((topic) => {
                  const accuracy = topic.correct / topic.answered;
                  return (
                    <li key={`${topic.notebookTitle}-${topic.topic}`}>
                      <div className="mb-1.5 flex items-baseline justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium">{topic.topic}</p>
                          <p className="truncate text-xs text-subtle">{topic.notebookTitle}</p>
                        </div>
                        <p className="shrink-0 text-sm tabular-nums">
                          <span className="font-semibold">{formatPercent(accuracy)}</span>{' '}
                          <span className="text-subtle">
                            ({topic.correct}/{topic.answered})
                          </span>
                        </p>
                      </div>
                      <Meter value={accuracy} label={`Taxa de acerto em ${topic.topic}`} />
                    </li>
                  );
                })}
              </ul>
            </SectionCard>

            <SectionCard titleId="evolution-title" title="Evolução">
              <EmptyState
                compact
                icon={TrendingUp}
                title="Gráfico de evolução"
                description="A evolução ao longo do tempo será exibida a partir do histórico de tentativas registrado no banco de dados."
              />
            </SectionCard>
          </div>
        </>
      )}
    </div>
  );
}

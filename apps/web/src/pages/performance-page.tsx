import {
  Bot,
  ChartColumn,
  ClipboardCheck,
  Layers,
  ListChecks,
  Target,
  TrendingUp,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { EvolutionChart, MAX_CHART_POINTS } from '@/components/analytics/evolution-chart';
import { flashcardsPath, notebookPath, ROUTES } from '@/components/layout/nav-items';
import { DemoBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookDot, NotebookTile } from '@/components/ui/notebook-tile';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard, StatGrid } from '@/components/ui/stat-card';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { formatNumber, formatPercent, formatRelativeTime, plural } from '@/lib/format';
import { ratio, topicsNeedingReview, WEAK_THRESHOLD, weakTopics } from '@/lib/workspace';

const MAX_TOPICS = 6;

function Panel({
  title,
  aside,
  children,
  className,
}: {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn('min-w-0 rounded-2xl border border-[#262626] bg-inset p-[18px]', className)}
    >
      <div className="mb-3.5 flex flex-wrap items-baseline justify-between gap-2.5">
        <h2 className="text-[14.5px] font-semibold">{title}</h2>
        {aside && <span className="text-xs text-subtle">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Bar({ value, label }: { value: number | null; label: string }) {
  const pct = value === null ? 0 : Math.round(value * 100);
  return (
    <span
      role="meter"
      aria-label={label}
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
      className="block h-[5px] overflow-hidden rounded bg-[#262626]"
    >
      <span
        className={cn(
          'block h-full rounded',
          value !== null && value < WEAK_THRESHOLD ? 'bg-primary' : 'bg-dim',
        )}
        style={{ width: `${pct}%` }}
      />
    </span>
  );
}

/** Indicators computed from the student's real quiz attempts. */
export function PerformancePage() {
  const workspace = useWorkspaceData();
  const { stats, evolution, isDemo } = workspace;
  const topics = topicsNeedingReview(workspace.topics, MAX_TOPICS);
  const weak = weakTopics(workspace.topics);

  const header = (
    <PageHeader
      title={
        <>
          Meu desempenho
          {isDemo && <DemoBadge />}
        </>
      }
      description="Indicadores calculados a partir das suas tentativas reais nos simulados."
    />
  );

  if (!isDemo && !workspace.aggregatesLoaded && workspace.status !== 'error') {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <div role="status" aria-label="Carregando desempenho" className="flex flex-col gap-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-72" />
        </div>
      </div>
    );
  }

  if (stats.questionsAnswered === 0) {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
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
      </div>
    );
  }

  const correct = workspace.notebookPerformance.reduce((sum, item) => sum + item.correct, 0);
  const answered = workspace.notebookPerformance.reduce((sum, item) => sum + item.answered, 0);
  const notebooksWithQuizzes = workspace.notebookPerformance.filter((item) => item.answered > 0);
  const first = evolution[0];
  const last = evolution.at(-1);
  const delta =
    first && last && evolution.length > 1
      ? Math.round(last.percentage) - Math.round(first.percentage)
      : null;

  const performanceById = new Map(
    workspace.notebookPerformance.map((item) => [item.notebookId, item]),
  );
  const notebookRows = [
    ...workspace.notebookPerformance.map((item) => ({
      id: item.notebookId,
      title: item.notebookTitle,
    })),
    ...workspace.notebooks
      .filter((notebook) => !performanceById.has(notebook.id))
      .map((notebook) => ({ id: notebook.id, title: notebook.title })),
  ]
    .map((row) => ({ ...row, perf: performanceById.get(row.id) ?? null }))
    .toSorted(
      (a, b) =>
        (b.perf?.answered ? 1 : 0) - (a.perf?.answered ? 1 : 0) ||
        (a.perf ? ratio(a.perf) : 0) - (b.perf ? ratio(b.perf) : 0),
    );

  return (
    <div className="flex flex-col gap-[18px]">
      {header}
      <StatGrid className="grid-cols-[repeat(auto-fit,minmax(190px,1fr))] rounded-[14px]">
        <StatCard
          icon={ClipboardCheck}
          label="Simulados realizados"
          value={formatNumber(stats.quizzesTaken)}
          hint={last ? `último ${formatRelativeTime(last.submittedAt)}` : undefined}
          className="p-4"
        />
        <StatCard
          icon={ListChecks}
          label="Questões respondidas"
          value={formatNumber(stats.questionsAnswered)}
          hint={`em ${plural(notebooksWithQuizzes.length, 'caderno', 'cadernos')}`}
          className="p-4"
        />
        <StatCard
          icon={Target}
          label="Taxa de acerto"
          value={formatPercent(stats.accuracy)}
          hint={answered ? `${correct} de ${answered} corretas` : undefined}
          className="p-4"
        />
        <StatCard
          icon={TrendingUp}
          label="Evolução"
          value={delta === null ? '—' : `${delta >= 0 ? '+' : ''}${delta} pts`}
          hint={delta === null ? 'envie dois simulados para comparar' : 'da 1ª à última tentativa'}
          className="p-4"
        />
      </StatGrid>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <Panel
          title="Evolução"
          aside={
            evolution.length > MAX_CHART_POINTS
              ? `Últimos ${MAX_CHART_POINTS} simulados enviados`
              : 'Nota de cada simulado enviado, em ordem cronológica'
          }
        >
          {evolution.length < 2 ? (
            <EmptyState
              compact
              icon={TrendingUp}
              title="Evolução indisponível"
              description="Envie ao menos dois simulados para acompanhar a evolução das suas notas."
            />
          ) : (
            <EvolutionChart points={evolution} />
          )}
        </Panel>

        <Panel title="Desempenho por caderno">
          <ul className="flex flex-col gap-3.5">
            {notebookRows.map((row) => {
              const value = row.perf?.answered ? ratio(row.perf) : null;
              return (
                <li key={row.id} className="flex items-center gap-3">
                  <NotebookTile id={row.id} title={row.title} size="sm" />
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <div className="flex justify-between gap-2">
                      <span className="truncate text-[13px]">{row.title}</span>
                      <span className="font-mono text-xs">{formatPercent(value)}</span>
                    </div>
                    <Bar value={value} label={`Taxa de acerto em ${row.title}`} />
                    <span className="text-[11px] text-[#777]">
                      {row.perf?.answered
                        ? `${row.perf.correct}/${row.perf.answered} acertos · ${plural(row.perf.attempts, 'tentativa', 'tentativas')}`
                        : 'Sem simulados ainda'}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        </Panel>
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <Panel title="Assuntos para revisar" aside="Menor acerto primeiro">
          {topics.length === 0 ? (
            <p className="text-[13px] leading-normal text-subtle">
              Os simulados ainda não trouxeram assuntos identificados.
            </p>
          ) : (
            <ul className="flex flex-col gap-3.5">
              {topics.map((topic) => {
                const value = ratio(topic);
                return (
                  <li key={`${topic.notebookId}-${topic.topic}`} className="flex flex-col gap-1.5">
                    <div className="flex items-baseline justify-between gap-2.5">
                      <div className="min-w-0">
                        <p className="truncate text-[13px] font-medium">{topic.topic}</p>
                        <p className="mt-px flex items-center gap-1.5 text-[11.5px] text-[#777]">
                          <NotebookDot id={topic.notebookId} />
                          <span className="truncate">{topic.notebookTitle}</span>
                        </p>
                      </div>
                      <span className="font-mono text-xs whitespace-nowrap">
                        <span className={value < WEAK_THRESHOLD ? 'text-primary-light' : 'text-fg'}>
                          {formatPercent(value)}
                        </span>{' '}
                        <span className="text-faint">
                          {topic.correct}/{topic.answered}
                        </span>
                      </span>
                    </div>
                    <Bar value={value} label={`Taxa de acerto em ${topic.topic}`} />
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>

        <Panel title="Recomendações" aside={`Acerto abaixo de ${WEAK_THRESHOLD * 100}%`}>
          {weak.length === 0 ? (
            <p className="text-[13px] leading-normal text-subtle">
              Nenhum assunto abaixo da meta. Continue praticando com novos simulados.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {weak.map((topic) => (
                <li
                  key={`${topic.notebookId}-${topic.topic}`}
                  className="flex flex-wrap items-center gap-2.5 rounded-xl border border-[#242424] bg-[#181818] p-3"
                >
                  <div className="min-w-0 flex-[1_1_180px]">
                    <p className="text-[13px] font-medium">Revise {topic.topic}</p>
                    <p className="mt-0.5 text-[11.5px] text-subtle">
                      {topic.notebookTitle} · Você acertou {topic.correct} de{' '}
                      {plural(topic.answered, 'questão', 'questões')}.
                    </p>
                  </div>
                  {!isDemo && (
                    <div className="flex gap-1.5">
                      <ButtonLink
                        to={flashcardsPath(topic.notebookId)}
                        variant="secondary"
                        size="xs"
                        aria-label={`Flashcards de ${topic.notebookTitle}`}
                      >
                        <Layers /> Flashcards
                      </ButtonLink>
                      <ButtonLink
                        to={notebookPath(topic.notebookId)}
                        variant="secondary"
                        size="xs"
                        aria-label={`Perguntar ao tutor sobre ${topic.topic}`}
                      >
                        <Bot /> Tutor
                      </ButtonLink>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

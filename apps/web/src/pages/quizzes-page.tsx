import { ClipboardCheck, Play, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router';
import { attemptPath, libraryPath, quizPath } from '@/components/layout/nav-items';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink, IconButton } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookDot } from '@/components/ui/notebook-tile';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useLayout } from '@/hooks/use-layout';
import { useToast } from '@/hooks/use-toast';
import { useRefreshAggregates, useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatRelativeTime, plural } from '@/lib/format';
import { WEAK_THRESHOLD } from '@/lib/workspace';
import { QUIZ_DIFFICULTY_LABEL, quizzesApi, type QuizDifficulty } from '@/services/quizzes';
import type { EvolutionPoint } from '@/types/domain';

const MAX_RECENT_ATTEMPTS = 6;

const DIFFICULTY_COLOR: Record<QuizDifficulty, string> = {
  easy: 'text-success',
  medium: 'text-warning',
  hard: 'text-primary-light',
  mixed: 'text-[#a1a1a1]',
};

interface QuizRow {
  id: string;
  notebookId: string;
  notebookTitle: string;
  title: string;
  difficulty: QuizDifficulty;
  questionCount: number;
  attemptCount: number;
  /** Best percentage, 0–100. */
  best: number | null;
  createdAt: string;
}

/** Quiz list with best score per quiz and the latest attempts. */
export function QuizzesPage() {
  const workspace = useWorkspaceData();
  const { openGenerate } = useLayout();
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  const [quizzes, setQuizzes] = useState<QuizRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<QuizRow | null>(null);

  const load = useCallback(() => {
    quizzesApi
      .list()
      .then((data) => {
        setQuizzes(data.map((quiz) => ({ ...quiz, best: quiz.bestScore })));
        setError(null);
      })
      .catch((err: unknown) => {
        setQuizzes([]);
        setError(errorMessage(err, 'Não foi possível carregar os simulados.'));
      });
  }, []);

  useEffect(() => {
    if (!workspace.isDemo) load();
  }, [workspace.isDemo, load]);

  const rows: QuizRow[] | null = workspace.isDemo
    ? workspace.quizzes.map((quiz) => ({
        ...quiz,
        best: quiz.bestScore === null ? null : Math.round(quiz.bestScore * 100),
      }))
    : quizzes;
  const attempts = workspace.evolution.toReversed().slice(0, MAX_RECENT_ATTEMPTS);

  function create() {
    openGenerate({
      kind: 'quiz',
      onCreated: (result) => {
        if (result.kind !== 'quiz') return;
        setQuizzes((current) => [
          { ...result.quiz, best: result.quiz.bestScore },
          ...(current ?? []).filter((quiz) => quiz.id !== result.quiz.id),
        ]);
      },
    });
  }

  return (
    <div className="flex flex-col gap-[18px]">
      <PageHeader
        title={
          <>
            Simulados
            {workspace.isDemo && <DemoBadge />}
          </>
        }
        description="Questões de múltipla escolha corrigidas no servidor. O gabarito aparece após o envio."
        actions={
          !workspace.isDemo && (
            <Button onClick={create}>
              <Plus /> Criar simulado
            </Button>
          )
        }
      />
      {error && <FormError message={error} />}

      {rows === null ? (
        <div className="flex flex-col gap-3" role="status" aria-label="Carregando simulados">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : rows.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Nenhum simulado gerado"
          description="Escolha um caderno, defina a quantidade de questões e a dificuldade, e a IA monta o simulado com base nas suas fontes."
          action={
            workspace.notebooks.length === 0 ? (
              <ButtonLink to={libraryPath('cadernos')} variant="secondary">
                Ir para a biblioteca
              </ButtonLink>
            ) : (
              <Button onClick={create}>
                <Plus /> Criar simulado
              </Button>
            )
          }
        />
      ) : (
        <div className="grid items-start gap-4 xl:grid-cols-[1fr_320px]">
          <ul aria-label="Simulados" className="flex flex-col gap-2.5">
            {rows.map((quiz) => (
              <QuizItem
                key={quiz.id}
                quiz={quiz}
                isDemo={workspace.isDemo}
                onDelete={() => setDeleting(quiz)}
              />
            ))}
          </ul>
          <RecentAttempts attempts={attempts} isDemo={workspace.isDemo} />
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir simulado?"
        description={`“${deleting?.title ?? ''}” e todas as tentativas dele serão removidos.`}
        confirmLabel="Excluir simulado"
        icon={Trash2}
        onConfirm={async () => {
          await quizzesApi.remove(deleting!.id);
          setQuizzes((current) => (current ?? []).filter((quiz) => quiz.id !== deleting!.id));
          refreshAggregates();
          showToast({ title: 'Simulado excluído', variant: 'success' });
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  );
}

function QuizItem({
  quiz,
  isDemo,
  onDelete,
}: {
  quiz: QuizRow;
  isDemo: boolean;
  onDelete: () => void;
}) {
  const attempted = quiz.attemptCount > 0;
  const CtaIcon = attempted ? RotateCcw : Play;
  return (
    <li className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[14px] border border-border bg-card px-[18px] py-4">
      <div className="min-w-[200px] flex-[1_1_240px]">
        <p className="text-[14.5px] font-medium">{quiz.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-subtle">
          <NotebookDot id={quiz.notebookId} />
          {quiz.notebookTitle} · {plural(quiz.questionCount, 'questão', 'questões')} ·
          <span className={DIFFICULTY_COLOR[quiz.difficulty]}>
            {QUIZ_DIFFICULTY_LABEL[quiz.difficulty]}
          </span>
        </p>
      </div>
      <div className="flex w-[180px] flex-col gap-1.5 max-sm:flex-1">
        <div className="flex justify-between text-[11.5px] text-subtle">
          <span>
            {attempted ? plural(quiz.attemptCount, 'tentativa', 'tentativas') : 'Nunca realizado'}
          </span>
          <span className="font-mono text-dim">{quiz.best === null ? '—' : `${quiz.best}%`}</span>
        </div>
        <span
          className="h-1 overflow-hidden rounded bg-[#262626]"
          role="meter"
          aria-label={`Melhor nota em ${quiz.title}`}
          aria-valuenow={quiz.best ?? 0}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <span
            className={cn(
              'block h-full rounded',
              quiz.best !== null && quiz.best < WEAK_THRESHOLD * 100 ? 'bg-primary' : 'bg-soft',
            )}
            style={{ width: `${quiz.best ?? 0}%` }}
          />
        </span>
      </div>
      {isDemo ? (
        <span className="text-xs text-faint">Exemplo</span>
      ) : (
        <div className="flex items-center gap-1">
          <ButtonLink
            to={quizPath(quiz.id)}
            variant={attempted ? 'secondary' : 'primary'}
            size="sm"
            aria-label={`${attempted ? 'Refazer' : 'Iniciar'} ${quiz.title}`}
          >
            <CtaIcon /> {attempted ? 'Refazer' : 'Iniciar'}
          </ButtonLink>
          <IconButton label={`Excluir ${quiz.title}`} tone="danger" onClick={onDelete}>
            <Trash2 />
          </IconButton>
        </div>
      )}
    </li>
  );
}

function RecentAttempts({ attempts, isDemo }: { attempts: EvolutionPoint[]; isDemo: boolean }) {
  return (
    <section
      aria-labelledby="recent-attempts"
      className="flex flex-col gap-1 rounded-[14px] border border-[#262626] bg-inset p-4"
    >
      <h2 id="recent-attempts" className="eyebrow mb-1.5">
        Últimas tentativas
      </h2>
      {attempts.length === 0 ? (
        <p className="text-[13px] leading-normal text-subtle">
          As notas aparecem aqui depois que você enviar um simulado.
        </p>
      ) : (
        <ul className="flex flex-col">
          {attempts.map((attempt) => {
            const pct = Math.round(attempt.percentage);
            const content = (
              <>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px]">{attempt.quizTitle}</span>
                  <span className="block text-[11.5px] text-subtle">
                    {formatRelativeTime(attempt.submittedAt)} · {attempt.score}/
                    {attempt.totalQuestions}
                  </span>
                </span>
                <span className="h-1 w-14 overflow-hidden rounded bg-[#262626]" aria-hidden>
                  <span
                    className={cn(
                      'block h-full rounded',
                      pct < WEAK_THRESHOLD * 100 ? 'bg-primary' : 'bg-soft',
                    )}
                    style={{ width: `${pct}%` }}
                  />
                </span>
                <span className="w-10 text-right font-mono text-xs text-dim">{pct}%</span>
              </>
            );
            return (
              <li key={attempt.attemptId}>
                {isDemo ? (
                  <span className="flex items-center gap-3 px-1 py-2">{content}</span>
                ) : (
                  <Link
                    to={attemptPath(attempt.quizId, attempt.attemptId)}
                    className="-mx-1 flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-raised"
                  >
                    {content}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

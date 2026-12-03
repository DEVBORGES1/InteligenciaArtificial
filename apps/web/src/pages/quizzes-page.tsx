import { ClipboardCheck } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { quizPath, ROUTES } from '@/components/layout/nav-items';
import { QuizGenerator } from '@/components/quizzes/quiz-generator';
import { Badge, DemoBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card, SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { formatPercent, formatRelativeTime, plural } from '@/lib/format';
import { DIFFICULTY_LABEL } from '@/lib/labels';
import { ApiError } from '@/services/api';
import { quizzesApi, type QuizSummaryDto } from '@/services/quizzes';
import type { QuizSummary } from '@/types/domain';

export function QuizzesPage() {
  const workspace = useWorkspaceData();

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            Simulados {workspace.isDemo && <DemoBadge />}
          </span>
        }
        description="Avalie sua compreensão com questões de múltipla escolha baseadas nas suas fontes."
      />
      {workspace.isDemo ? <DemoQuizzes quizzes={workspace.quizzes} /> : <RealQuizzes />}
    </div>
  );
}

function DemoQuizzes({ quizzes }: { quizzes: QuizSummary[] }) {
  if (quizzes.length === 0) {
    return (
      <EmptyState
        icon={ClipboardCheck}
        title="Nenhum simulado gerado"
        description="Escolha um caderno, defina a quantidade de questões e a dificuldade, e a IA monta o simulado."
        action={
          <ButtonLink to={ROUTES.materials} variant="secondary">
            Ir para meus materiais
          </ButtonLink>
        }
      />
    );
  }
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-border">
        {quizzes.map((quiz) => (
          <li
            key={quiz.id}
            className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-semibold">{quiz.title}</h2>
                <Badge>{DIFFICULTY_LABEL[quiz.difficulty]}</Badge>
              </div>
              <p className="mt-0.5 text-sm text-muted">
                {quiz.notebookTitle} · {plural(quiz.questionCount, 'questão', 'questões')} · criado{' '}
                {formatRelativeTime(quiz.createdAt)}
              </p>
            </div>
            <dl className="flex shrink-0 gap-6 text-sm sm:text-right">
              <div>
                <dt className="text-subtle">Tentativas</dt>
                <dd className="font-semibold tabular-nums">{quiz.attemptCount}</dd>
              </div>
              <div>
                <dt className="text-subtle">Melhor nota</dt>
                <dd className="font-semibold tabular-nums">{formatPercent(quiz.bestScore)}</dd>
              </div>
            </dl>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function RealQuizzes() {
  const [quizzes, setQuizzes] = useState<QuizSummaryDto[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(() => {
    quizzesApi
      .list()
      .then((data) => {
        setQuizzes(data);
        setError(null);
      })
      .catch((err: unknown) => {
        setQuizzes([]);
        setError(err instanceof ApiError ? err.message : 'Não foi possível carregar os simulados.');
      });
  }, []);

  useEffect(load, [load]);

  return (
    <>
      <SectionCard titleId="new-quiz-title" title="Novo simulado">
        <QuizGenerator onCreated={(quiz) => setQuizzes((current) => [quiz, ...(current ?? [])])} />
      </SectionCard>

      {error && <FormError message={error} />}
      {quizzes === null ? (
        <Skeleton className="h-24 w-full" />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Nenhum simulado gerado"
          description="Escolha um caderno, defina a quantidade de questões e a dificuldade, e a IA monta o simulado."
        />
      ) : (
        <Card className="overflow-hidden">
          <ul className="divide-y divide-border">
            {quizzes.map((quiz) => (
              <li
                key={quiz.id}
                className="flex flex-col gap-3 p-5 transition-colors hover:bg-card-hover sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold">{quiz.title}</h2>
                    <Badge>{DIFFICULTY_LABEL[quiz.difficulty]}</Badge>
                  </div>
                  <p className="mt-0.5 text-sm text-muted">
                    {quiz.notebookTitle} · {plural(quiz.questionCount, 'questão', 'questões')} ·
                    criado {formatRelativeTime(quiz.createdAt)}
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <dl className="flex gap-6 text-sm sm:text-right">
                    <div>
                      <dt className="text-subtle">Tentativas</dt>
                      <dd className="font-semibold tabular-nums">{quiz.attemptCount}</dd>
                    </div>
                    <div>
                      <dt className="text-subtle">Melhor nota</dt>
                      <dd className="font-semibold tabular-nums">
                        {quiz.bestScore === null ? '—' : `${Math.round(quiz.bestScore)}%`}
                      </dd>
                    </div>
                  </dl>
                  <ButtonLink
                    to={quizPath(quiz.id)}
                    variant="secondary"
                    aria-label={`Abrir ${quiz.title}`}
                  >
                    Abrir
                  </ButtonLink>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}

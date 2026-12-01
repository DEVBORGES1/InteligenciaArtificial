import { ClipboardCheck } from 'lucide-react';
import { ROUTES } from '@/components/layout/nav-items';
import { Badge, DemoBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { formatPercent, formatRelativeTime, plural } from '@/lib/format';
import { DIFFICULTY_LABEL } from '@/lib/labels';

export function QuizzesPage() {
  const workspace = useWorkspaceData();
  const quizzes = workspace.quizzes;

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

      {quizzes.length === 0 ? (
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
      )}
    </div>
  );
}

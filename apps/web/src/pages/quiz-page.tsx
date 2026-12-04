import { ArrowLeft, Check, Printer, X } from 'lucide-react';
import { errorMessage } from '@/lib/errors';
import { useEffect, useRef, useState } from 'react';
import { printElement } from '@/lib/print';
import { useNavigate, useParams } from 'react-router';
import { ROUTES } from '@/components/layout/nav-items';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, SectionCard } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { formatRelativeTime, plural, formatLocation } from '@/lib/format';
import { cn } from '@/lib/cn';
import { ApiError } from '@/services/api';
import {
  quizzesApi,
  type AnswerDetail,
  type AttemptDto,
  type AttemptResult,
  type QuestionDto,
  type QuizSummaryDto,
} from '@/services/quizzes';
import { NotFoundPage } from './not-found-page';

const LETTERS = ['A', 'B', 'C', 'D'];
export function QuizPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<{ quiz: QuizSummaryDto; questions: QuestionDto[] } | null>(null);
  const [attempts, setAttempts] = useState<AttemptDto[]>([]);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);

  useEffect(() => {
    let active = true;
    Promise.all([quizzesApi.get(id), quizzesApi.attempts(id)])
      .then(([quizData, history]) => {
        if (!active) return;
        setData(quizData);
        setAttempts(history);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && (err.status === 404 || err.status === 400)) setMissing(true);
        else setError(errorMessage(err, 'Não foi possível carregar o simulado.'));
      });
    return () => {
      active = false;
    };
  }, [id]);

  if (missing) return <NotFoundPage />;
  if (!data) return error ? <FormError message={error} /> : <PageSkeleton />;

  async function openAttempt(attemptId: string) {
    try {
      setResult(await quizzesApi.attempt(attemptId));
      setError(null);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível abrir a tentativa.'));
    }
  }

  async function remove() {
    try {
      await quizzesApi.remove(id);
      void navigate(ROUTES.quizzes);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível excluir.'));
    }
  }

  return (
    <div className="space-y-6">
      <ButtonLink to={ROUTES.quizzes} variant="ghost" size="sm" className="-ml-3">
        <ArrowLeft /> Simulados
      </ButtonLink>
      <PageHeader
        title={data.quiz.title}
        description={`${data.quiz.notebookTitle} · ${plural(data.questions.length, 'questão', 'questões')}`}
        actions={
          <Button variant="danger" onClick={() => void remove()}>
            Excluir simulado
          </Button>
        }
      />
      {error && <FormError message={error} />}

      {result ? (
        <ResultView
          result={result}
          onRetry={() => {
            setResult(null);
          }}
        />
      ) : (
        <Taker
          quizId={id}
          questions={data.questions}
          onSubmitted={(attempt) => {
            setResult(attempt);
            setAttempts((current) => [attempt, ...current]);
          }}
        />
      )}

      {attempts.length > 0 && (
        <SectionCard titleId="attempts-title" title="Tentativas anteriores">
          <ul className="divide-y divide-border">
            {attempts.map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <span>
                  {attempt.score}/{attempt.totalQuestions} · {Math.round(attempt.percentage)}% ·{' '}
                  <span className="text-muted">{formatRelativeTime(attempt.submittedAt)}</span>
                </span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void openAttempt(attempt.id)}
                  aria-label={`Ver resultado de ${attempt.score}/${attempt.totalQuestions}`}
                >
                  Ver resultado
                </Button>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}

function Taker({
  quizId,
  questions,
  onSubmitted,
}: {
  quizId: string;
  questions: QuestionDto[];
  onSubmitted: (attempt: AttemptResult) => void;
}) {
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answered = Object.keys(chosen).length;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      onSubmitted(
        await quizzesApi.submit(
          quizId,
          questions.map((q) => ({ questionId: q.id, selectedOption: chosen[q.id] ?? null })),
        ),
      );
      setChosen({});
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível enviar as respostas.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-4"
      aria-label="Simulado"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      {questions.map((question) => (
        <Card key={question.id} className="p-5">
          <fieldset className="space-y-3">
            <legend className="font-medium">
              {question.position}. {question.statement}
            </legend>
            {question.options.map((option, index) => (
              <label
                key={index}
                className="flex cursor-pointer items-start gap-3 rounded-xl border border-border p-3 text-sm hover:bg-card-hover has-[:checked]:border-primary"
              >
                <input
                  type="radio"
                  name={question.id}
                  className="mt-1"
                  checked={chosen[question.id] === index}
                  onChange={() => setChosen((current) => ({ ...current, [question.id]: index }))}
                />
                <span>
                  <strong>{LETTERS[index]}.</strong> {option}
                </span>
              </label>
            ))}
          </fieldset>
        </Card>
      ))}
      {error && <FormError message={error} />}
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={busy || answered === 0}>
          {busy ? 'Corrigindo…' : 'Enviar respostas'}
        </Button>
        <span className="text-sm text-muted" role="status">
          {answered} de {questions.length} respondidas
        </span>
      </div>
    </form>
  );
}

function ResultView({ result, onRetry }: { result: AttemptResult; onRetry: () => void }) {
  const areaRef = useRef<HTMLDivElement>(null);
  return (
    <div ref={areaRef} className="space-y-4">
      <Card className="flex flex-wrap items-center justify-between gap-3 p-5" role="status">
        <p className="text-lg font-semibold">
          Você acertou {result.score} de {result.totalQuestions} ({Math.round(result.percentage)}%)
        </p>
        <span className="no-print flex gap-2">
          <Button variant="ghost" onClick={() => printElement(areaRef.current)}>
            <Printer /> Exportar PDF
          </Button>
          <Button variant="secondary" onClick={onRetry}>
            Refazer
          </Button>
        </span>
      </Card>
      <ol className="space-y-4">
        {result.answers.map((answer) => (
          <AnswerCard key={answer.questionId} answer={answer} />
        ))}
      </ol>
    </div>
  );
}

function AnswerCard({ answer }: { answer: AnswerDetail }) {
  return (
    <li>
      <Card className="space-y-3 p-5">
        <p className="flex items-start gap-2 font-medium">
          {answer.isCorrect ? (
            <Check className="mt-0.5 size-5 shrink-0 text-success" aria-label="Correta" />
          ) : (
            <X className="mt-0.5 size-5 shrink-0 text-primary-light" aria-label="Errada" />
          )}
          <span>
            {answer.position}. {answer.statement}
          </span>
        </p>
        <ul className="space-y-2 text-sm">
          {answer.options.map((option, index) => (
            <li
              key={index}
              className={cn(
                'rounded-xl border p-3',
                index === answer.correctOption
                  ? 'border-success/60 bg-success/10'
                  : index === answer.selectedOption
                    ? 'border-primary/60 bg-primary-subtle'
                    : 'border-border',
              )}
            >
              <strong>{LETTERS[index]}.</strong> {option}
              {index === answer.correctOption && <Badge className="ml-2">Correta</Badge>}
              {index === answer.selectedOption && index !== answer.correctOption && (
                <Badge className="ml-2">Sua resposta</Badge>
              )}
            </li>
          ))}
        </ul>
        {answer.selectedOption === null && (
          <p className="text-sm text-muted">Você não respondeu esta questão.</p>
        )}
        {answer.explanation && <p className="text-sm text-muted">{answer.explanation}</p>}
        {answer.references.length > 0 && (
          <p className="text-xs text-subtle">
            Fonte:{' '}
            {answer.references
              .map(
                (ref) =>
                  `${ref.sourceTitle}${formatLocation(ref) ? ` (${formatLocation(ref)})` : ''}`,
              )
              .join('; ')}
          </p>
        )}
      </Card>
    </li>
  );
}

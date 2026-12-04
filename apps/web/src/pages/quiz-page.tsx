import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  CircleCheck,
  CircleMinus,
  CircleX,
  FileText,
  Lock,
  Printer,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router';
import { ROUTES } from '@/components/layout/nav-items';
import { Button, ButtonLink, IconButton } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageSkeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useLayout } from '@/hooks/use-layout';
import { useToast } from '@/hooks/use-toast';
import { useRefreshAggregates } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { printElement } from '@/lib/print';
import { errorMessage } from '@/lib/errors';
import { formatLocation, formatRelativeTime, plural } from '@/lib/format';
import { ApiError } from '@/services/api';
import {
  QUIZ_DIFFICULTY_LABEL,
  quizzesApi,
  type AnswerDetail,
  type AttemptDto,
  type AttemptResult,
  type QuestionDto,
  type QuizSummaryDto,
} from '@/services/quizzes';
import { NotFoundPage } from './not-found-page';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

/** Takes a quiz one question at a time; the server grades it and returns the key. */
export function QuizPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { setPageTitle } = useLayout();
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  const [data, setData] = useState<{ quiz: QuizSummaryDto; questions: QuestionDto[] } | null>(null);
  const [attempts, setAttempts] = useState<AttemptDto[]>([]);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AttemptResult | null>(null);
  const [deleting, setDeleting] = useState(false);
  const attemptId = params.get('tentativa');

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

  useEffect(() => {
    if (data) setPageTitle(data.quiz.title);
  }, [data, setPageTitle]);

  // A past attempt opened from the URL (?tentativa=).
  useEffect(() => {
    if (!attemptId || result?.id === attemptId) return;
    let active = true;
    quizzesApi
      .attempt(attemptId)
      .then((attempt) => active && setResult(attempt))
      .catch((err: unknown) => {
        if (!active) return;
        setError(errorMessage(err, 'Não foi possível abrir a tentativa.'));
        setParams({}, { replace: true });
      });
    return () => {
      active = false;
    };
  }, [attemptId, result?.id, setParams]);

  if (missing) return <NotFoundPage />;
  if (!data) return error ? <FormError message={error} /> : <PageSkeleton />;

  const shown = attemptId && result?.id === attemptId ? result : null;
  const previous = shown
    ? attempts
        .filter((attempt) => attempt.submittedAt < shown.submittedAt)
        .toSorted((a, b) => b.submittedAt.localeCompare(a.submittedAt))[0]
    : undefined;

  return (
    <div className="flex flex-col gap-[18px]">
      {error && <FormError message={error} />}
      {attemptId && !shown ? (
        <PageSkeleton />
      ) : shown ? (
        <ResultView
          quiz={data.quiz}
          result={shown}
          previous={previous ?? null}
          onRetry={() => setParams({})}
        />
      ) : (
        <Taker
          quiz={data.quiz}
          questions={data.questions}
          onDelete={() => setDeleting(true)}
          onSubmitted={(attempt) => {
            setResult(attempt);
            setAttempts((current) => [attempt, ...current]);
            setParams({ tentativa: attempt.id });
            refreshAggregates();
          }}
        />
      )}

      {!shown && attempts.length > 0 && (
        <section
          aria-labelledby="attempts-title"
          className="mx-auto w-full max-w-[760px] rounded-[14px] border border-[#262626] bg-inset p-4"
        >
          <h2 id="attempts-title" className="eyebrow mb-2">
            Tentativas anteriores
          </h2>
          <ul className="flex flex-col">
            {attempts.map((attempt) => (
              <li
                key={attempt.id}
                className="flex items-center justify-between gap-3 border-b border-divider py-2 text-[13px] last:border-b-0"
              >
                <span>
                  <span className="font-mono">
                    {attempt.score}/{attempt.totalQuestions} · {Math.round(attempt.percentage)}%
                  </span>{' '}
                  <span className="text-subtle">· {formatRelativeTime(attempt.submittedAt)}</span>
                </span>
                <Button
                  size="xs"
                  variant="secondary"
                  onClick={() => setParams({ tentativa: attempt.id })}
                  aria-label={`Ver resultado de ${attempt.score}/${attempt.totalQuestions}`}
                >
                  Ver resultado
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        open={deleting}
        title="Excluir simulado?"
        description={`“${data.quiz.title}” e todas as tentativas dele serão removidos.`}
        confirmLabel="Excluir simulado"
        icon={Trash2}
        onConfirm={async () => {
          await quizzesApi.remove(id);
          refreshAggregates();
          showToast({ title: 'Simulado excluído', variant: 'success' });
          void navigate(ROUTES.quizzes);
        }}
        onClose={() => setDeleting(false)}
      />
    </div>
  );
}

function Taker({
  quiz,
  questions,
  onSubmitted,
  onDelete,
}: {
  quiz: QuizSummaryDto;
  questions: QuestionDto[];
  onSubmitted: (attempt: AttemptResult) => void;
  onDelete: () => void;
}) {
  const [chosen, setChosen] = useState<Record<string, number>>({});
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const answered = Object.keys(chosen).length;
  const question = questions[index];
  const last = index === questions.length - 1;
  const blank = questions.length - answered;

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      onSubmitted(
        await quizzesApi.submit(
          quiz.id,
          questions.map((q) => ({ questionId: q.id, selectedOption: chosen[q.id] ?? null })),
        ),
      );
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível enviar as respostas.'));
    } finally {
      setBusy(false);
    }
  }

  if (!question) {
    return <FormError message="Este simulado não tem questões." />;
  }

  return (
    <form
      aria-label="Simulado"
      className="mx-auto flex w-full max-w-[760px] flex-col gap-[18px]"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <ButtonLink to={ROUTES.quizzes} variant="ghost" size="sm" className="-ml-1.5 pl-1.5">
          <ChevronLeft /> Simulados
        </ButtonLink>
        <div className="min-w-40 flex-1">
          <h1 className="text-[15px] font-semibold">{quiz.title}</h1>
          <p className="mt-0.5 text-xs text-subtle" role="status">
            {quiz.notebookTitle} · {QUIZ_DIFFICULTY_LABEL[quiz.difficulty]} · {answered} de{' '}
            {questions.length} respondidas
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-[5px]" role="group" aria-label="Questões">
          {questions.map((item, position) => {
            const current = position === index;
            const done = chosen[item.id] !== undefined;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setIndex(position)}
                aria-label={`Questão ${position + 1}${done ? ', respondida' : ''}`}
                aria-current={current ? 'step' : undefined}
                className={cn(
                  'size-[30px] rounded-lg border font-mono text-xs transition-colors',
                  current
                    ? 'border-primary bg-primary/12 text-fg'
                    : done
                      ? 'border-[#3a3a3a] bg-[#262626] text-fg'
                      : 'border-border-input text-subtle hover:text-fg',
                )}
              >
                {position + 1}
              </button>
            );
          })}
          <IconButton label="Excluir simulado" tone="danger" onClick={onDelete} className="ml-1">
            <Trash2 />
          </IconButton>
        </div>
      </div>
      <div className="h-[3px] overflow-hidden rounded bg-[#222]" aria-hidden>
        <div
          className="h-full rounded bg-primary transition-[width] duration-300"
          style={{ width: `${(answered / questions.length) * 100}%` }}
        />
      </div>

      <fieldset
        key={question.id}
        className="flex animate-fade-in flex-col gap-[18px] rounded-[18px] border border-border bg-card p-[22px]"
      >
        <legend className="contents">
          <span className="font-mono text-[10.5px] tracking-[0.08em] text-subtle uppercase">
            Questão {index + 1} de {questions.length}
          </span>
          <span className="mt-2 block text-lg leading-[1.4] font-medium tracking-[-0.01em] text-pretty">
            {question.position}. {question.statement}
          </span>
        </legend>
        <div className="flex flex-col gap-2">
          {question.options.map((option, optionIndex) => {
            const selected = chosen[question.id] === optionIndex;
            return (
              <label
                key={optionIndex}
                className={cn(
                  'flex cursor-pointer items-center gap-3.5 rounded-xl border px-3.5 py-[13px] text-sm transition-colors hover:border-[#3e3e3e]',
                  selected ? 'border-primary bg-primary/8' : 'border-border-input bg-[#161616]',
                )}
              >
                <input
                  type="radio"
                  name={question.id}
                  aria-label={`${LETTERS[optionIndex]}. ${option}`}
                  className="sr-only"
                  checked={selected}
                  onChange={() =>
                    setChosen((current) => ({ ...current, [question.id]: optionIndex }))
                  }
                />
                <span
                  aria-hidden
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-lg border font-mono text-xs font-semibold transition-colors',
                    selected
                      ? 'border-primary bg-primary text-white'
                      : 'border-[#333] bg-raised text-[#a1a1a1]',
                  )}
                >
                  {LETTERS[optionIndex]}
                </span>
                <span className="flex-1 leading-[1.45]">{option}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {error && <FormError message={error} />}
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <Button
          variant="secondary"
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          disabled={index === 0}
        >
          <ArrowLeft /> Anterior
        </Button>
        <span className="flex items-center gap-1.5 text-xs text-[#777]">
          <Lock className="size-3" aria-hidden />
          {last && blank > 0 && answered > 0
            ? `${plural(blank, 'questão em branco', 'questões em branco')} conta como erro`
            : 'Gabarito após o envio'}
        </span>
        <div className="flex gap-2">
          {!last && (
            <Button variant="secondary" onClick={() => setIndex((current) => current + 1)}>
              Próxima <ArrowRight />
            </Button>
          )}
          {(last || answered === questions.length) && (
            <Button type="submit" disabled={busy || answered === 0}>
              <Send /> {busy ? 'Corrigindo…' : 'Enviar respostas'}
            </Button>
          )}
        </div>
      </div>
    </form>
  );
}

function ResultView({
  quiz,
  result,
  previous,
  onRetry,
}: {
  quiz: QuizSummaryDto;
  result: AttemptResult;
  previous: AttemptDto | null;
  onRetry: () => void;
}) {
  const pct = Math.round(result.percentage);
  const correct = result.answers.filter((answer) => answer.isCorrect).length;
  const blank = result.answers.filter((answer) => answer.selectedOption === null).length;
  const wrong = result.answers.length - correct - blank;
  const diff = previous ? pct - Math.round(previous.percentage) : null;
  const title = pct >= 80 ? 'Ótimo resultado' : pct >= 60 ? 'Bom caminho' : 'Vale revisar';
  const areaRef = useRef<HTMLDivElement>(null);

  return (
    <div ref={areaRef} className="mx-auto flex w-full max-w-[820px] flex-col gap-4">
      <section
        role="status"
        aria-label={`Você acertou ${result.score} de ${result.totalQuestions} (${pct}%)`}
        className="flex animate-pop flex-wrap items-center gap-6 rounded-[18px] border border-border bg-card p-6"
      >
        <div
          aria-hidden
          className="flex size-28 shrink-0 items-center justify-center rounded-full"
          style={{ background: `conic-gradient(#e53925 ${pct * 3.6}deg, #262626 0deg)` }}
        >
          <div className="flex size-[92px] flex-col items-center justify-center rounded-full bg-card">
            <span className="text-[26px] font-semibold tracking-[-0.03em]">{pct}%</span>
            <span className="font-mono text-[10.5px] text-subtle">
              {result.score} de {result.totalQuestions}
            </span>
          </div>
        </div>
        <div className="min-w-[200px] flex-[1_1_240px]">
          <span className="eyebrow">Resultado · {quiz.title}</span>
          <h1 className="mt-1.5 text-xl font-semibold tracking-[-0.02em]">{title}</h1>
          <p className="sr-only">
            Você acertou {result.score} de {result.totalQuestions} ({pct}%)
          </p>
          <p
            className={cn(
              'mt-1 text-[13px]',
              diff === null || diff >= 0 ? 'text-success' : 'text-primary-light',
            )}
          >
            {diff === null
              ? 'Primeira tentativa neste simulado.'
              : `${diff >= 0 ? '+' : ''}${diff} pts em relação à tentativa anterior (${Math.round(previous!.percentage)}%).`}
          </p>
          <p className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1 text-xs text-dim">
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-success" aria-hidden />
              {correct} {correct === 1 ? 'correta' : 'corretas'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-primary" aria-hidden />
              {wrong} {wrong === 1 ? 'errada' : 'erradas'}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-[#555]" aria-hidden />
              {blank} em branco
            </span>
          </p>
          <p className="mt-1.5 text-[11.5px] text-faint">
            Enviado {formatRelativeTime(result.submittedAt)}
          </p>
        </div>
        <div className="no-print flex gap-2">
          <Button variant="ghost" onClick={() => printElement(areaRef.current)}>
            <Printer /> Exportar PDF
          </Button>
          <Button variant="secondary" onClick={onRetry}>
            <RotateCcw /> Refazer
          </Button>
          <ButtonLink to={ROUTES.quizzes} variant="ghost">
            Ver simulados
          </ButtonLink>
        </div>
      </section>
      <ol className="flex flex-col gap-3" aria-label="Correção">
        {result.answers.map((answer) => (
          <AnswerCard key={answer.questionId} answer={answer} />
        ))}
      </ol>
    </div>
  );
}

function AnswerCard({ answer }: { answer: AnswerDetail }) {
  const Icon = answer.isCorrect
    ? CircleCheck
    : answer.selectedOption === null
      ? CircleMinus
      : CircleX;
  return (
    <li className="flex flex-col gap-3 rounded-[14px] border border-border bg-card p-[18px]">
      <p className="flex items-start gap-2.5 text-[14.5px] leading-[1.45] font-medium">
        <Icon
          className={cn(
            'mt-0.5 size-[18px] shrink-0',
            answer.isCorrect
              ? 'text-success'
              : answer.selectedOption === null
                ? 'text-subtle'
                : 'text-primary-light',
          )}
          aria-label={
            answer.isCorrect ? 'Correta' : answer.selectedOption === null ? 'Em branco' : 'Errada'
          }
        />
        <span>
          {answer.position}. {answer.statement}
        </span>
      </p>
      <ul className="flex flex-col gap-1.5">
        {answer.options.map((option, index) => {
          const isCorrect = index === answer.correctOption;
          const isMine = index === answer.selectedOption;
          return (
            <li
              key={index}
              className={cn(
                'flex items-center gap-3 rounded-[10px] border px-3 py-2.5 text-[13.5px]',
                isCorrect
                  ? 'border-success/40 bg-success/8'
                  : isMine
                    ? 'border-primary/40 bg-primary/8'
                    : 'border-[#262626]',
              )}
            >
              <span className="w-4 font-mono text-xs text-subtle">{LETTERS[index]}</span>
              <span className="flex-1 leading-[1.45]">{option}</span>
              {isCorrect && (
                <span className="rounded-[5px] bg-success/12 px-1.5 py-0.5 font-mono text-[10px] text-success">
                  Correta
                </span>
              )}
              {isMine && !isCorrect && (
                <span className="rounded-[5px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] text-primary-light">
                  Sua resposta
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {answer.selectedOption === null && (
        <p className="text-[13px] text-subtle">Você não respondeu esta questão.</p>
      )}
      {answer.explanation && (
        <p className="text-[13px] leading-[1.55] text-[#a1a1a1]">{answer.explanation}</p>
      )}
      {answer.references.length > 0 && (
        <p className="flex items-center gap-1.5 text-xs text-subtle">
          <FileText className="size-3 shrink-0" aria-hidden />
          <span>
            Fonte:{' '}
            {answer.references
              .map(
                (ref) =>
                  `${ref.sourceTitle}${formatLocation(ref) ? ` (${formatLocation(ref)})` : ''}`,
              )
              .join('; ')}
          </span>
        </p>
      )}
    </li>
  );
}

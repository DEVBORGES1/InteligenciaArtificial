import { ClipboardCheck, Layers, LoaderCircle, Minus, Plus } from 'lucide-react';
import { useId, useState, type FormEvent } from 'react';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useRefreshAggregates } from '@/hooks/use-workspace-data';
import { useToast } from '@/hooks/use-toast';
import { errorMessage } from '@/lib/errors';
import { plural } from '@/lib/format';
import {
  QUIZ_DIFFICULTY_LABEL,
  quizzesApi,
  type QuizDifficulty,
  type QuizSummaryDto,
} from '@/services/quizzes';
import { studyApi, type FlashcardDto } from '@/services/study';
import { NotebookPicker } from '../notebooks/notebook-picker';
import { Button } from '../ui/button';
import { Chip } from '../ui/chips';
import { Dialog } from '../ui/dialog';
import { FieldLabel, FormError, TextField } from '../ui/text-field';

export type GenerateKind = 'flashcards' | 'quiz';

export interface GenerateRequest {
  kind: GenerateKind;
  notebookId?: string | null;
  /** Sources chosen in the study environment; omitted = every ready source. */
  sourceIds?: string[];
  onCreated?: (
    result: { kind: 'flashcards'; cards: FlashcardDto[] } | { kind: 'quiz'; quiz: QuizSummaryDto },
  ) => void;
}

const MIN = 3;
const MAX = 30;
const DIFFICULTIES = Object.keys(QUIZ_DIFFICULTY_LABEL) as QuizDifficulty[];

/** "Gerar flashcards" / "Criar simulado" modal. Content comes only from the notebook's sources. */
export function GenerateDialog({
  request,
  onClose,
}: {
  request: GenerateRequest | null;
  onClose: () => void;
}) {
  const { notebooks } = useNotebooks();
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  const formId = useId();
  const kind = request?.kind ?? 'flashcards';
  const [chosenId, setChosenId] = useState(request?.notebookId ?? '');
  const [count, setCount] = useState(10);
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('mixed');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const notebookId = notebooks.some((item) => item.id === chosenId)
    ? chosenId
    : (notebooks[0]?.id ?? '');
  const notebookTitle = notebooks.find((item) => item.id === notebookId)?.title ?? '';
  const sourceIds = notebookId === request?.notebookId ? request?.sourceIds : undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!notebookId || busy) return;
    const cleanTopic = topic.trim();
    if (cleanTopic && cleanTopic.length < 2) {
      setError('O tópico precisa de ao menos 2 caracteres.');
      return;
    }
    setBusy(true);
    setError(null);
    const common = {
      count,
      ...(cleanTopic && { topic: cleanTopic }),
      ...(sourceIds?.length && { sourceIds }),
    };
    try {
      if (kind === 'flashcards') {
        const cards = await studyApi.generateFlashcards(notebookId, common);
        showToast({
          title: `${plural(cards.length, 'flashcard criado', 'flashcards criados')}`,
          description: `${notebookTitle}${cleanTopic ? ` · ${cleanTopic}` : ''}`,
          variant: 'success',
        });
        request?.onCreated?.({ kind: 'flashcards', cards });
      } else {
        const quiz = await quizzesApi.generate(notebookId, { ...common, difficulty });
        showToast({
          title: 'Simulado criado',
          description: `${notebookTitle} · ${plural(quiz.questionCount, 'questão', 'questões')} · ${QUIZ_DIFFICULTY_LABEL[difficulty].toLowerCase()}`,
          variant: 'success',
        });
        request?.onCreated?.({ kind: 'quiz', quiz });
      }
      refreshAggregates();
      setBusy(false);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível gerar agora.'));
      setBusy(false);
    }
  }

  const isQuiz = kind === 'quiz';

  return (
    <Dialog
      open={request !== null}
      onClose={busy ? () => {} : onClose}
      size="md"
      icon={isQuiz ? ClipboardCheck : Layers}
      title={isQuiz ? 'Criar simulado' : 'Gerar flashcards'}
      description={
        isQuiz
          ? 'Questões de múltipla escolha, corrigidas automaticamente.'
          : 'Cartões criados só com o conteúdo das fontes prontas.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={busy || !notebookId}>
            {busy && <LoaderCircle className="animate-spin" />}
            {busy ? 'Gerando…' : isQuiz ? 'Criar simulado' : 'Gerar flashcards'}
          </Button>
        </>
      }
    >
      {notebooks.length === 0 ? (
        <p className="text-[13.5px] text-dim">
          Crie um caderno e adicione fontes para gerar {isQuiz ? 'simulados' : 'flashcards'}.
        </p>
      ) : (
        <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-3.5">
          <NotebookPicker notebooks={notebooks} value={notebookId} onChange={setChosenId} />
          {sourceIds && sourceIds.length > 0 && (
            <p className="text-xs text-subtle">
              Usando {plural(sourceIds.length, 'fonte selecionada', 'fontes selecionadas')} no
              ambiente de estudo.
            </p>
          )}
          <div className="flex flex-wrap items-end gap-3.5">
            <div className="flex flex-col gap-[7px]">
              <FieldLabel>Quantidade</FieldLabel>
              <div className="flex h-10 items-center rounded-(--radius-control) border border-[#2e2e2e] bg-inset">
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  disabled={count <= MIN}
                  onClick={() => setCount((value) => Math.max(MIN, value - 1))}
                  className="flex h-full w-9 items-center justify-center text-[#a1a1a1] hover:text-fg disabled:opacity-40"
                >
                  <Minus className="size-3.5" />
                </button>
                <output
                  aria-live="polite"
                  className="min-w-[30px] text-center font-mono text-[13px]"
                >
                  {count}
                </output>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  disabled={count >= MAX}
                  onClick={() => setCount((value) => Math.min(MAX, value + 1))}
                  className="flex h-full w-9 items-center justify-center text-[#a1a1a1] hover:text-fg disabled:opacity-40"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            </div>
            <div className="min-w-[180px] flex-1">
              <TextField
                label="Tópico"
                optional
                maxLength={200}
                placeholder="Ex.: árvores AVL"
                value={topic}
                onChange={(event) => setTopic(event.target.value)}
              />
            </div>
          </div>
          {isQuiz && (
            <div className="flex flex-col gap-[7px]">
              <FieldLabel>Dificuldade</FieldLabel>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Dificuldade">
                {DIFFICULTIES.map((value) => (
                  <Chip
                    key={value}
                    active={difficulty === value}
                    onClick={() => setDifficulty(value)}
                  >
                    {QUIZ_DIFFICULTY_LABEL[value]}
                  </Chip>
                ))}
              </div>
            </div>
          )}
          {busy && (
            <p role="status" className="text-xs text-muted">
              Gerando com a IA a partir das fontes. Isso pode levar até alguns minutos.
            </p>
          )}
          <FormError message={error} />
        </form>
      )}
    </Dialog>
  );
}

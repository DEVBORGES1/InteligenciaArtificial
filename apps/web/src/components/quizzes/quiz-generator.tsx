import { Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useNotebooks } from '@/hooks/use-notebooks';
import { ApiError } from '@/services/api';
import {
  QUIZ_DIFFICULTY_LABEL,
  quizzesApi,
  type QuizDifficulty,
  type QuizSummaryDto,
} from '@/services/quizzes';
import { Button } from '../ui/button';
import { FormError } from '../ui/text-field';

const field = 'block h-10 rounded-xl border border-border bg-card px-3 text-fg';

/** Form that asks the API for a new quiz built from one notebook's sources. */
export function QuizGenerator({ onCreated }: { onCreated: (quiz: QuizSummaryDto) => void }) {
  const { notebooks } = useNotebooks();
  const [notebookId, setNotebookId] = useState('');
  const [count, setCount] = useState(10);
  const [difficulty, setDifficulty] = useState<QuizDifficulty>('mixed');
  const [topic, setTopic] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = notebookId || notebooks[0]?.id || '';

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      onCreated(
        await quizzesApi.generate(selected, {
          count,
          difficulty,
          ...(topic.trim() && { topic: topic.trim() }),
        }),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível gerar agora.');
    } finally {
      setBusy(false);
    }
  }

  if (notebooks.length === 0) {
    return (
      <p className="text-sm text-muted">Crie um caderno e adicione fontes para gerar simulados.</p>
    );
  }

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="flex flex-wrap items-end gap-3">
        <label className="min-w-48 flex-1 space-y-1 text-sm">
          <span className="text-muted">Caderno</span>
          <select
            className={`${field} w-full`}
            value={selected}
            onChange={(event) => setNotebookId(event.target.value)}
          >
            {notebooks.map((notebook) => (
              <option key={notebook.id} value={notebook.id}>
                {notebook.title}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted">Questões</span>
          <input
            type="number"
            min={3}
            max={30}
            className={`${field} w-24`}
            value={count}
            onChange={(event) =>
              setCount(Math.min(30, Math.max(3, Number(event.target.value) || 3)))
            }
          />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted">Dificuldade</span>
          <select
            className={field}
            value={difficulty}
            onChange={(event) => setDifficulty(event.target.value as QuizDifficulty)}
          >
            {(Object.keys(QUIZ_DIFFICULTY_LABEL) as QuizDifficulty[]).map((value) => (
              <option key={value} value={value}>
                {QUIZ_DIFFICULTY_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-40 flex-1 space-y-1 text-sm">
          <span className="text-muted">Tópico (opcional)</span>
          <input
            className={`${field} w-full`}
            value={topic}
            maxLength={200}
            onChange={(event) => setTopic(event.target.value)}
          />
        </label>
        <Button type="submit" disabled={busy}>
          <Sparkles /> {busy ? 'Gerando…' : 'Gerar simulado'}
        </Button>
      </div>
      {busy && (
        <p role="status" className="text-sm text-muted">
          Gerando o simulado com a IA. Isso pode levar alguns minutos.
        </p>
      )}
      {error && <FormError message={error} />}
    </form>
  );
}

import { ArrowLeft, Layers, Pencil, Sparkles, Trash2 } from 'lucide-react';
import { errorMessage } from '@/lib/errors';
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router';
import { notebookPath, ROUTES } from '@/components/layout/nav-items';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { Badge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card, SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useSources } from '@/hooks/use-sources';
import { useSourceSelection } from '@/hooks/use-source-selection';
import { SourceFilter } from '@/components/sources/source-filter';
import { useToast } from '@/hooks/use-toast';
import { formatLocation, plural } from '@/lib/format';
import { dueCards } from '@/lib/spaced-repetition';
import { searchableSources } from '@/services/sources';
import { DIFFICULTY_LABEL, studyApi, type Difficulty, type FlashcardDto } from '@/services/study';
import { NotFoundPage } from './not-found-page';

export function NotebookFlashcardsPage() {
  const { id = '' } = useParams();
  const { status, notebooks, errorMessage, reload } = useNotebooks();

  if (status === 'loading') return <PageSkeleton />;
  if (status === 'error') {
    return (
      <NotebooksLoadError
        message={errorMessage ?? 'Tente novamente em instantes.'}
        onRetry={reload}
      />
    );
  }
  const notebook = notebooks.find((item) => item.id === id);
  if (!notebook) return <NotFoundPage />;
  return <Deck key={notebook.id} notebookId={notebook.id} title={notebook.title} />;
}

function Deck({ notebookId, title }: { notebookId: string; title: string }) {
  const { showToast } = useToast();
  const sources = useSources(notebookId);
  const readySources = searchableSources(sources.sources);
  const selection = useSourceSelection(readySources);
  const [cards, setCards] = useState<FlashcardDto[] | null>(null);
  const [count, setCount] = useState(10);
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [studying, setStudying] = useState<'due' | 'all' | null>(null);

  useEffect(() => {
    let active = true;
    studyApi
      .listFlashcards(notebookId)
      .then((data) => active && setCards(data))
      .catch((err: unknown) => {
        if (!active) return;
        setCards([]);
        setError(errorMessage(err, 'Não foi possível carregar os flashcards.'));
      });
    return () => {
      active = false;
    };
  }, [notebookId]);

  async function generate() {
    setGenerating(true);
    setError(null);
    try {
      const created = await studyApi.generateFlashcards(notebookId, {
        count,
        ...(topic.trim() && { topic: topic.trim() }),
        ...(selection.selected.length > 0 && { sourceIds: selection.selected }),
      });
      setCards((current) => [...(current ?? []), ...created]);
      showToast({ title: `${plural(created.length, 'flashcard criado', 'flashcards criados')}` });
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível gerar agora.'));
    } finally {
      setGenerating(false);
    }
  }

  const replace = useCallback(
    (updated: FlashcardDto) =>
      setCards((current) =>
        (current ?? []).map((card) => (card.id === updated.id ? updated : card)),
      ),
    [],
  );

  async function remove(card: FlashcardDto) {
    try {
      await studyApi.removeFlashcard(card.id);
      setCards((current) => (current ?? []).filter((item) => item.id !== card.id));
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível excluir.'));
    }
  }

  return (
    <div className="space-y-6">
      <ButtonLink to={notebookPath(notebookId)} variant="ghost" size="sm" className="-ml-3">
        <ArrowLeft /> {title}
      </ButtonLink>
      <PageHeader
        title="Flashcards"
        description="Cartões gerados a partir das fontes deste caderno, com a origem de cada um."
        actions={
          cards && cards.length > 0 ? (
            studying ? (
              <Button onClick={() => setStudying(null)}>
                <Layers /> Ver lista
              </Button>
            ) : (
              <Button onClick={() => setStudying('due')}>
                <Layers /> Estudar ({dueCards(cards).length} para revisar)
              </Button>
            )
          ) : null
        }
      />

      <SectionCard titleId="gen-title" title="Gerar flashcards">
        <form
          className="flex flex-wrap items-end gap-3"
          onSubmit={(event) => {
            event.preventDefault();
            void generate();
          }}
        >
          <label className="space-y-1 text-sm">
            <span className="text-muted">Quantidade</span>
            <input
              type="number"
              min={3}
              max={30}
              value={count}
              onChange={(event) =>
                setCount(Math.min(30, Math.max(3, Number(event.target.value) || 3)))
              }
              className="block h-10 w-24 rounded-xl border border-border bg-card px-3 text-fg"
            />
          </label>
          <label className="min-w-48 flex-1 space-y-1 text-sm">
            <span className="text-muted">Tópico (opcional)</span>
            <input
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              maxLength={200}
              className="block h-10 w-full rounded-xl border border-border bg-card px-3 text-fg"
            />
          </label>
          <Button type="submit" disabled={generating}>
            <Sparkles /> {generating ? 'Gerando…' : 'Gerar'}
          </Button>
        </form>
        <div className="mt-3">
          <SourceFilter
            sources={readySources}
            selected={selection.selected}
            onToggle={selection.toggle}
          />
        </div>
        {generating && (
          <p role="status" className="mt-3 text-sm text-muted">
            Gerando os cartões com a IA. Isso pode levar alguns minutos.
          </p>
        )}
        {error && (
          <div className="mt-3">
            <FormError message={error} />
          </div>
        )}
      </SectionCard>

      {cards === null ? (
        <PageSkeleton />
      ) : cards.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Nenhum flashcard neste caderno"
          description="Gere cartões a partir das fontes processadas."
          action={
            <ButtonLink to={ROUTES.materials} variant="secondary">
              Ir para meus materiais
            </ButtonLink>
          }
        />
      ) : studying ? (
        <StudyMode
          key={studying}
          cards={cards}
          all={studying === 'all'}
          onReviewed={replace}
          onReviewAll={() => setStudying('all')}
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {cards.map((card) => (
            <CardItem
              key={card.id}
              card={card}
              onSaved={replace}
              onRemove={() => void remove(card)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}

function origin(card: FlashcardDto) {
  return card.references
    .map((ref) => {
      const location = formatLocation(ref);
      return location ? `${ref.sourceTitle} (${location})` : ref.sourceTitle;
    })
    .join('; ');
}

function CardItem({
  card,
  onSaved,
  onRemove,
}: {
  card: FlashcardDto;
  onSaved: (card: FlashcardDto) => void;
  onRemove: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const [front, setFront] = useState(card.front);
  const [back, setBack] = useState(card.back);
  const [error, setError] = useState<string | null>(null);

  async function save() {
    if (!front.trim() || !back.trim()) {
      setError('Preencha a frente e o verso.');
      return;
    }
    try {
      onSaved(await studyApi.updateFlashcard(card.id, { front: front.trim(), back: back.trim() }));
      setEditing(false);
      setError(null);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível salvar.'));
    }
  }

  return (
    <li>
      <Card className="flex h-full flex-col gap-3 p-4">
        {editing ? (
          <>
            <label className="space-y-1 text-sm">
              <span className="text-muted">Frente</span>
              <textarea
                value={front}
                onChange={(event) => setFront(event.target.value)}
                maxLength={2000}
                rows={2}
                className="block w-full rounded-xl border border-border bg-card p-2 text-fg"
              />
            </label>
            <label className="space-y-1 text-sm">
              <span className="text-muted">Verso</span>
              <textarea
                value={back}
                onChange={(event) => setBack(event.target.value)}
                maxLength={4000}
                rows={3}
                className="block w-full rounded-xl border border-border bg-card p-2 text-fg"
              />
            </label>
            {error && <FormError message={error} />}
            <div className="flex gap-2">
              <Button size="sm" onClick={() => void save()}>
                Salvar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="font-medium">{card.front}</p>
            <p className="text-sm text-muted">{card.back}</p>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-xs text-subtle">
                <Badge>{DIFFICULTY_LABEL[card.difficulty]}</Badge>
                {origin(card)}
              </span>
              <span className="flex gap-1">
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Editar cartão: ${card.front}`}
                  onClick={() => setEditing(true)}
                >
                  <Pencil />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  aria-label={`Excluir cartão: ${card.front}`}
                  onClick={onRemove}
                >
                  <Trash2 />
                </Button>
              </span>
            </div>
          </>
        )}
      </Card>
    </li>
  );
}

function StudyMode({
  cards,
  all,
  onReviewed,
  onReviewAll,
}: {
  cards: FlashcardDto[];
  all: boolean;
  onReviewed: (card: FlashcardDto) => void;
  onReviewAll: () => void;
}) {
  // Fixed when the session starts, so rating a card does not reshuffle the queue.
  const [queue] = useState(() => (all ? cards : dueCards(cards)));
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const card = queue[index];

  if (!card) {
    return (
      <EmptyState
        icon={Layers}
        title={queue.length === 0 ? 'Nada para revisar agora' : 'Revisão concluída'}
        description={
          queue.length === 0
            ? 'Todos os cartões estão em dia. Volte mais tarde ou revise tudo mesmo assim.'
            : 'Você passou por todos os cartões desta sessão.'
        }
        action={
          all ? (
            <Button onClick={() => setIndex(0)}>Recomeçar</Button>
          ) : (
            <Button variant="secondary" onClick={onReviewAll}>
              Revisar todos os cartões
            </Button>
          )
        }
      />
    );
  }

  async function rate(rating: Difficulty) {
    if (!card) return;
    try {
      onReviewed(await studyApi.reviewFlashcard(card.id, rating));
      setRevealed(false);
      setError(null);
      setIndex((value) => value + 1);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível registrar a revisão.'));
    }
  }

  return (
    <Card className="mx-auto flex max-w-xl flex-col gap-4 p-6" aria-label="Revisão de flashcards">
      <p className="text-sm text-muted" role="status">
        Cartão {index + 1} de {queue.length}
      </p>
      <p className="text-lg font-medium">{card.front}</p>
      {revealed ? (
        <>
          <p className="rounded-xl bg-elevated p-4">{card.back}</p>
          <p className="text-xs text-subtle">{origin(card)}</p>
          <div className="flex flex-wrap gap-2" role="group" aria-label="Como foi lembrar?">
            <Button variant="secondary" onClick={() => void rate('hard')}>
              Difícil
            </Button>
            <Button variant="secondary" onClick={() => void rate('medium')}>
              Médio
            </Button>
            <Button variant="secondary" onClick={() => void rate('easy')}>
              Fácil
            </Button>
          </div>
        </>
      ) : (
        <Button onClick={() => setRevealed(true)}>Mostrar resposta</Button>
      )}
      {error && <FormError message={error} />}
    </Card>
  );
}

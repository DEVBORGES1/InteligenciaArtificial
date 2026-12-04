import {
  CheckCheck,
  FileText,
  Layers,
  List,
  Pencil,
  Rotate3d,
  RotateCcw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useId, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { libraryPath, notebookPath } from '@/components/layout/nav-items';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink, IconButton } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookTile } from '@/components/ui/notebook-tile';
import { PageHeader } from '@/components/ui/page-header';
import { SegmentedControl } from '@/components/ui/segmented';
import { Skeleton } from '@/components/ui/skeleton';
import { FormError, SelectField, TextAreaField } from '@/components/ui/text-field';
import { useLayout } from '@/hooks/use-layout';
import { useToast } from '@/hooks/use-toast';
import { useRefreshAggregates, useWorkspaceData } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatLocation, plural } from '@/lib/format';
import { DIFFICULTY_LABEL, studyApi, type Difficulty, type FlashcardDto } from '@/services/study';
import type { FlashcardDeckSummary } from '@/types/domain';

type View = 'study' | 'list';
type Tally = Record<Difficulty, number>;

const EMPTY_TALLY: Tally = { easy: 0, medium: 0, hard: 0 };

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  easy: 'text-success',
  medium: 'text-warning',
  hard: 'text-primary-light',
};

const RATINGS: { value: Difficulty; key: string; className: string }[] = [
  {
    value: 'hard',
    key: '1',
    className: 'border-primary/30 bg-primary/8 text-primary-light hover:bg-primary/14',
  },
  {
    value: 'medium',
    key: '2',
    className: 'border-warning/28 bg-warning/7 text-warning hover:bg-warning/12',
  },
  {
    value: 'easy',
    key: '3',
    className: 'border-success/28 bg-success/7 text-success hover:bg-success/12',
  },
];

const isDue = (card: FlashcardDto, now = Date.now()) =>
  card.nextReviewAt === null || new Date(card.nextReviewAt).getTime() <= now;

const origin = (card: FlashcardDto) => {
  const ref = card.references[0];
  if (!ref) return 'Sem referência';
  const where = formatLocation(ref);
  return where ? `${ref.sourceTitle} · ${where}` : ref.sourceTitle;
};

const tallyLabel = (tally: Tally) =>
  `${tally.easy} fácil · ${tally.medium} médio · ${tally.hard} difícil`;

/** Flashcard decks (one per notebook): spaced review with flip cards, or the editable list. */
export function FlashcardsPage() {
  const workspace = useWorkspaceData();
  const { openGenerate } = useLayout();
  const [params, setParams] = useSearchParams();
  const [view, setView] = useState<View>('study');

  const decks = workspace.flashcardDecks.toSorted(
    (a, b) => b.dueCount - a.dueCount || a.notebookTitle.localeCompare(b.notebookTitle),
  );
  const requested = params.get('caderno');
  const deck = decks.find((item) => item.notebookId === requested) ?? decks[0] ?? null;

  const header = (
    <PageHeader
      title={
        <>
          Flashcards
          {workspace.isDemo && <DemoBadge />}
        </>
      }
      description="Cartões gerados a partir das fontes, com a origem de cada um."
      actions={
        <>
          {decks.length > 0 && (
            <SegmentedControl
              label="Modo de exibição"
              value={view}
              onChange={setView}
              options={[
                { value: 'study', label: 'Estudar', icon: Layers },
                { value: 'list', label: 'Lista', icon: List },
              ]}
            />
          )}
          <Button
            variant="secondary"
            onClick={() =>
              openGenerate({
                kind: 'flashcards',
                notebookId: deck?.notebookId,
                onCreated: (result) => {
                  if (result.kind !== 'flashcards') return;
                  const notebookId = result.cards[0]?.notebookId;
                  if (notebookId) setParams({ caderno: notebookId });
                },
              })
            }
          >
            <Sparkles /> Gerar flashcards
          </Button>
        </>
      }
    />
  );

  const loading = !workspace.isDemo && !workspace.aggregatesLoaded && workspace.status !== 'error';

  if (loading) {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <div
          className="grid gap-4 lg:grid-cols-[300px_1fr]"
          role="status"
          aria-label="Carregando baralhos"
        >
          <Skeleton className="h-60" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!deck) {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <EmptyState
          icon={Layers}
          title="Nenhum flashcard ainda"
          description={
            workspace.notebooks.length === 0
              ? 'Crie um caderno, adicione fontes e gere cartões de frente e verso a partir delas.'
              : 'Gere cartões a partir das fontes de um caderno. Cada cartão mostra de onde veio.'
          }
          action={
            workspace.notebooks.length === 0 ? (
              <ButtonLink to={libraryPath('cadernos')}>Ir para a biblioteca</ButtonLink>
            ) : (
              <Button onClick={() => openGenerate({ kind: 'flashcards' })}>
                <Sparkles /> Gerar flashcards
              </Button>
            )
          }
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-[18px]">
      {header}
      <div className="grid items-start gap-4 lg:grid-cols-[300px_1fr]">
        <DeckList
          decks={decks}
          selectedId={deck.notebookId}
          onSelect={(id) => setParams({ caderno: id }, { replace: true })}
        />
        {workspace.isDemo ? (
          <EmptyState
            compact
            icon={Layers}
            title="Baralho de exemplo"
            description="No modo demonstração os baralhos são fictícios. Desative o modo demonstração em Configurações para estudar os seus cartões."
          />
        ) : (
          <DeckDetail key={deck.notebookId} deck={deck} view={view} />
        )}
      </div>
    </div>
  );
}

function DeckList({
  decks,
  selectedId,
  onSelect,
}: {
  decks: FlashcardDeckSummary[];
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  return (
    <nav
      aria-label="Baralhos"
      className="flex flex-col gap-0.5 rounded-[14px] border border-[#262626] bg-inset p-1.5"
    >
      <p className="mx-2 my-1.5 font-mono text-[10px] tracking-[0.09em] text-[#777] uppercase">
        Baralhos
      </p>
      <ul className="flex flex-col gap-0.5 max-lg:max-h-[260px] max-lg:overflow-y-auto">
        {decks.map((deck) => {
          const active = deck.notebookId === selectedId;
          const pct = deck.cardCount ? Math.round((deck.reviewedCount / deck.cardCount) * 100) : 0;
          return (
            <li key={deck.notebookId}>
              <button
                type="button"
                aria-current={active || undefined}
                onClick={() => onSelect(deck.notebookId)}
                className={cn(
                  'flex w-full flex-col gap-[9px] rounded-[10px] border p-[11px] text-left hover:bg-raised',
                  active ? 'border-[#2e2e2e] bg-raised' : 'border-transparent',
                )}
              >
                <span className="flex w-full items-center gap-2.5">
                  <NotebookTile id={deck.notebookId} title={deck.notebookTitle} size="sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium">
                      {deck.notebookTitle}
                    </span>
                    <span className="block text-[11.5px] text-subtle">
                      {deck.reviewedCount} de {deck.cardCount} revisados
                    </span>
                  </span>
                </span>
                <span className="flex w-full items-center gap-2">
                  <span
                    className="h-1 flex-1 overflow-hidden rounded bg-[#262626]"
                    role="meter"
                    aria-label={`Revisados em ${deck.notebookTitle}`}
                    aria-valuenow={pct}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <span
                      className="block h-full rounded bg-dim transition-[width] duration-400"
                      style={{ width: `${pct}%` }}
                    />
                  </span>
                  <span
                    className={cn(
                      'rounded-[5px] px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap',
                      deck.dueCount
                        ? 'bg-primary/12 text-primary-light'
                        : 'bg-success/10 text-success',
                    )}
                  >
                    {deck.dueCount ? plural(deck.dueCount, 'pendente', 'pendentes') : 'Em dia'}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function DeckDetail({ deck, view }: { deck: FlashcardDeckSummary; view: View }) {
  const [cards, setCards] = useState<FlashcardDto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    studyApi
      .listFlashcards(deck.notebookId)
      .then((data) => active && setCards(data))
      .catch(
        (err: unknown) =>
          active && setLoadError(errorMessage(err, 'Não foi possível carregar os flashcards.')),
      );
    return () => {
      active = false;
    };
  }, [deck.notebookId]);

  const replace = useCallback(
    (updated: FlashcardDto) =>
      setCards((current) =>
        (current ?? []).map((card) => (card.id === updated.id ? updated : card)),
      ),
    [],
  );
  const drop = useCallback(
    (id: string) => setCards((current) => (current ?? []).filter((card) => card.id !== id)),
    [],
  );

  if (loadError) return <FormError message={loadError} />;
  if (!cards) {
    return (
      <div
        className="mx-auto flex w-full max-w-[680px] flex-col gap-4"
        role="status"
        aria-label="Carregando cartões"
      >
        <Skeleton className="h-5 w-1/3" />
        <Skeleton className="h-80" />
      </div>
    );
  }
  if (cards.length === 0) {
    return (
      <EmptyState
        compact
        icon={Layers}
        title="Este baralho está vazio"
        description="Gere novos cartões a partir das fontes do caderno."
        action={
          <ButtonLink to={notebookPath(deck.notebookId)} variant="secondary" size="sm">
            Abrir caderno
          </ButtonLink>
        }
      />
    );
  }
  return view === 'study' ? (
    <StudySession deck={deck} cards={cards} onReviewed={replace} />
  ) : (
    <CardList cards={cards} onUpdated={replace} onRemoved={drop} />
  );
}

function StudySession({
  deck,
  cards,
  onReviewed,
}: {
  deck: FlashcardDeckSummary;
  cards: FlashcardDto[];
  onReviewed: (card: FlashcardDto) => void;
}) {
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  // The queue is fixed when the session starts: rating a card must not reshuffle it.
  const [queue, setQueue] = useState<FlashcardDto[]>(() => {
    const due = cards.filter((card) => isDue(card));
    return due;
  });
  const [position, setPosition] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [tally, setTally] = useState<Tally>(EMPTY_TALLY);
  const [allMode, setAllMode] = useState(false);

  const finished = position >= queue.length;
  const card = finished ? null : queue[position]!;

  const restart = useCallback(
    (all: boolean) => {
      setQueue(all ? cards : cards.filter((item) => isDue(item)));
      setAllMode(all);
      setPosition(0);
      setFlipped(false);
      setTally(EMPTY_TALLY);
    },
    [cards],
  );

  const rate = useCallback(
    (rating: Difficulty) => {
      if (!card || !flipped) return;
      setTally((current) => ({ ...current, [rating]: current[rating] + 1 }));
      setFlipped(false);
      setPosition((current) => current + 1);
      const last = position + 1 >= queue.length;
      studyApi
        .reviewFlashcard(card.id, rating)
        .then((updated) => {
          onReviewed(updated);
          if (last) refreshAggregates();
        })
        .catch((err: unknown) =>
          showToast({
            title: 'Avaliação não salva',
            description: errorMessage(err, 'Tente novamente em instantes.'),
            variant: 'error',
          }),
        );
    },
    [card, flipped, position, queue.length, onReviewed, refreshAggregates, showToast],
  );

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      if (
        target?.closest('input, textarea, select, [contenteditable="true"], dialog[open]') ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }
      if (!card) return;
      if (event.key === ' ' && !flipped) {
        event.preventDefault();
        setFlipped(true);
      } else if (flipped && ['1', '2', '3'].includes(event.key)) {
        event.preventDefault();
        rate(RATINGS[Number(event.key) - 1]!.value);
      }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [card, flipped, rate]);

  if (finished) {
    const nothingDue = queue.length === 0;
    return (
      <div className="mx-auto flex w-full max-w-[560px] animate-slide-up flex-col items-center gap-3 rounded-[18px] border border-dashed border-border-strong px-6 py-11 text-center">
        <span className="flex size-12 items-center justify-center rounded-[14px] border border-success/25 bg-success/8 text-success">
          <CheckCheck className="size-[22px]" aria-hidden />
        </span>
        <h2 className="text-[19px] font-semibold tracking-[-0.02em]">
          {nothingDue ? 'Tudo em dia por aqui' : 'Revisão concluída'}
        </h2>
        <p className="text-[13.5px] text-muted">
          {nothingDue
            ? `Nenhum cartão de ${deck.notebookTitle} precisa de revisão agora.`
            : allMode
              ? `Você revisou os ${plural(queue.length, 'cartão', 'cartões')} de ${deck.notebookTitle}.`
              : `Você passou por todos os cartões pendentes de ${deck.notebookTitle}.`}
        </p>
        {!nothingDue && <p className="text-xs text-[#777]">Nesta sessão: {tallyLabel(tally)}</p>}
        <div className="mt-1.5 flex flex-wrap justify-center gap-2">
          <Button variant="secondary" onClick={() => restart(true)}>
            <RotateCcw /> Revisar todos os cartões
          </Button>
          <ButtonLink to={notebookPath(deck.notebookId)} variant="ghost">
            Abrir caderno
          </ButtonLink>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="truncate text-[13px] text-dim">{deck.notebookTitle}</span>
        <span className="font-mono text-[11.5px] whitespace-nowrap text-subtle" aria-live="polite">
          Cartão {position + 1} de {queue.length}
        </span>
      </div>
      <div className="flex gap-[3px]" aria-hidden>
        {queue.map((item, index) => (
          <span
            key={item.id}
            className={cn(
              'h-1 flex-1 rounded-sm transition-colors duration-300',
              index < position ? 'bg-dim' : index === position ? 'bg-primary' : 'bg-border-input',
            )}
          />
        ))}
      </div>

      <div className="perspective-[1400px]">
        <button
          type="button"
          onClick={() => setFlipped((value) => !value)}
          aria-label={flipped ? 'Mostrar pergunta' : 'Mostrar resposta'}
          className="relative block h-[320px] w-full text-left transition-transform duration-500 ease-out-soft transform-3d"
          style={{ transform: `rotateY(${flipped ? 180 : 0}deg)` }}
        >
          <span
            aria-hidden={flipped}
            className="backface-hidden absolute inset-0 flex flex-col rounded-[18px] border border-[#2c2c2c] bg-[#181818] p-[22px] shadow-[0_20px_50px_rgba(0,0,0,.35)]"
          >
            <span className="flex items-center justify-between">
              <span className="font-mono text-[10.5px] tracking-[0.09em] text-[#777] uppercase">
                Pergunta
              </span>
              <span
                className={cn(
                  'rounded-md border border-[#2e2e2e] px-[7px] py-0.5 font-mono text-[10.5px]',
                  card!.reviewCount ? DIFFICULTY_COLOR[card!.difficulty] : 'text-[#a1a1a1]',
                )}
              >
                {card!.reviewCount ? DIFFICULTY_LABEL[card!.difficulty] : 'Novo'}
              </span>
            </span>
            <span className="flex flex-1 items-center justify-center px-3 text-center text-lg leading-[1.35] font-medium tracking-[-0.015em] text-balance sm:text-[22px]">
              {card!.front}
            </span>
            <span className="flex items-center justify-center gap-1.5 text-center text-[11.5px] text-faint">
              <Rotate3d className="size-[13px]" aria-hidden />
              Clique ou pressione espaço para virar
            </span>
          </span>
          <span
            aria-hidden={!flipped}
            className="backface-hidden absolute inset-0 flex rotate-y-180 flex-col gap-3.5 rounded-[18px] border border-[#333] bg-raised p-[22px] shadow-[0_20px_50px_rgba(0,0,0,.35)]"
          >
            <span className="font-mono text-[10.5px] tracking-[0.09em] text-primary uppercase">
              Resposta
            </span>
            <span className="flex flex-1 items-center overflow-y-auto text-[15px] leading-[1.55] text-[#e5e5e5] text-pretty sm:text-[17px]">
              {card!.back}
            </span>
            <span className="flex items-center gap-1.5 border-t border-border-input pt-3 text-[11.5px] text-subtle">
              <FileText className="size-3 shrink-0" aria-hidden />
              <span className="truncate">{origin(card!)}</span>
            </span>
          </span>
        </button>
      </div>

      {!flipped ? (
        <button
          type="button"
          onClick={() => setFlipped(true)}
          className="flex h-11 items-center justify-center gap-2.5 rounded-xl border border-border-strong bg-raised text-sm font-medium hover:bg-raised-hover"
        >
          Mostrar resposta
          <kbd className="rounded-[5px] border border-border-hover px-1.5 py-0.5 font-mono text-[10.5px] text-subtle">
            Espaço
          </kbd>
        </button>
      ) : (
        <div
          className="grid animate-slide-up grid-cols-3 gap-2"
          role="group"
          aria-label="Como foi lembrar?"
        >
          {RATINGS.map((rating) => (
            <button
              key={rating.value}
              type="button"
              onClick={() => rate(rating.value)}
              className={cn(
                'flex h-[46px] items-center justify-center gap-2 rounded-xl border text-[13.5px] font-medium transition-transform active:scale-[.97]',
                rating.className,
              )}
            >
              {DIFFICULTY_LABEL[rating.value]}
              <kbd className="rounded-[5px] border border-current/30 px-1.5 py-px font-mono text-[10.5px] opacity-80 max-sm:hidden">
                {rating.key}
              </kbd>
            </button>
          ))}
        </div>
      )}
      <p className="text-center text-xs text-[#777]">Nesta sessão: {tallyLabel(tally)}</p>
    </div>
  );
}

function CardList({
  cards,
  onUpdated,
  onRemoved,
}: {
  cards: FlashcardDto[];
  onUpdated: (card: FlashcardDto) => void;
  onRemoved: (id: string) => void;
}) {
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  const [editing, setEditing] = useState<FlashcardDto | null>(null);
  const [deleting, setDeleting] = useState<FlashcardDto | null>(null);

  return (
    <>
      <ul
        className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-3"
        aria-label="Cartões"
      >
        {cards.map((card) => (
          <li
            key={card.id}
            className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-card p-4"
          >
            <p className="text-sm leading-[1.4] font-medium">{card.front}</p>
            <p className="flex-1 text-[13px] leading-normal text-muted">{card.back}</p>
            <div className="flex items-center gap-2 border-t border-line pt-2.5">
              <span
                className={cn(
                  'rounded-[5px] border border-[#2e2e2e] px-1.5 py-0.5 font-mono text-[10px]',
                  card.reviewCount ? DIFFICULTY_COLOR[card.difficulty] : 'text-[#a1a1a1]',
                )}
              >
                {card.reviewCount ? DIFFICULTY_LABEL[card.difficulty] : 'Novo'}
              </span>
              <span className="min-w-0 flex-1 truncate text-[11px] text-[#777]">
                {origin(card)}
              </span>
              <IconButton
                label={`Editar cartão: ${card.front}`}
                size="icon-sm"
                onClick={() => setEditing(card)}
              >
                <Pencil />
              </IconButton>
              <IconButton
                label={`Excluir cartão: ${card.front}`}
                tone="danger"
                size="icon-sm"
                onClick={() => setDeleting(card)}
              >
                <Trash2 />
              </IconButton>
            </div>
          </li>
        ))}
      </ul>
      <EditCardDialog
        key={editing?.id ?? 'none'}
        card={editing}
        onClose={() => setEditing(null)}
        onSaved={(card) => {
          onUpdated(card);
          showToast({ title: 'Cartão atualizado', variant: 'success' });
        }}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Excluir cartão?"
        description="O cartão será removido do baralho. Esta ação não pode ser desfeita."
        confirmLabel="Excluir cartão"
        icon={Trash2}
        onConfirm={async () => {
          await studyApi.removeFlashcard(deleting!.id);
          onRemoved(deleting!.id);
          refreshAggregates();
          showToast({ title: 'Cartão excluído', variant: 'success' });
        }}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}

function EditCardDialog({
  card,
  onClose,
  onSaved,
}: {
  card: FlashcardDto | null;
  onClose: () => void;
  onSaved: (card: FlashcardDto) => void;
}) {
  const formId = useId();
  const [front, setFront] = useState(card?.front ?? '');
  const [back, setBack] = useState(card?.back ?? '');
  const [difficulty, setDifficulty] = useState<Difficulty>(card?.difficulty ?? 'medium');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!card) return;
    if (!front.trim() || !back.trim()) {
      setError('Preencha a frente e o verso do cartão.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const updated = await studyApi.updateFlashcard(card.id, {
        front: front.trim(),
        back: back.trim(),
        difficulty,
      });
      onSaved(updated);
      onClose();
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível salvar o cartão.'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog
      open={card !== null}
      onClose={onClose}
      title="Editar cartão"
      description="Ajuste a frente e o verso do flashcard."
      icon={Pencil}
      size="lg"
      footer={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={saving}>
            {saving ? 'Salvando…' : 'Salvar'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="flex flex-col gap-3.5">
        <TextAreaField
          label="Frente"
          value={front}
          maxLength={2000}
          rows={2}
          onChange={(event) => setFront(event.target.value)}
        />
        <TextAreaField
          label="Verso"
          value={back}
          maxLength={4000}
          rows={4}
          onChange={(event) => setBack(event.target.value)}
        />
        <SelectField
          label="Dificuldade"
          value={difficulty}
          onChange={(event) => setDifficulty(event.target.value as Difficulty)}
        >
          {(Object.keys(DIFFICULTY_LABEL) as Difficulty[]).map((item) => (
            <option key={item} value={item}>
              {DIFFICULTY_LABEL[item]}
            </option>
          ))}
        </SelectField>
        <FormError message={error} />
      </form>
    </Dialog>
  );
}

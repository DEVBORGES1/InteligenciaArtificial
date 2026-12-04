import { Layers } from 'lucide-react';
import { notebookFlashcardsPath, ROUTES } from '@/components/layout/nav-items';
import { DemoBadge } from '@/components/ui/badge';
import { ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Meter } from '@/components/ui/meter';
import { PageHeader } from '@/components/ui/page-header';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { formatRelativeTime, plural } from '@/lib/format';

export function FlashcardsPage() {
  const workspace = useWorkspaceData();
  const decks = workspace.flashcardDecks;
  const { notebooks } = useNotebooks();
  // Real mode: each notebook has its own deck, opened on the notebook's flashcards page.
  const realDecks = !workspace.isDemo && notebooks.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            Flashcards {workspace.isDemo && <DemoBadge />}
          </span>
        }
        description="Revise conceitos-chave com cartões gerados a partir dos seus materiais."
      />

      {realDecks ? (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {notebooks.map((notebook) => (
            <li key={notebook.id}>
              <Card className="flex h-full flex-col gap-4 p-5">
                <h2 className="truncate font-semibold">{notebook.title}</h2>
                <ButtonLink
                  to={notebookFlashcardsPath(notebook.id)}
                  variant="secondary"
                  className="mt-auto"
                >
                  <Layers /> Abrir flashcards
                </ButtonLink>
              </Card>
            </li>
          ))}
        </ul>
      ) : decks.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="Nenhum flashcard criado"
          description="Gere flashcards automaticamente a partir das fontes de um caderno."
          action={
            <ButtonLink to={ROUTES.materials} variant="secondary">
              Ir para meus materiais
            </ButtonLink>
          }
        />
      ) : (
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {decks.map((deck) => {
            const progress = deck.cardCount === 0 ? 0 : deck.reviewedCount / deck.cardCount;
            return (
              <li key={deck.notebookId}>
                <Card className="flex h-full flex-col gap-4 p-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate font-semibold">{deck.notebookTitle}</h2>
                      <p className="text-sm text-muted">
                        {plural(deck.cardCount, 'cartão', 'cartões')}
                      </p>
                    </div>
                    <span
                      className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-subtle text-primary-light"
                      aria-hidden
                    >
                      <Layers className="size-5" />
                    </span>
                  </div>
                  <div className="mt-auto space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-muted">Revisados</span>
                      <span className="font-medium tabular-nums">
                        {deck.reviewedCount}/{deck.cardCount}
                      </span>
                    </div>
                    <Meter value={progress} label={`Cartões revisados de ${deck.notebookTitle}`} />
                    <p className="text-xs text-subtle">
                      {deck.lastReviewedAt
                        ? `Última revisão ${formatRelativeTime(deck.lastReviewedAt)}`
                        : 'Ainda não revisado'}
                    </p>
                  </div>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

import { ArrowLeft, Bot } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router';
import { notebookPath } from '@/components/layout/nav-items';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { ChatView } from '@/components/tutor/chat-view';
import { ConversationList } from '@/components/tutor/conversation-list';
import { Button, ButtonLink } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useSources } from '@/hooks/use-sources';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { ApiError } from '@/services/api';
import { searchableSources } from '@/services/sources';
import { tutorApi, type ConversationDto, type TutorMode } from '@/services/tutor';
import { NotFoundPage } from './not-found-page';

export function TutorPage() {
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
  return <TutorWorkspace key={notebook.id} notebookId={notebook.id} title={notebook.title} />;
}

const byRecent = (a: ConversationDto, b: ConversationDto) => b.updatedAt.localeCompare(a.updatedAt);

function TutorWorkspace({ notebookId, title }: { notebookId: string; title: string }) {
  const { showToast } = useToast();
  const sources = useSources(notebookId);
  const [searchParams, setSearchParams] = useSearchParams();
  const selectedId = searchParams.get('c');
  const [conversations, setConversations] = useState<ConversationDto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [toDelete, setToDelete] = useState<ConversationDto | null>(null);

  useEffect(() => {
    let active = true;
    tutorApi
      .list(notebookId)
      .then((data) => active && setConversations(data))
      .catch(
        (err: unknown) =>
          active &&
          setLoadError(
            err instanceof ApiError ? err.message : 'Não foi possível carregar as conversas.',
          ),
      );
    return () => {
      active = false;
    };
  }, [notebookId]);

  const select = useCallback(
    (id: string | null) => setSearchParams(id ? { c: id } : {}, { replace: false }),
    [setSearchParams],
  );

  async function create(mode: TutorMode) {
    setCreating(true);
    try {
      const created = await tutorApi.create(notebookId, mode);
      setConversations((current) => [created, ...(current ?? [])]);
      select(created.id);
    } catch (err) {
      showToast({
        title: 'Não foi possível criar a conversa',
        description: err instanceof ApiError ? err.message : undefined,
        variant: 'error',
      });
    } finally {
      setCreating(false);
    }
  }

  const onAnswered = useCallback((updated: ConversationDto) => {
    setConversations((current) =>
      (current ?? []).map((item) => (item.id === updated.id ? updated : item)).toSorted(byRecent),
    );
  }, []);

  const selected = conversations?.find((item) => item.id === selectedId) ?? null;
  const searchable = searchableSources(sources.sources);

  return (
    <div className="space-y-6">
      <ButtonLink to={notebookPath(notebookId)} variant="ghost" size="sm" className="-ml-3">
        <ArrowLeft /> {title}
      </ButtonLink>
      <PageHeader
        title="Tutor de IA"
        description="Pergunte sobre os materiais deste caderno. Cada resposta cita as fontes usadas."
      />

      {loadError ? (
        <FormError message={loadError} />
      ) : conversations === null || sources.status === 'loading' ? (
        <Skeleton className="h-96 w-full rounded-(--radius-card)" />
      ) : searchable.length === 0 ? (
        <EmptyState
          icon={Bot}
          title="O tutor ainda não tem o que ler"
          description="Adicione fontes ao caderno e aguarde o processamento para conversar sobre elas."
          action={
            <ButtonLink to={notebookPath(notebookId)} variant="secondary">
              Adicionar fontes
            </ButtonLink>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[18rem_minmax(0,1fr)]">
          <Card className={cn('h-fit p-4', selected && 'hidden lg:block')}>
            <ConversationList
              conversations={conversations}
              selectedId={selectedId}
              creating={creating}
              onSelect={select}
              onCreate={create}
              onDelete={setToDelete}
            />
          </Card>
          <Card className={cn('min-w-0 p-4 sm:p-5', !selected && 'hidden lg:block')}>
            {selected ? (
              <>
                <Button
                  variant="ghost"
                  size="sm"
                  className="-ml-2 mb-2 lg:hidden"
                  onClick={() => select(null)}
                >
                  <ArrowLeft /> Conversas
                </Button>
                <ChatView
                  key={selected.id}
                  conversation={selected}
                  sources={searchable}
                  onAnswered={onAnswered}
                />
              </>
            ) : (
              <EmptyState
                icon={Bot}
                title="Escolha ou comece uma conversa"
                description="No modo Chat as respostas são diretas; no modo Professor, o tutor explica passo a passo e propõe uma pergunta para você praticar."
              />
            )}
          </Card>
        </div>
      )}

      <DeleteConversationDialog
        key={toDelete?.id ?? 'none'}
        conversation={toDelete}
        onClose={() => setToDelete(null)}
        onDeleted={(id) => {
          setConversations((current) => (current ?? []).filter((item) => item.id !== id));
          if (id === selectedId) select(null);
        }}
      />
    </div>
  );
}

function DeleteConversationDialog({
  conversation,
  onClose,
  onDeleted,
}: {
  conversation: ConversationDto | null;
  onClose: () => void;
  onDeleted: (id: string) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  async function handleDelete() {
    if (!conversation) return;
    setDeleting(true);
    try {
      await tutorApi.remove(conversation.id);
      onDeleted(conversation.id);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Não foi possível excluir a conversa.');
      setDeleting(false);
    }
  }

  return (
    <Dialog
      open={conversation !== null}
      onClose={onClose}
      title="Excluir conversa?"
      description="As perguntas e respostas desta conversa serão excluídas."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={deleting}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? 'Excluindo…' : 'Excluir conversa'}
          </Button>
        </>
      }
    >
      <FormError message={error} />
    </Dialog>
  );
}

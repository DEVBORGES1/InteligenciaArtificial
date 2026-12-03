import { ArrowLeft, Bot, FileStack, Layers, Pencil, Trash2 } from 'lucide-react';
import { useParams } from 'react-router';
import { notebookFlashcardsPath, ROUTES, tutorPath } from '@/components/layout/nav-items';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { NotebookSearch } from '@/components/search/notebook-search';
import { SourceList } from '@/components/sources/source-list';
import { StudyMaterials } from '@/components/study/study-materials';
import { SourceUploader } from '@/components/sources/source-uploader';
import { Button, ButtonLink } from '@/components/ui/button';
import { SectionCard } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { useLayout } from '@/hooks/use-layout';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useSources } from '@/hooks/use-sources';
import { plural } from '@/lib/format';
import { isInProgress } from '@/services/sources';
import type { NotebookSummary } from '@/types/domain';
import { NotFoundPage } from './not-found-page';

export function NotebookPage() {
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

  const summary: NotebookSummary = {
    id: notebook.id,
    title: notebook.title,
    description: notebook.description,
    sourceCount: notebook.sourceCount,
    sourceTypes: [],
    updatedAt: notebook.updatedAt,
  };
  // Keyed by id: switching notebooks starts a fresh sources state.
  return <NotebookDetail key={notebook.id} notebook={summary} />;
}

function NotebookDetail({ notebook }: { notebook: NotebookSummary }) {
  const { openEditNotebook, openDeleteNotebook } = useLayout();
  const sources = useSources(notebook.id);
  const processing = sources.sources.filter(isInProgress).length;

  return (
    <div className="space-y-6">
      <ButtonLink to={ROUTES.materials} variant="ghost" size="sm" className="-ml-3">
        <ArrowLeft /> Meus materiais
      </ButtonLink>

      <PageHeader
        title={notebook.title}
        description={notebook.description ?? 'Sem descrição.'}
        actions={
          <>
            <ButtonLink to={tutorPath(notebook.id)}>
              <Bot /> Abrir tutor
            </ButtonLink>
            <ButtonLink to={notebookFlashcardsPath(notebook.id)} variant="secondary">
              <Layers /> Flashcards
            </ButtonLink>
            <Button variant="secondary" onClick={() => openEditNotebook(notebook)}>
              <Pencil /> Editar
            </Button>
            <Button variant="danger" onClick={() => openDeleteNotebook(notebook)}>
              <Trash2 /> Excluir
            </Button>
          </>
        }
      />

      <SectionCard
        className="min-w-0"
        titleId="search-title"
        title="Buscar nos materiais"
        description="Encontre trechos pelo significado, não só pelas palavras exatas."
      >
        {sources.status === 'ready' ? (
          <NotebookSearch notebookId={notebook.id} sources={sources.sources} />
        ) : (
          <Skeleton className="h-10 w-full" />
        )}
      </SectionCard>

      <SectionCard
        className="min-w-0"
        titleId="materials-title"
        title="Materiais de estudo"
        description="Resumos, guias e glossários gerados só com o que está nas suas fontes."
      >
        <StudyMaterials
          notebookId={notebook.id}
          hasReadySources={sources.sources.some((source) => source.status === 'ready')}
        />
      </SectionCard>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-5">
        <SectionCard
          className="min-w-0 xl:col-span-3"
          titleId="sources-title"
          title="Fontes"
          description={
            sources.status === 'ready'
              ? `${plural(sources.sources.length, 'fonte', 'fontes')}${
                  processing
                    ? ` · ${plural(processing, 'em processamento', 'em processamento')}`
                    : ''
                }`
              : undefined
          }
        >
          {sources.status === 'loading' ? (
            <div className="space-y-3" role="status" aria-label="Carregando fontes">
              <Skeleton className="h-16 w-full" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : sources.status === 'error' ? (
            <EmptyState
              compact
              icon={FileStack}
              title="Não foi possível carregar as fontes"
              description={sources.errorMessage ?? undefined}
              action={
                <Button variant="secondary" onClick={sources.reload}>
                  Tentar novamente
                </Button>
              }
            />
          ) : sources.sources.length === 0 ? (
            <EmptyState
              icon={FileStack}
              title="Nenhuma fonte neste caderno"
              description="Envie PDFs, DOCX, PPTX, TXT ou Markdown, ou importe uma página da web."
            />
          ) : (
            <SourceList sources={sources.sources} actions={sources} />
          )}
        </SectionCard>

        <SectionCard
          className="min-w-0 xl:col-span-2"
          titleId="add-sources-title"
          title="Adicionar fontes"
        >
          <SourceUploader onUpload={sources.upload} onAddUrl={sources.addUrl} />
        </SectionCard>
      </div>
    </div>
  );
}

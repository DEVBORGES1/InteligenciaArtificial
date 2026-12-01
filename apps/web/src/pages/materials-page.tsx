import { FolderPlus, Library, SearchX, Upload } from 'lucide-react';
import { useSearchParams } from 'react-router';
import { NotebookCard } from '@/components/notebooks/notebook-card';
import { DemoBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { SearchInput } from '@/components/ui/search-input';
import { useLayout } from '@/hooks/use-layout';
import { useToast } from '@/hooks/use-toast';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { plural } from '@/lib/format';
import { filterNotebooks } from '@/lib/workspace';

export function MaterialsPage() {
  const { openAddMaterial } = useLayout();
  const { showToast } = useToast();
  const workspace = useWorkspaceData();
  const [searchParams, setSearchParams] = useSearchParams();
  const query = searchParams.get('q') ?? '';
  const notebooks = filterNotebooks(workspace.notebooks, query);

  function updateQuery(value: string) {
    setSearchParams(value ? { q: value } : {}, { replace: true });
  }

  function handleNewNotebook() {
    showToast({
      title: 'Criação de cadernos em breve',
      description: 'Os cadernos serão salvos assim que o banco de dados estiver conectado.',
      variant: 'info',
    });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="flex items-center gap-3">
            Meus materiais {workspace.isDemo && <DemoBadge />}
          </span>
        }
        description="Organize suas fontes de estudo em cadernos."
        actions={
          <>
            <Button variant="secondary" onClick={handleNewNotebook}>
              <FolderPlus /> Novo caderno
            </Button>
            <Button onClick={openAddMaterial}>
              <Upload /> Adicionar material
            </Button>
          </>
        }
      />

      {workspace.notebooks.length === 0 ? (
        <EmptyState
          icon={Library}
          title="Sua biblioteca está vazia"
          description="Cadernos reúnem PDFs, DOCX, PPTX, TXT, Markdown e páginas da web sobre um mesmo assunto."
          action={
            <Button onClick={openAddMaterial}>
              <Upload /> Adicionar material
            </Button>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <label htmlFor="materials-search" className="sr-only">
              Filtrar cadernos
            </label>
            <SearchInput
              id="materials-search"
              className="sm:w-80"
              placeholder="Filtrar cadernos…"
              value={query}
              onChange={(event) => updateQuery(event.target.value)}
            />
            <p className="text-sm text-muted" aria-live="polite">
              {plural(notebooks.length, 'caderno', 'cadernos')}
            </p>
          </div>

          {notebooks.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nenhum caderno encontrado"
              description={`Nenhum resultado para “${query}”.`}
              action={
                <Button variant="secondary" onClick={() => updateQuery('')}>
                  Limpar filtro
                </Button>
              }
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {notebooks.map((notebook) => (
                <NotebookCard key={notebook.id} notebook={notebook} />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

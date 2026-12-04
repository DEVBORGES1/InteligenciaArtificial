import { FileText, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { formatRelativeTime, plural } from '@/lib/format';
import { SOURCE_TYPE_LABEL } from '@/lib/labels';
import type { NotebookSummary } from '@/types/domain';
import { notebookPath } from '../layout/nav-items';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Card } from '../ui/card';

export function NotebookCard({
  notebook,
  onEdit,
  onDelete,
}: {
  notebook: NotebookSummary;
  /** Edit/delete actions are only shown for real (non-demo) notebooks. */
  onEdit?: (notebook: NotebookSummary) => void;
  onDelete?: (notebook: NotebookSummary) => void;
}) {
  return (
    <Card className="group flex h-full flex-col p-5 transition-colors hover:border-border-strong hover:bg-card-hover">
      <article className="flex h-full flex-col" aria-label={notebook.title}>
        <div className="flex items-start gap-3">
          <span
            className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/30 bg-primary-subtle text-primary-light"
            aria-hidden
          >
            <FileText className="size-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate font-semibold">
              {onEdit || onDelete ? (
                // Real notebooks open their page; demo cards are not navigable.
                <Link
                  to={notebookPath(notebook.id)}
                  className="rounded hover:text-primary-light hover:underline"
                >
                  {notebook.title}
                </Link>
              ) : (
                notebook.title
              )}
            </h3>
            <p className="text-xs text-subtle">
              Atualizado {formatRelativeTime(notebook.updatedAt)}
            </p>
          </div>
          {(onEdit || onDelete) && (
            <div className="-mt-1 -mr-2 flex shrink-0">
              {onEdit && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8"
                  onClick={() => onEdit(notebook)}
                  aria-label={`Editar ${notebook.title}`}
                >
                  <Pencil />
                </Button>
              )}
              {onDelete && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 hover:text-primary-light"
                  onClick={() => onDelete(notebook)}
                  aria-label={`Excluir ${notebook.title}`}
                >
                  <Trash2 />
                </Button>
              )}
            </div>
          )}
        </div>

        <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted">
          {notebook.description ?? 'Sem descrição.'}
        </p>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
          <span className="text-sm text-muted">
            {plural(notebook.sourceCount, 'fonte', 'fontes')}
          </span>
          <div className="flex flex-wrap gap-1">
            {notebook.sourceTypes.map((type) => (
              <Badge key={type}>{SOURCE_TYPE_LABEL[type]}</Badge>
            ))}
          </div>
        </div>
      </article>
    </Card>
  );
}

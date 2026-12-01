import { FileText } from 'lucide-react';
import { formatRelativeTime, plural } from '@/lib/format';
import { SOURCE_TYPE_LABEL } from '@/lib/labels';
import type { NotebookSummary } from '@/types/domain';
import { Badge } from '../ui/badge';
import { Card } from '../ui/card';

export function NotebookCard({ notebook }: { notebook: NotebookSummary }) {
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
          <div className="min-w-0">
            <h3 className="truncate font-semibold">{notebook.title}</h3>
            <p className="text-xs text-subtle">
              Atualizado {formatRelativeTime(notebook.updatedAt)}
            </p>
          </div>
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

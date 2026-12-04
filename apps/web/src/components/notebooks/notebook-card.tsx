import { Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { formatRelativeTime, plural } from '@/lib/format';
import type { NotebookSummary } from '@/types/domain';
import { notebookPath } from '../layout/nav-items';
import { IconButton } from '../ui/button';
import { NotebookTile } from '../ui/notebook-tile';
import { TypeTags } from './type-tags';

interface NotebookActions {
  /** Edit/delete are only offered for real (non-demo) notebooks. */
  onEdit?: (notebook: NotebookSummary) => void;
  onDelete?: (notebook: NotebookSummary) => void;
}

function Actions({ notebook, onEdit, onDelete }: { notebook: NotebookSummary } & NotebookActions) {
  if (!onEdit && !onDelete) return null;
  return (
    <div className="relative z-10 flex shrink-0 gap-0.5">
      {onEdit && (
        <IconButton label={`Editar ${notebook.title}`} onClick={() => onEdit(notebook)}>
          <Pencil />
        </IconButton>
      )}
      {onDelete && (
        <IconButton
          label={`Excluir ${notebook.title}`}
          tone="danger"
          onClick={() => onDelete(notebook)}
        >
          <Trash2 />
        </IconButton>
      )}
    </div>
  );
}

/** Title that opens the notebook; its ::after covers the card so the whole card is clickable. */
function TitleLink({ notebook, navigable }: { notebook: NotebookSummary; navigable: boolean }) {
  if (!navigable) return <>{notebook.title}</>;
  return (
    <Link
      to={notebookPath(notebook.id)}
      className="after:absolute after:inset-0 after:rounded-[14px] focus-visible:outline-none after:focus-visible:outline-2 after:focus-visible:outline-primary-light"
    >
      {notebook.title}
    </Link>
  );
}

export function NotebookCard({
  notebook,
  onEdit,
  onDelete,
}: { notebook: NotebookSummary } & NotebookActions) {
  const navigable = Boolean(onEdit || onDelete);
  return (
    <article
      aria-label={notebook.title}
      className={cn(
        'relative flex min-h-[190px] flex-col gap-3 rounded-[14px] border border-border bg-card p-4 transition-[border-color,background-color,transform]',
        navigable && 'hover:-translate-y-px hover:border-border-hover hover:bg-card-hover',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <NotebookTile id={notebook.id} title={notebook.title} />
        <div className="-mt-1 -mr-1.5">
          <Actions notebook={notebook} onEdit={onEdit} onDelete={onDelete} />
        </div>
      </div>
      <div className="min-w-0 flex-1">
        <h3 className="text-[15px] font-semibold tracking-[-0.01em]">
          <TitleLink notebook={notebook} navigable={navigable} />
        </h3>
        <p
          className={cn(
            'mt-1 line-clamp-2 text-[13px] leading-[1.45]',
            notebook.description ? 'text-muted' : 'text-faint',
          )}
        >
          {notebook.description ?? 'Sem descrição.'}
        </p>
      </div>
      <div className="flex items-center justify-between gap-2 border-t border-line pt-3">
        <TypeTags types={notebook.sourceTypes} max={4} />
        <span className="text-xs whitespace-nowrap text-subtle">
          {plural(notebook.sourceCount, 'fonte', 'fontes')} ·{' '}
          {formatRelativeTime(notebook.updatedAt)}
        </span>
      </div>
    </article>
  );
}

export function NotebookListRow({
  notebook,
  onEdit,
  onDelete,
}: { notebook: NotebookSummary } & NotebookActions) {
  const navigable = Boolean(onEdit || onDelete);
  return (
    <li
      className={cn(
        'relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-divider px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,2.2fr)_1.1fr_90px_110px_auto]',
        navigable && 'transition-colors hover:bg-card-hover',
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <NotebookTile id={notebook.id} title={notebook.title} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium">
            <TitleLink notebook={notebook} navigable={navigable} />
          </p>
          <p
            className={cn('truncate text-xs', notebook.description ? 'text-subtle' : 'text-faint')}
          >
            {notebook.description ?? 'Sem descrição.'}
          </p>
        </div>
      </div>
      <span className="hidden md:block">
        <TypeTags types={notebook.sourceTypes} />
      </span>
      <span className="hidden text-[12.5px] text-dim md:block">
        {plural(notebook.sourceCount, 'fonte', 'fontes')}
      </span>
      <span className="hidden font-mono text-[11.5px] text-subtle md:block">
        {formatRelativeTime(notebook.updatedAt)}
      </span>
      <Actions notebook={notebook} onEdit={onEdit} onDelete={onDelete} />
    </li>
  );
}

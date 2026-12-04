import { ImagePlus, LoaderCircle, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { formatRelativeTime, plural } from '@/lib/format';
import type { NotebookSummary } from '@/types/domain';
import { CoverImage, CoverPlaceholder } from '../covers/cover-image';
import { notebookPath } from '../layout/nav-items';
import { IconButton } from '../ui/button';
import { NotebookTile } from '../ui/notebook-tile';
import { TypeTags } from './type-tags';

interface NotebookActions {
  /** Edit/delete/cover are only offered for real (non-demo) notebooks. */
  onEdit?: (notebook: NotebookSummary) => void;
  onDelete?: (notebook: NotebookSummary) => void;
  onCover?: (notebook: NotebookSummary) => void;
}

function Actions({
  notebook,
  onEdit,
  onDelete,
  onCover,
  className,
}: { notebook: NotebookSummary; className?: string } & NotebookActions) {
  if (!onEdit && !onDelete && !onCover) return null;
  return (
    <div className={cn('relative z-10 flex shrink-0 gap-0.5', className)}>
      {onCover && (
        <IconButton
          label={`${notebook.cover ? 'Alterar' : 'Adicionar'} capa de ${notebook.title}`}
          onClick={() => onCover(notebook)}
        >
          <ImagePlus />
        </IconButton>
      )}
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

/** Cover area of a card: the image, or the placeholder in the notebook color. */
function CardCover({ notebook }: { notebook: NotebookSummary }) {
  const { cover } = notebook;
  return (
    <div className="relative h-[108px] shrink-0 overflow-hidden border-b border-line bg-inset">
      {cover ? (
        <CoverImage cover={cover} notebookId={notebook.id} size="thumb" />
      ) : (
        <CoverPlaceholder id={notebook.id} />
      )}
      {/* Keeps the title tile and actions readable over any image. */}
      <div
        aria-hidden
        className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,.28)_0%,transparent_38%,transparent_70%,rgba(23,23,23,.35)_100%)]"
      />
      {cover?.pending && (
        <span
          role="status"
          className="absolute bottom-2 left-2 inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-[11px] text-fg backdrop-blur-sm"
        >
          <LoaderCircle className="size-3 animate-spin" aria-hidden />
          Salvando capa…
        </span>
      )}
    </div>
  );
}

export function NotebookCard({
  notebook,
  onEdit,
  onDelete,
  onCover,
}: { notebook: NotebookSummary } & NotebookActions) {
  const navigable = Boolean(onEdit || onDelete);
  return (
    <article
      aria-label={notebook.title}
      className={cn(
        'group/card relative flex h-full flex-col overflow-hidden rounded-[14px] border border-border bg-card transition-[border-color,background-color,transform]',
        navigable && 'hover:-translate-y-px hover:border-border-hover hover:bg-card-hover',
      )}
    >
      <CardCover notebook={notebook} />
      <Actions
        notebook={notebook}
        onEdit={onEdit}
        onDelete={onDelete}
        onCover={onCover}
        className="absolute top-2 right-2 rounded-[10px] border border-white/10 bg-black/55 p-0.5 opacity-0 backdrop-blur-md transition-opacity group-focus-within/card:opacity-100 group-hover/card:opacity-100 pointer-coarse:opacity-100 [&_button]:text-[#d4d4d4] [&_button:hover]:bg-white/10"
      />
      <div className="flex flex-1 flex-col gap-3 px-4 pb-4">
        <NotebookTile
          id={notebook.id}
          title={notebook.title}
          className="relative -mt-5 shadow-[0_0_0_3px_var(--color-card)] transition-shadow group-hover/card:shadow-[0_0_0_3px_var(--color-card-hover)]"
        />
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
      </div>
    </article>
  );
}

export function NotebookListRow({
  notebook,
  onEdit,
  onDelete,
  onCover,
}: { notebook: NotebookSummary } & NotebookActions) {
  const navigable = Boolean(onEdit || onDelete);
  return (
    <li
      className={cn(
        'relative grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-divider px-4 py-3 last:border-b-0 md:grid-cols-[minmax(0,2.2fr)_1.1fr_90px_110px_104px]',
        navigable && 'transition-colors hover:bg-card-hover',
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <NotebookTile id={notebook.id} title={notebook.title} size="sm" cover={notebook.cover} />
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
      <Actions
        notebook={notebook}
        onEdit={onEdit}
        onDelete={onDelete}
        onCover={onCover}
        className="justify-end"
      />
    </li>
  );
}

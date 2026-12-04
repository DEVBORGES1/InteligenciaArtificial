import { cn } from '@/lib/cn';
import { notebookHue, notebookMonogram } from '@/lib/notebook-visual';
import type { NotebookCover } from '@/types/domain';
import { CoverImage } from '../covers/cover-image';

const sizes = {
  xs: 'size-6 rounded-md text-[9.5px]',
  sm: 'size-8 rounded-lg text-[11px]',
  md: 'size-10 rounded-[11px] text-[12.5px]',
  lg: 'size-11 rounded-xl text-[13.5px]',
};

/**
 * Colored monogram that identifies a notebook everywhere in the app. With a
 * `cover`, the tile shows a small crop of the cover image instead.
 */
export function NotebookTile({
  id,
  title,
  size = 'md',
  cover,
  className,
}: {
  id: string;
  title: string;
  size?: keyof typeof sizes;
  cover?: NotebookCover | null;
  className?: string;
}) {
  const hue = notebookHue(id);
  if (cover) {
    return (
      <span
        aria-hidden
        className={cn(
          'relative inline-flex shrink-0 overflow-hidden border border-white/10 bg-inset',
          sizes[size],
          className,
        )}
      >
        <CoverImage cover={cover} notebookId={id} size="thumb" quiet />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center border font-mono font-medium tracking-[0.02em]',
        sizes[size],
        className,
      )}
      style={{ background: hue.bg, color: hue.fg, borderColor: hue.bd }}
    >
      {notebookMonogram(title)}
    </span>
  );
}

/** Small square dot in the notebook color (sidebar tree, pickers). */
export function NotebookDot({ id, className }: { id: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('size-[7px] shrink-0 rounded-[2px]', className)}
      style={{ background: notebookHue(id).fg }}
    />
  );
}

import { ImagePlus, LoaderCircle, Move } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { NotebookCover } from '@/types/domain';
import { CoverImage } from './cover-image';

const controlStyles =
  'inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/12 bg-black/55 px-2.5 text-[12.5px] font-medium text-[#e5e5e5] backdrop-blur-md transition-colors hover:bg-black/75 hover:text-white focus-visible:outline-2 focus-visible:outline-primary-light [&_svg]:size-3.5';

/**
 * Wide cover at the top of an open notebook. Its controls ("Alterar capa",
 * "Reposicionar") appear on hover or focus, and stay visible on touch screens.
 * The height follows the viewport so the study area below keeps its room.
 */
export function NotebookCoverBanner({
  notebookId,
  cover,
  onChange,
  onReposition,
}: {
  notebookId: string;
  cover: NotebookCover;
  /** Absent in read-only contexts. */
  onChange?: () => void;
  onReposition?: () => void;
}) {
  return (
    <div className="group/banner relative h-[clamp(84px,14vh,120px)] shrink-0 overflow-hidden bg-inset md:h-[clamp(104px,19vh,184px)]">
      <CoverImage
        cover={cover}
        notebookId={notebookId}
        size="display"
        sizes="(max-width: 767px) 100vw, 80vw"
        priority
      />
      {/* Soft fade into the page so the title below reads as one block with the cover. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[linear-gradient(180deg,transparent,rgba(17,17,17,.55))]"
      />
      {cover.pending && (
        <span
          role="status"
          className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-[12px] text-fg backdrop-blur-md"
        >
          <LoaderCircle className="size-3.5 animate-spin" aria-hidden />
          Salvando capa…
        </span>
      )}
      {(onChange || onReposition) && (
        <div
          className={cn(
            'absolute right-3 bottom-3 flex gap-1.5 transition-opacity duration-200',
            'opacity-0 group-hover/banner:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100',
            cover.pending && 'pointer-events-none opacity-0',
          )}
        >
          {onReposition && (
            <button type="button" className={controlStyles} onClick={onReposition}>
              <Move aria-hidden /> Reposicionar
            </button>
          )}
          {onChange && (
            <button type="button" className={controlStyles} onClick={onChange}>
              <ImagePlus aria-hidden /> Alterar capa
            </button>
          )}
        </div>
      )}
    </div>
  );
}

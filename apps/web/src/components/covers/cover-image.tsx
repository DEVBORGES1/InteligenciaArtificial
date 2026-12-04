import { ImageOff } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { coverObjectPosition, coverSources } from '@/lib/covers';
import { notebookHue } from '@/lib/notebook-visual';
import type { NotebookCover } from '@/types/domain';

/**
 * Shown when a notebook has no cover (or its image cannot be loaded): a quiet
 * gradient in the notebook color over a fine grid, never an empty box.
 */
export function CoverPlaceholder({ id, className }: { id: string; className?: string }) {
  const hue = notebookHue(id);
  return (
    <div
      aria-hidden
      className={cn('absolute inset-0', className)}
      style={{
        backgroundColor: '#141414',
        backgroundImage: [
          `radial-gradient(120% 140% at 0% 100%, ${hue.fg}2e 0%, transparent 55%)`,
          `radial-gradient(90% 120% at 100% 0%, ${hue.bd}cc 0%, transparent 60%)`,
          'linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px)',
          'linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px)',
        ].join(', '),
        backgroundSize: '100% 100%, 100% 100%, 22px 22px, 22px 22px',
      }}
    />
  );
}

/**
 * Cover image filling its (sized) parent with object-fit: cover and the saved
 * framing. Shows a shimmer while loading, fades in, and falls back to the
 * placeholder when the image is unavailable. The parent reserves the space, so
 * nothing moves when the image arrives.
 */
export function CoverImage({
  cover,
  notebookId,
  size,
  sizes,
  priority = false,
  quiet = false,
  className,
}: {
  cover: NotebookCover;
  notebookId: string;
  /** `thumb` for cards and lists, `display` for the notebook banner. */
  size: 'thumb' | 'display';
  /** `sizes` attribute for the responsive `srcset` of the display size. */
  sizes?: string;
  /** Above the fold (notebook banner): load at once instead of lazily. */
  priority?: boolean;
  /** Small places (tiles): no "Capa indisponível" label on failure. */
  quiet?: boolean;
  className?: string;
}) {
  const { src, srcSet } = coverSources(cover, size);
  // State per image: a new src starts loading again (the key below remounts it).
  return (
    <LoadingImage
      key={src}
      src={src}
      srcSet={srcSet}
      sizes={srcSet ? (sizes ?? '100vw') : undefined}
      position={coverObjectPosition(cover)}
      notebookId={notebookId}
      priority={priority}
      quiet={quiet}
      className={className}
    />
  );
}

function LoadingImage({
  src,
  srcSet,
  sizes,
  position,
  notebookId,
  priority,
  quiet,
  className,
}: {
  src: string;
  srcSet: string | undefined;
  sizes: string | undefined;
  position: string;
  notebookId: string;
  priority: boolean;
  quiet: boolean;
  className?: string;
}) {
  const [state, setState] = useState<'loading' | 'loaded' | 'error'>('loading');

  return (
    <>
      {state === 'error' ? (
        <>
          <CoverPlaceholder id={notebookId} />
          {!quiet && (
            <span
              className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-1.5 py-0.5 text-[10.5px] text-dim backdrop-blur-sm"
              title="A imagem da capa não pôde ser carregada."
            >
              <ImageOff className="size-3" aria-hidden />
              Capa indisponível
            </span>
          )}
        </>
      ) : (
        state === 'loading' && (
          <div
            aria-hidden
            className="absolute inset-0 animate-shimmer bg-[linear-gradient(90deg,#181818_0%,#222_50%,#181818_100%)] bg-size-[200%_100%]"
          />
        )
      )}
      {state !== 'error' && (
        <img
          src={src}
          srcSet={srcSet}
          sizes={sizes}
          alt=""
          draggable={false}
          loading={priority ? 'eager' : 'lazy'}
          decoding="async"
          fetchPriority={priority ? 'high' : 'auto'}
          onLoad={() => setState('loaded')}
          onError={() => setState('error')}
          style={{ objectPosition: position }}
          className={cn(
            'absolute inset-0 size-full object-cover transition-[opacity,object-position] duration-300 ease-out select-none',
            state === 'loaded' ? 'opacity-100' : 'opacity-0',
            className,
          )}
        />
      )}
    </>
  );
}

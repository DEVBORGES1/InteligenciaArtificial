import { Crosshair, Move } from 'lucide-react';
import {
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { cn } from '@/lib/cn';
import { clampPosition } from '@/lib/covers';
import type { CoverPosition } from '@/services/notebooks';
import { Button } from '../ui/button';

interface Overflow {
  /** Pixels of the image hidden on each axis (0: the axis cannot move). */
  x: number;
  y: number;
}

/** Hidden pixels of an object-fit: cover image inside its frame. */
function overflowOf(image: HTMLImageElement | null): Overflow {
  const frame = image?.parentElement;
  if (!image || !frame || !image.naturalWidth || !image.naturalHeight) return { x: 0, y: 0 };
  const { width, height } = frame.getBoundingClientRect();
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  return {
    x: Math.max(0, image.naturalWidth * scale - width),
    y: Math.max(0, image.naturalHeight * scale - height),
  };
}

/** Static preview of the framing in another proportion. */
function Frame({
  src,
  position,
  className,
  ...props
}: { src: string; position: CoverPosition } & ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-xl border border-[#2e2e2e] bg-inset',
        className,
      )}
      {...props}
    >
      <img
        src={src}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full object-cover select-none"
        style={{ objectPosition: `${position.positionX}% ${position.positionY}%` }}
      />
    </div>
  );
}

/**
 * Framing of a cover: drag the image (mouse or touch), use the arrow keys, or
 * the two sliders. Only object-position changes — the image is never cropped
 * or distorted. Also previews the result in the library card proportion.
 */
export function CoverPositionEditor({
  src,
  position,
  onChange,
}: {
  src: string;
  position: CoverPosition;
  onChange: (position: CoverPosition) => void;
}) {
  const imageRef = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ x: number; y: number; start: CoverPosition; overflow: Overflow } | null>(
    null,
  );
  const [dragging, setDragging] = useState(false);

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    // Keeps the focus for the arrow keys and stops text selection while dragging.
    event.preventDefault();
    event.currentTarget.focus();
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      x: event.clientX,
      y: event.clientY,
      start: position,
      overflow: overflowOf(imageRef.current),
    };
    setDragging(true);
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    if (!current) return;
    // Moving the image right shows more of its left side: the position goes down.
    const dx = event.clientX - current.x;
    const dy = event.clientY - current.y;
    onChange({
      positionX: current.overflow.x
        ? clampPosition(current.start.positionX - (dx / current.overflow.x) * 100)
        : current.start.positionX,
      positionY: current.overflow.y
        ? clampPosition(current.start.positionY - (dy / current.overflow.y) * 100)
        : current.start.positionY,
    });
  }

  function endDrag() {
    drag.current = null;
    setDragging(false);
  }

  function handleKey(event: KeyboardEvent) {
    const step = event.shiftKey ? 10 : 2;
    const moves: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    onChange({
      positionX: clampPosition(position.positionX + move[0]),
      positionY: clampPosition(position.positionY + move[1]),
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label="Enquadramento da capa. Arraste a imagem ou use as setas do teclado."
        tabIndex={0}
        onKeyDown={handleKey}
        onPointerDown={startDrag}
        onPointerMove={moveDrag}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        className={cn(
          'group/frame relative aspect-[3/1] touch-none overflow-hidden select-none rounded-xl border border-[#2e2e2e] bg-inset outline-none focus-visible:border-primary-light sm:aspect-[4/1]',
          dragging ? 'cursor-grabbing' : 'cursor-grab',
        )}
      >
        <img
          ref={imageRef}
          src={src}
          alt=""
          draggable={false}
          className="pointer-events-none absolute inset-0 size-full object-cover select-none"
          style={{ objectPosition: `${position.positionX}% ${position.positionY}%` }}
        />
        <span
          className={cn(
            'pointer-events-none absolute top-1/2 left-1/2 inline-flex -translate-x-1/2 -translate-y-1/2 items-center gap-1.5 rounded-lg bg-black/60 px-2.5 py-1.5 text-[11.5px] whitespace-nowrap text-fg backdrop-blur-sm transition-opacity sm:text-[12px]',
            dragging ? 'opacity-0' : 'opacity-100 group-hover/frame:opacity-90',
          )}
        >
          <Move className="size-3.5" aria-hidden />
          Arraste para reposicionar
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-[1fr_168px]">
        <div className="flex flex-col gap-2.5">
          <PositionSlider
            label="Horizontal"
            value={position.positionX}
            onChange={(positionX) => onChange({ ...position, positionX })}
          />
          <PositionSlider
            label="Vertical"
            value={position.positionY}
            onChange={(positionY) => onChange({ ...position, positionY })}
          />
          <Button
            variant="secondary"
            size="xs"
            className="self-start"
            onClick={() => onChange({ positionX: 50, positionY: 50 })}
          >
            <Crosshair /> Centralizar
          </Button>
        </div>
        <div className="hidden flex-col gap-1.5 sm:flex">
          <span className="text-[11.5px] text-subtle">No card da biblioteca</span>
          <Frame src={src} position={position} className="aspect-[2.6/1]" aria-hidden />
        </div>
      </div>
    </div>
  );
}

function PositionSlider({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid grid-cols-[72px_1fr_40px] items-center gap-2.5 text-[12.5px] text-[#a1a1a1]">
      {label}
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        value={Math.round(value)}
        aria-label={label}
        aria-valuetext={`${Math.round(value)}%`}
        onChange={(event) => onChange(clampPosition(Number(event.target.value)))}
        className="h-6 w-full cursor-pointer accent-primary"
      />
      <span className="text-right font-mono text-[11px] text-subtle">{Math.round(value)}%</span>
    </label>
  );
}

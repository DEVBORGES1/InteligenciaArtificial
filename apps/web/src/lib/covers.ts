import type { NotebookCover } from '@/types/domain';

/**
 * Preset covers offered by DOCSENSE (original abstract art in `public/covers`).
 * The API accepts only these ids (`COVER_PRESETS` in apps/api).
 */
export const COVER_PRESETS = [
  { id: 'brasa', label: 'Brasa' },
  { id: 'grafite', label: 'Grafite' },
  { id: 'aurora', label: 'Aurora' },
  { id: 'duna', label: 'Duna' },
  { id: 'oceano', label: 'Oceano' },
  { id: 'floresta', label: 'Floresta' },
  { id: 'malha', label: 'Malha' },
  { id: 'nebulosa', label: 'Nebulosa' },
] as const;

export const presetUrls = (id: string) => ({
  thumb: `/covers/${id}-thumb.webp`,
  display: `/covers/${id}.webp`,
});

/** Accepted formats and limits (the API checks type, content and size again). */
export const COVER_ACCEPT = 'image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp';
export const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const COVER_MAX_MB = 5;
export const COVER_MIN_WIDTH = 200;
export const COVER_MIN_HEIGHT = 80;

/** Widths of the reduced versions made in the browser before uploading. */
export const THUMB_WIDTH = 720;
export const DISPLAY_WIDTH = 1920;

/** Image to load for a cover: the reduced version that is enough for the place it is shown. */
export function coverSources(cover: NotebookCover, size: 'thumb' | 'display') {
  const { thumb, display } =
    cover.type === 'preset'
      ? presetUrls(cover.preset)
      : { thumb: cover.thumbUrl, display: cover.displayUrl };
  if (size === 'thumb') return { src: thumb, srcSet: undefined };
  // Narrow screens pick the small version; the browser decides by width.
  const srcSet =
    thumb !== display ? `${thumb} ${THUMB_WIDTH}w, ${display} ${DISPLAY_WIDTH}w` : undefined;
  return { src: display, srcSet };
}

export const coverObjectPosition = (cover: { positionX: number; positionY: number }) =>
  `${cover.positionX}% ${cover.positionY}%`;

export const clampPosition = (value: number) =>
  Math.round(Math.min(100, Math.max(0, value)) * 10) / 10;

/** Quick checks before reading the file (the API validates everything again). */
export function validateCoverFile(file: Blob): string | null {
  const type = file.type.toLowerCase();
  if (type && !COVER_TYPES.includes(type)) return 'Formato não suportado. Envie JPG, PNG ou WEBP.';
  if (file.size === 0) return 'O arquivo está vazio.';
  if (file.size > COVER_MAX_MB * 1024 * 1024) {
    return `A imagem excede o limite de ${COVER_MAX_MB} MB.`;
  }
  return null;
}

/** Natural size of an image file, decoding it (fails for anything that is not an image). */
export async function readImageSize(url: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error('invalid image'));
    image.src = url;
  });
}

/**
 * Checks a chosen file by decoding it. Returns an error message, or null when
 * the image can be used as a cover.
 */
export async function inspectCoverFile(file: Blob, url: string): Promise<string | null> {
  const basic = validateCoverFile(file);
  if (basic) return basic;
  try {
    const { width, height } = await readImageSize(url);
    if (width < COVER_MIN_WIDTH || height < COVER_MIN_HEIGHT) {
      return `A imagem é pequena demais para uma capa (mínimo ${COVER_MIN_WIDTH} × ${COVER_MIN_HEIGHT} px).`;
    }
    return null;
  } catch {
    return 'O arquivo não é uma imagem válida. Envie JPG, PNG ou WEBP.';
  }
}

async function resize(bitmap: ImageBitmap, maxWidth: number, quality: number) {
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext('2d');
  if (!context) return null;
  context.imageSmoothingQuality = 'high';
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/webp', quality),
  );
  // Browsers without a WEBP encoder answer with PNG: skip the version then.
  return blob && blob.type === 'image/webp' ? blob : null;
}

/**
 * Reduced WEBP versions for cards and for the notebook banner, so the original
 * is only downloaded when someone opens it. Best effort: null when the browser
 * cannot make them (the original is used instead).
 */
export async function makeCoverVariants(
  file: Blob,
): Promise<{ thumb: Blob | null; display: Blob | null }> {
  if (typeof createImageBitmap !== 'function') return { thumb: null, display: null };
  try {
    const bitmap = await createImageBitmap(file);
    try {
      const [thumb, display] = await Promise.all([
        resize(bitmap, THUMB_WIDTH, 0.8),
        resize(bitmap, DISPLAY_WIDTH, 0.84),
      ]);
      return { thumb, display };
    } finally {
      bitmap.close();
    }
  } catch {
    return { thumb: null, display: null };
  }
}

/** Waits until an image is in the browser cache (bounded), to swap covers without a flash. */
export function preloadImage(src: string, timeoutMs = 4000): Promise<void> {
  return new Promise((resolve) => {
    const image = new Image();
    const done = () => resolve();
    const timer = window.setTimeout(done, timeoutMs);
    image.onload = image.onerror = () => {
      window.clearTimeout(timer);
      done();
    };
    image.src = src;
  });
}

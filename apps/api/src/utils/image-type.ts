import { AppError } from './app-error.js';

export type ImageFormat = 'jpeg' | 'png' | 'webp';

export interface DetectedImage {
  format: ImageFormat;
  mime: string;
  extension: 'jpg' | 'png' | 'webp';
  width: number;
  height: number;
}

const FORMATS: Record<ImageFormat, { mime: string; extension: DetectedImage['extension'] }> = {
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  png: { mime: 'image/png', extension: 'png' },
  webp: { mime: 'image/webp', extension: 'webp' },
};

/** MIME types accepted for covers (SVG and others are refused: they can carry scripts). */
export const COVER_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Stored extension for an accepted MIME type, or null. */
export function extensionForMime(mime: string): DetectedImage['extension'] | null {
  const normalized = mime.split(';')[0]!.trim().toLowerCase();
  if (normalized === 'image/jpg') return 'jpg';
  const entry = Object.values(FORMATS).find((format) => format.mime === normalized);
  return entry?.extension ?? null;
}

// Covers are shown wide and short: tiny images would look broken, and huge
// pixel counts are a decompression bomb for the browsers that decode them.
export const MIN_WIDTH = 200;
export const MIN_HEIGHT = 80;
const MAX_SIDE = 16_384;
const MAX_PIXELS = 50_000_000;

const invalidImage = () =>
  AppError.badRequest('O arquivo não é uma imagem válida. Envie JPG, PNG ou WEBP.');

const unsupported = () =>
  new AppError(415, 'UNSUPPORTED_MEDIA_TYPE', 'Formato não suportado. Envie JPG, PNG ou WEBP.');

function pngSize(buffer: Buffer): [number, number] | null {
  const signature = '89504e470d0a1a0a';
  if (buffer.length < 24 || buffer.subarray(0, 8).toString('hex') !== signature) return null;
  if (buffer.subarray(12, 16).toString('latin1') !== 'IHDR') return null;
  return [buffer.readUInt32BE(16), buffer.readUInt32BE(20)];
}

function webpSize(buffer: Buffer): [number, number] | null {
  if (buffer.length < 30) return null;
  if (buffer.subarray(0, 4).toString('latin1') !== 'RIFF') return null;
  if (buffer.subarray(8, 12).toString('latin1') !== 'WEBP') return null;
  const chunk = buffer.subarray(12, 16).toString('latin1');
  if (chunk === 'VP8 ') {
    // Lossy: key frame start code, then 14-bit width and height.
    if (buffer.readUIntBE(23, 3) !== 0x9d012a) return null;
    return [buffer.readUInt16LE(26) & 0x3fff, buffer.readUInt16LE(28) & 0x3fff];
  }
  if (chunk === 'VP8L') {
    // Lossless: signature byte, then 14 bits (width - 1) and 14 bits (height - 1).
    if (buffer[20] !== 0x2f) return null;
    const bits = buffer.readUInt32LE(21);
    return [(bits & 0x3fff) + 1, ((bits >> 14) & 0x3fff) + 1];
  }
  if (chunk === 'VP8X') {
    // Extended: 24-bit (canvas width - 1) and (canvas height - 1).
    return [buffer.readUIntLE(24, 3) + 1, buffer.readUIntLE(27, 3) + 1];
  }
  return null;
}

function jpegSize(buffer: Buffer): [number, number] | null {
  if (buffer.length < 4 || buffer[0] !== 0xff || buffer[1] !== 0xd8 || buffer[2] !== 0xff) {
    return null;
  }
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) return null;
    const marker = buffer[offset + 1]!;
    // Fill bytes and markers without a length.
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    if (length < 2) return null;
    // Start Of Frame markers (C0–CF, except DHT C4, JPG C8 and DAC CC) hold the size.
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [buffer.readUInt16BE(offset + 7), buffer.readUInt16BE(offset + 5)];
    }
    if (marker === 0xda || marker === 0xd9) return null; // image data before any frame header
    offset += 2 + length;
  }
  return null;
}

/**
 * Identifies an image by its content (never by name or declared type) and reads
 * its dimensions from the header. Only JPEG, PNG and WEBP are accepted.
 */
export function detectImage(buffer: Buffer): DetectedImage {
  if (buffer.length === 0) throw AppError.badRequest('O arquivo está vazio.');

  const candidates: [ImageFormat, (b: Buffer) => [number, number] | null][] = [
    ['jpeg', jpegSize],
    ['png', pngSize],
    ['webp', webpSize],
  ];
  for (const [format, read] of candidates) {
    let size: [number, number] | null;
    try {
      size = read(buffer);
    } catch {
      // Truncated header: reads past the end of the buffer.
      throw invalidImage();
    }
    if (!size) continue;
    const [width, height] = size;
    if (!width || !height) throw invalidImage();
    if (width > MAX_SIDE || height > MAX_SIDE || width * height > MAX_PIXELS) {
      throw AppError.badRequest('A imagem tem dimensões grandes demais.');
    }
    return { format, ...FORMATS[format], width, height };
  }

  // Recognizable but refused formats get a clearer message.
  const head = buffer.subarray(0, 12).toString('latin1');
  if (head.startsWith('GIF8') || head.startsWith('BM') || /<svg|<\?xml/i.test(head)) {
    throw unsupported();
  }
  throw invalidImage();
}

/** Like `detectImage`, plus the minimum size a cover needs. */
export function detectCoverImage(buffer: Buffer): DetectedImage {
  const image = detectImage(buffer);
  if (image.width < MIN_WIDTH || image.height < MIN_HEIGHT) {
    throw AppError.badRequest(
      `A imagem é pequena demais para uma capa (mínimo ${MIN_WIDTH} × ${MIN_HEIGHT} px).`,
    );
  }
  return image;
}

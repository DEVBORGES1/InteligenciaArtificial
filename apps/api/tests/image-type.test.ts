import { describe, expect, it } from 'vitest';
import type { AppError } from '../src/utils/app-error.js';
import { detectCoverImage, detectImage, extensionForMime } from '../src/utils/image-type.js';
import { jpeg, png, webp, webpLossless, webpLossy } from './helpers/images.js';

function errorOf(fn: () => unknown): AppError {
  try {
    fn();
  } catch (error) {
    return error as AppError;
  }
  throw new Error('expected an error');
}

describe('detectImage', () => {
  it.each([
    ['jpeg', jpeg(1600, 900), 'image/jpeg', 'jpg'],
    ['png', png(1200, 400), 'image/png', 'png'],
    ['webp (VP8X)', webp(2000, 800), 'image/webp', 'webp'],
    ['webp (VP8)', webpLossy(640, 260), 'image/webp', 'webp'],
    ['webp (VP8L)', webpLossless(800, 300), 'image/webp', 'webp'],
  ])('reads %s by content, with its dimensions', (_name, buffer, mime, extension) => {
    const image = detectImage(buffer);
    expect(image.mime).toBe(mime);
    expect(image.extension).toBe(extension);
    expect(image.width).toBeGreaterThan(0);
    expect(image.height).toBeGreaterThan(0);
  });

  it('returns the exact dimensions', () => {
    expect(detectImage(jpeg(1600, 900))).toMatchObject({ width: 1600, height: 900 });
    expect(detectImage(webpLossless(800, 300))).toMatchObject({ width: 800, height: 300 });
  });

  it('refuses a text file renamed to .png', () => {
    const error = errorOf(() => detectImage(Buffer.from('not an image at all, just text')));
    expect(error.statusCode).toBe(400);
  });

  it('refuses SVG (it can carry scripts) and GIF', () => {
    expect(errorOf(() => detectImage(Buffer.from('<svg xmlns="x"></svg>'))).statusCode).toBe(415);
    expect(errorOf(() => detectImage(Buffer.from('GIF89a......'))).statusCode).toBe(415);
  });

  it('refuses truncated and empty files', () => {
    expect(errorOf(() => detectImage(png(800, 400).subarray(0, 18))).statusCode).toBe(400);
    expect(errorOf(() => detectImage(Buffer.alloc(0))).message).toBe('O arquivo está vazio.');
  });

  it('refuses huge pixel counts', () => {
    expect(errorOf(() => detectImage(png(16_000, 16_000))).message).toMatch(/grandes demais/);
  });
});

describe('detectCoverImage', () => {
  it('requires a minimum size for a cover', () => {
    expect(errorOf(() => detectCoverImage(png(64, 64))).message).toMatch(/pequena demais/);
    expect(detectCoverImage(png(200, 80)).width).toBe(200);
  });
});

describe('extensionForMime', () => {
  it('maps the accepted types and refuses the others', () => {
    expect(extensionForMime('image/jpeg')).toBe('jpg');
    expect(extensionForMime('image/jpg')).toBe('jpg');
    expect(extensionForMime('IMAGE/PNG')).toBe('png');
    expect(extensionForMime('image/webp')).toBe('webp');
    expect(extensionForMime('image/svg+xml')).toBeNull();
    expect(extensionForMime('image/gif')).toBeNull();
  });
});

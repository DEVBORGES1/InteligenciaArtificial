import { AppError } from '../utils/app-error.js';
import type { ExtractionResult } from './types.js';

/** Collapses CRLF, strips NUL/control characters and trims runs of blank lines. */
export function normalizeText(input: string): string {
  return (
    input
      .replace(/\r\n?/g, '\n')
      // eslint-disable-next-line no-control-regex -- intentionally strips control characters
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
      .replace(/[ \t]+\n/g, '\n')
      .replace(/\n{3,}/g, '\n\n')
      .trim()
  );
}

/** Extracts plain text (`.txt`) or Markdown (`.md`); both are kept as UTF-8 text. */
export function extractText(buffer: Buffer): ExtractionResult {
  let text: string;
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
  } catch {
    throw AppError.badRequest('O arquivo não está codificado em UTF-8.');
  }
  const normalized = normalizeText(text.replace(/^\uFEFF/, ''));
  if (!normalized) throw AppError.badRequest('O arquivo não contém texto.');
  return { sections: [{ text: normalized }] };
}

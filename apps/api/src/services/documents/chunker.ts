import type { ExtractedSection } from '../../processors/types.js';

export interface TextChunk {
  chunkIndex: number;
  content: string;
  tokenCount: number;
  pageNumber?: number;
  slideNumber?: number;
}

export interface ChunkOptions {
  /** Target chunk size in estimated tokens (spec: ~700-1000). */
  maxTokens?: number;
  /** Overlap between consecutive chunks of the same section (spec: 100-150). */
  overlapTokens?: number;
}

const CHARS_PER_TOKEN = 4;

/** Cheap token estimate; precise counting is not needed for chunk sizing. */
export const estimateTokens = (text: string) => Math.ceil(text.length / CHARS_PER_TOKEN);

/** Latest sentence/word boundary at or before `limit` (falls back to `limit`). */
function cutPoint(text: string, start: number, limit: number): number {
  if (limit >= text.length) return text.length;
  const window = text.slice(start, limit);
  const minimum = Math.floor(window.length * 0.5);
  for (const boundary of ['\n\n', '\n', '. ', ' ']) {
    const index = window.lastIndexOf(boundary);
    if (index >= minimum) return start + index + boundary.length;
  }
  return limit;
}

/**
 * Splits sections into overlapping chunks. A chunk never spans two sections, so each one keeps
 * a single, accurate page/slide reference for citations.
 */
export function chunkSections(
  sections: ExtractedSection[],
  { maxTokens = 800, overlapTokens = 120 }: ChunkOptions = {},
): TextChunk[] {
  if (overlapTokens >= maxTokens) throw new RangeError('overlapTokens must be below maxTokens');

  const maxChars = maxTokens * CHARS_PER_TOKEN;
  const overlapChars = overlapTokens * CHARS_PER_TOKEN;
  const chunks: TextChunk[] = [];

  for (const section of sections) {
    const text = section.text.trim();
    let start = 0;
    while (start < text.length) {
      const end = cutPoint(text, start, start + maxChars);
      const content = text.slice(start, end).trim();
      if (content) {
        chunks.push({
          chunkIndex: chunks.length,
          content,
          tokenCount: estimateTokens(content),
          ...(section.pageNumber !== undefined && { pageNumber: section.pageNumber }),
          ...(section.slideNumber !== undefined && { slideNumber: section.slideNumber }),
        });
      }
      if (end >= text.length) break;
      start = Math.max(end - overlapChars, start + 1);
    }
  }
  return chunks;
}

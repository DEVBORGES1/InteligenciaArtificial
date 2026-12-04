import { chunkLabel } from '../../prompts/tutor.js';
import type { RetrievedChunk } from '../rag/retrieval.service.js';

export interface Reference {
  index: number;
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
  quote: string;
}

const MARKER = /\[(T\d+)\]/g;
const QUOTE_LENGTH = 400;

const toReference = (index: number, chunk: RetrievedChunk): Reference => ({
  index,
  sourceId: chunk.sourceId,
  sourceTitle: chunk.sourceTitle,
  pageNumber: chunk.pageNumber,
  slideNumber: chunk.slideNumber,
  quote: chunk.content.slice(0, QUOTE_LENGTH),
});

/**
 * Turns the model's [T#] markers into numbered references [1], [2]... across
 * several texts. Markers that do not match a provided passage are removed, so
 * a reference always points to real material. Texts keep their order.
 */
export function numberReferences(
  texts: string[],
  listed: string[][],
  chunks: RetrievedChunk[],
): { texts: string[]; references: Reference[]; perText: number[][] } {
  const byLabel = new Map(chunks.map((chunk, index) => [chunkLabel(index), chunk]));
  const order: string[] = [];
  const remember = (label: string) => {
    if (byLabel.has(label) && !order.includes(label)) order.push(label);
  };
  const normalize = (label: string) => label.replace(/[[\]\s]/g, '');

  texts.forEach((text, i) => {
    for (const match of text.matchAll(MARKER)) remember(match[1]!);
    (listed[i] ?? []).forEach((label) => remember(normalize(label)));
  });

  const number = new Map(order.map((label, index) => [label, index + 1]));
  const clean = (text: string) =>
    text
      .replace(MARKER, (_full, label: string) =>
        number.has(label) ? `[${number.get(label)}]` : '',
      )
      .replace(/[ \t]+([.,;:!?])/g, '$1')
      .replace(/[ \t]{2,}/g, ' ')
      .trim();

  const perText = texts.map((text, i) => {
    const used = new Set<number>();
    for (const match of text.matchAll(MARKER)) {
      const n = number.get(match[1]!);
      if (n) used.add(n);
    }
    (listed[i] ?? []).forEach((label) => {
      const n = number.get(normalize(label));
      if (n) used.add(n);
    });
    return [...used].sort((a, b) => a - b);
  });

  return {
    texts: texts.map(clean),
    references: order.map((label) => toReference(number.get(label)!, byLabel.get(label)!)),
    perText,
  };
}

export interface SourceLocation {
  sourceId: string;
  sourceTitle: string;
  pageNumber: number | null;
  slideNumber: number | null;
}

/**
 * Locations (source + page/slide) of the passages a model item cites. Labels
 * that do not match a provided passage are ignored; repeated locations count once.
 * An empty result means the item is not grounded in the materials.
 */
export function groundedLocations(
  labels: string[],
  chunks: RetrievedChunk[],
  limit = 3,
): SourceLocation[] {
  const byLabel = new Map(chunks.map((chunk, index) => [chunkLabel(index), chunk]));
  const found: SourceLocation[] = [];
  for (const label of labels) {
    const chunk = byLabel.get(label.replace(/[[\]\s]/g, ''));
    if (!chunk) continue;
    const repeated = found.some(
      (item) =>
        item.sourceId === chunk.sourceId &&
        item.pageNumber === chunk.pageNumber &&
        item.slideNumber === chunk.slideNumber,
    );
    if (repeated) continue;
    found.push({
      sourceId: chunk.sourceId,
      sourceTitle: chunk.sourceTitle,
      pageNumber: chunk.pageNumber,
      slideNumber: chunk.slideNumber,
    });
    if (found.length >= limit) break;
  }
  return found;
}

/** Removes leftover [T#] passage markers from text that has no reference list. */
export function stripPassageMarkers(text: string): string {
  return text
    .replace(/\s*(?:\[T\d+\])+/g, '')
    .replace(/\s+([.,;:!?])/g, '$1')
    .trim();
}

import { z } from 'zod';
import { chunkLabel } from '../../prompts/tutor.js';
import type { RetrievedChunk } from '../rag/retrieval.service.js';

export const tutorAnswerSchema = z.object({
  answer: z.string().trim().min(1).max(20_000),
  citations: z.array(z.string()).max(50),
  answeredFromSources: z.boolean(),
});

export interface ResolvedCitation {
  index: number;
  chunk: RetrievedChunk;
}

export interface ResolvedAnswer {
  text: string;
  citations: ResolvedCitation[];
  answeredFromSources: boolean;
}

const MARKER = /\[(T\d+)\]/g;

/**
 * Keeps only citations that point to passages actually retrieved for this
 * question, renumbers them [1], [2]... in order of appearance and removes
 * markers that point nowhere.
 */
export function resolveCitations(
  answer: z.infer<typeof tutorAnswerSchema>,
  chunks: RetrievedChunk[],
): ResolvedAnswer {
  const byLabel = new Map(chunks.map((chunk, index) => [chunkLabel(index), chunk]));
  const order: string[] = [];
  const remember = (label: string) => {
    if (byLabel.has(label) && !order.includes(label)) order.push(label);
  };

  for (const match of answer.answer.matchAll(MARKER)) remember(match[1]!);
  // Listed but not marked in the text: still a valid, retrieved source.
  answer.citations.forEach((label) => remember(label.replace(/[[\]\s]/g, '')));

  const number = new Map(order.map((label, index) => [label, index + 1]));
  const text = answer.answer
    .replace(MARKER, (_full, label: string) => (number.has(label) ? `[${number.get(label)}]` : ''))
    .replace(/[ \t]+([.,;:!?])/g, '$1')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();

  return {
    text,
    citations: order.map((label) => ({ index: number.get(label)!, chunk: byLabel.get(label)! })),
    answeredFromSources: answer.answeredFromSources && order.length > 0,
  };
}

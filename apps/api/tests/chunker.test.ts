import { describe, expect, it } from 'vitest';
import { chunkSections } from '../src/services/documents/chunker.js';

describe('chunkSections', () => {
  it('keeps short sections as one chunk with page metadata', () => {
    const chunks = chunkSections([{ text: 'Olá mundo.', pageNumber: 3 }]);
    expect(chunks).toEqual([
      { chunkIndex: 0, content: 'Olá mundo.', tokenCount: 3, pageNumber: 3 },
    ]);
  });

  it('splits long text with overlap and sequential indexes', () => {
    const text = Array.from({ length: 400 }, (_, i) => `Frase número ${i}.`).join(' ');
    const chunks = chunkSections([{ text }], { maxTokens: 100, overlapTokens: 20 });
    expect(chunks.length).toBeGreaterThan(3);
    chunks.forEach((chunk, i) => {
      expect(chunk.chunkIndex).toBe(i);
      expect(chunk.tokenCount).toBeLessThanOrEqual(100);
    });
    // overlap: the start of a chunk appears at the end of the previous one
    const head = chunks[1]!.content.slice(0, 15);
    expect(chunks[0]!.content).toContain(head);
  });

  it('never mixes sections', () => {
    const chunks = chunkSections([
      { text: 'Slide um', slideNumber: 1 },
      { text: 'Slide dois', slideNumber: 2 },
    ]);
    expect(chunks.map((c) => c.slideNumber)).toEqual([1, 2]);
  });

  it('rejects overlap >= max', () => {
    expect(() => chunkSections([{ text: 'x' }], { maxTokens: 10, overlapTokens: 10 })).toThrow();
  });
});

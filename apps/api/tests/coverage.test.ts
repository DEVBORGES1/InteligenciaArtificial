import { beforeEach, describe, expect, it, vi } from 'vitest';
import { loadCoverage, sampleEvenly } from '../src/services/rag/coverage.service.js';
import { notebooksRepository } from '../src/repositories/notebooks.repository.js';
import type { DbClient } from '../src/config/supabase.js';

vi.mock('../src/repositories/notebooks.repository.js', () => ({
  notebooksRepository: { findById: vi.fn() },
}));

/** Minimal chainable stand-in for the Supabase query builder. */
function fakeDb(sources: unknown[], chunks: unknown[]) {
  const query = (rows: unknown[]) => {
    const builder: Record<string, unknown> = {};
    for (const method of ['select', 'eq', 'in', 'order', 'limit']) builder[method] = () => builder;
    builder.then = (resolve: (value: unknown) => unknown) => resolve({ data: rows, error: null });
    return builder;
  };
  return {
    from: (table: string) => query(table === 'sources' ? sources : chunks),
  } as unknown as DbClient;
}

const source = (id: string) => ({ id, title: `Fonte ${id}`, type: 'pdf' });
const chunk = (sourceId: string, index: number, content = 'x'.repeat(100)) => ({
  id: `${sourceId}-${index}`,
  source_id: sourceId,
  chunk_index: index,
  content,
  page_number: index + 1,
  slide_number: null,
});

beforeEach(() => {
  vi.mocked(notebooksRepository.findById).mockResolvedValue({ id: 'nb' } as never);
});

describe('loadCoverage', () => {
  it('returns every chunk when they fit the budget', async () => {
    const db = fakeDb([source('a')], [chunk('a', 0), chunk('a', 1), chunk('a', 2)]);
    const result = await loadCoverage(db, 'nb', { charBudget: 10_000 });
    expect(result.map((c) => c.chunkIndex)).toEqual([0, 1, 2]);
    expect(result[0]).toMatchObject({ sourceTitle: 'Fonte a', pageNumber: 1, similarity: 1 });
  });

  it('samples across the whole notebook when over budget', async () => {
    const chunks = Array.from({ length: 20 }, (_, i) => chunk('a', i));
    const result = await loadCoverage(fakeDb([source('a')], chunks), 'nb', { charBudget: 500 });
    expect(result).toHaveLength(5);
    expect(result[0]!.chunkIndex).toBe(0);
    expect(result.at(-1)!.chunkIndex).toBeGreaterThan(10);
  });

  it('rejects sources that are not ready/in the notebook', async () => {
    const db = fakeDb([source('a')], [chunk('a', 0)]);
    await expect(loadCoverage(db, 'nb', { sourceIds: ['zzz'] })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('fails clearly without processed sources or content', async () => {
    await expect(loadCoverage(fakeDb([], []), 'nb')).rejects.toMatchObject({ statusCode: 400 });
    await expect(loadCoverage(fakeDb([source('a')], []), 'nb')).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it('404s for a notebook that is not the user’s', async () => {
    vi.mocked(notebooksRepository.findById).mockResolvedValue(null);
    await expect(loadCoverage(fakeDb([], []), 'nb')).rejects.toMatchObject({ statusCode: 404 });
  });
});

describe('sampleEvenly', () => {
  it('handles edge counts', () => {
    expect(sampleEvenly([1, 2, 3], 0)).toEqual([]);
    expect(sampleEvenly([1, 2, 3], 3)).toEqual([1, 2, 3]);
  });
});

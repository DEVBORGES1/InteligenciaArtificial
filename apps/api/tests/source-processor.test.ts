import { beforeEach, describe, expect, it, vi } from 'vitest';
import { sourcesRepository, type SourceRecord } from '../src/repositories/sources.repository.js';
import { processSource } from '../src/services/sources/source-processor.js';
import { sourceStorage } from '../src/services/sources/storage.js';
import { fetchPublicPage } from '../src/services/sources/url-fetcher.js';
import { embedTexts } from '../src/services/ai/gemini-embeddings.js';
import { AppError } from '../src/utils/app-error.js';

vi.mock('../src/config/supabase.js', () => ({ createUserClient: vi.fn(() => ({ fake: 'db' })) }));
vi.mock('../src/services/sources/storage.js', () => ({ sourceStorage: { download: vi.fn() } }));
vi.mock('../src/services/sources/url-fetcher.js', () => ({ fetchPublicPage: vi.fn() }));
vi.mock('../src/services/ai/gemini-embeddings.js', () => ({
  embedTexts: vi.fn(async (texts: string[]) => texts.map(() => [0.1, 0.2])),
  toPgVector: (vector: number[]) => `[${vector.join(',')}]`,
}));
vi.mock('../src/repositories/sources.repository.js', () => ({
  sourcesRepository: { findRecord: vi.fn(), update: vi.fn(), replaceChunks: vi.fn() },
}));

const repo = vi.mocked(sourcesRepository);
const FILE: SourceRecord = {
  id: 'src-1',
  user_id: 'user-1',
  notebook_id: 'nb-1',
  title: 'notas.txt',
  type: 'txt',
  status: 'pending',
  storage_path: 'user-1/nb-1/src-1/file.txt',
  original_url: null,
  updated_at: '2026-12-02T12:00:00.000Z',
};
const job = { sourceId: 'src-1', accessToken: 'token' };
const lastUpdate = () => repo.update.mock.calls.at(-1)![2];

describe('processSource', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    repo.update.mockResolvedValue(null);
  });

  it('extracts, chunks and stores a file, then marks it ready', async () => {
    repo.findRecord.mockResolvedValue(FILE);
    vi.mocked(sourceStorage.download).mockResolvedValue(Buffer.from('Fotossíntese. '.repeat(500)));

    await processSource(job);

    expect(repo.update.mock.calls[0]![2]).toEqual({ status: 'processing', error_message: null });
    const [, , chunks, vectors] = repo.replaceChunks.mock.calls[0]!;
    expect(chunks.length).toBeGreaterThan(1);
    // One document embedding per chunk, titled with the source name.
    expect(vectors).toHaveLength(chunks.length);
    expect(vectors[0]).toBe('[0.1,0.2]');
    expect(vi.mocked(embedTexts)).toHaveBeenCalledWith(
      chunks.map((chunk) => chunk.content),
      'RETRIEVAL_DOCUMENT',
      { title: 'notas.txt' },
    );
    expect(lastUpdate()).toMatchObject({ status: 'ready', page_count: null });
  });

  it('records a readable error when the file cannot be read', async () => {
    repo.findRecord.mockResolvedValue(FILE);
    vi.mocked(sourceStorage.download).mockResolvedValue(Buffer.from([0xff, 0xfe, 0xfd]));

    await processSource(job);

    expect(repo.replaceChunks).not.toHaveBeenCalled();
    expect(lastUpdate()).toEqual({
      status: 'failed',
      error_message: 'O arquivo não está codificado em UTF-8.',
    });
  });

  it('hides unexpected internal errors behind a generic message', async () => {
    repo.findRecord.mockResolvedValue(FILE);
    vi.mocked(sourceStorage.download).mockRejectedValue(new Error('socket hang up at 10.0.0.1'));

    await processSource(job);

    expect(lastUpdate()).toEqual({
      status: 'failed',
      error_message: 'Não foi possível processar a fonte. Tente reprocessar.',
    });
  });

  it('uses the page title for a URL source added without a title', async () => {
    const url = 'https://site.test/artigo';
    repo.findRecord.mockResolvedValue({
      ...FILE,
      type: 'url',
      title: url,
      storage_path: null,
      original_url: url,
    });
    vi.mocked(fetchPublicPage).mockResolvedValue({
      url,
      contentType: 'text/html',
      body: '<html><head><title>Células</title></head><body><p>Texto sobre células.</p></body></html>',
    });

    await processSource(job);

    expect(lastUpdate()).toMatchObject({
      status: 'ready',
      title: 'Células',
      metadata: { finalUrl: url },
    });
  });

  it('fails the source with a readable message when the AI is unavailable', async () => {
    repo.findRecord.mockResolvedValue(FILE);
    vi.mocked(sourceStorage.download).mockResolvedValue(Buffer.from('Texto da aula.'));
    vi.mocked(embedTexts).mockRejectedValueOnce(
      new AppError(503, 'SERVICE_UNAVAILABLE', 'Limite de uso da IA atingido.'),
    );

    await processSource(job);

    expect(repo.replaceChunks).not.toHaveBeenCalled();
    expect(lastUpdate()).toEqual({
      status: 'failed',
      error_message: 'Não foi possível processar a fonte. Tente reprocessar.',
    });
  });

  it('does nothing when the source was deleted meanwhile', async () => {
    repo.findRecord.mockResolvedValue(null);
    await processSource(job);
    expect(repo.update).not.toHaveBeenCalled();
  });
});

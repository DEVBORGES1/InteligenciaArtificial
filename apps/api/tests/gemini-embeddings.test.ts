import { afterEach, describe, expect, it, vi } from 'vitest';

const DIMS = 768;
const vector = (seed = 0.1) => Array.from({ length: DIMS }, () => seed);

async function load(key: string | undefined = 'test-key') {
  vi.resetModules();
  vi.stubEnv('GEMINI_API_KEY', key ?? '');
  return import('../src/services/ai/gemini-embeddings.js');
}

function okResponse(count: number) {
  return new Response(
    JSON.stringify({ embeddings: Array.from({ length: count }, () => ({ values: vector() })) }),
    { status: 200 },
  );
}

const sleep = vi.fn(async () => undefined);

afterEach(() => {
  vi.unstubAllEnvs();
  sleep.mockClear();
});

describe('embedTexts', () => {
  it('sends the configured model, task type, dimension and title', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi.fn(async () => okResponse(1));

    const result = await embedTexts(['texto'], 'RETRIEVAL_DOCUMENT', {
      title: 'Aula 1',
      fetchImpl,
    });

    expect(result).toEqual([vector()]);
    const [url, init] = fetchImpl.mock.calls[0]! as unknown as [string, RequestInit];
    expect(url).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-embedding-2:batchEmbedContents',
    );
    expect(new Headers(init.headers).get('x-goog-api-key')).toBe('test-key');
    expect(JSON.parse(init.body as string).requests[0]).toEqual({
      model: 'models/gemini-embedding-2',
      content: { parts: [{ text: 'texto' }] },
      embedContentConfig: {
        taskType: 'RETRIEVAL_DOCUMENT',
        outputDimensionality: DIMS,
        title: 'Aula 1',
      },
    });
  });

  it('splits more than 100 texts into batches and keeps the order', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi.fn(async (_url: string, init: RequestInit) =>
      okResponse(JSON.parse(init.body as string).requests.length),
    );

    const result = await embedTexts(
      Array.from({ length: 250 }, (_, i) => `t${i}`),
      'RETRIEVAL_DOCUMENT',
      { fetchImpl: fetchImpl as never },
    );

    expect(result).toHaveLength(250);
    expect(
      fetchImpl.mock.calls.map(([, init]) => JSON.parse(init.body as string).requests.length),
    ).toEqual([100, 100, 50]);
  });

  it('retries on rate limits and then succeeds', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(new Response('{}', { status: 429 }))
      .mockResolvedValueOnce(okResponse(1));

    await expect(embedTexts(['q'], 'RETRIEVAL_QUERY', { fetchImpl, sleep })).resolves.toHaveLength(
      1,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledTimes(1);
  });

  it('gives up after repeated rate limits with a friendly message', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi.fn(async () => new Response('{}', { status: 429 }));

    await expect(embedTexts(['q'], 'RETRIEVAL_QUERY', { fetchImpl, sleep })).rejects.toMatchObject({
      statusCode: 503,
      message: 'Limite de uso da IA atingido. Tente novamente em alguns minutos.',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(3);
  });

  it('never exposes the provider error message', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: 'API key not valid. key=AIza...' } }), {
          status: 400,
        }),
    );

    const error = await embedTexts(['q'], 'RETRIEVAL_QUERY', { fetchImpl, sleep }).catch((e) => e);
    expect(error.statusCode).toBe(503);
    expect(error.message).not.toMatch(/key/i);
  });

  it('rejects vectors with the wrong dimension', async () => {
    const { embedTexts } = await load();
    const fetchImpl = vi.fn(
      async () =>
        new Response(JSON.stringify({ embeddings: [{ values: [0.1, 0.2] }] }), { status: 200 }),
    );

    await expect(embedTexts(['q'], 'RETRIEVAL_QUERY', { fetchImpl })).rejects.toMatchObject({
      statusCode: 503,
    });
  });

  it('fails fast when the key is not configured', async () => {
    const { embedTexts } = await load('');
    const fetchImpl = vi.fn();

    await expect(embedTexts(['q'], 'RETRIEVAL_QUERY', { fetchImpl })).rejects.toThrow(
      'O serviço de IA não está configurado. Avise o administrador.',
    );
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('formats vectors for pgvector', async () => {
    const { toPgVector } = await load();
    expect(toPgVector([0.5, -1, 0])).toBe('[0.5,-1,0]');
  });
});

import { afterEach, describe, expect, it, vi } from 'vitest';

async function load(key = 'test-key') {
  vi.resetModules();
  vi.stubEnv('GEMINI_API_KEY', key);
  return import('../src/services/ai/gemini-chat.js');
}

const ok = (text: string, finishReason = 'STOP') =>
  new Response(
    JSON.stringify({
      candidates: [
        { finishReason, content: { parts: [{ text: 'pensando', thought: true }, { text }] } },
      ],
      usageMetadata: { promptTokenCount: 10, candidatesTokenCount: 5 },
    }),
    { status: 200 },
  );
const status = (code: number) =>
  new Response(JSON.stringify({ error: { status: 'X', message: 'segredo do provedor' } }), {
    status: code,
  });

const request = { system: 'sys', turns: [{ role: 'user' as const, text: 'oi' }], schema: {} };
const sleep = vi.fn(async (_ms: number) => undefined);

afterEach(() => {
  vi.unstubAllEnvs();
  sleep.mockClear();
});

describe('generateJson', () => {
  it('returns the answer text without thoughts, the model and usage', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi.fn(async () => ok('{"answer":"x"}'));

    const result = await generateJson(request, { fetchImpl, sleep, models: ['m1'] });

    expect(result).toEqual({
      json: '{"answer":"x"}',
      model: 'm1',
      usage: { promptTokens: 10, outputTokens: 5 },
    });
    const [, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    const body = JSON.parse(String(init.body));
    expect(body.generationConfig).toMatchObject({
      responseMimeType: 'application/json',
      thinkingConfig: { thinkingLevel: 'LOW' },
    });
    expect(body.systemInstruction.parts[0].text).toBe('sys');
  });

  it('falls back to the second model when the first is overloaded', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi
      .fn()
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(status(503))
      .mockResolvedValueOnce(ok('{}'));

    const result = await generateJson(request, { fetchImpl, sleep, models: ['busy', 'backup'] });

    expect(result.model).toBe('backup');
    expect(String(fetchImpl.mock.calls[3]![0])).toContain('/models/backup:generateContent');
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([2000, 4000]);
  });

  it('skips retries on a model without quota', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi.fn().mockResolvedValueOnce(status(429)).mockResolvedValueOnce(ok('{}'));

    const result = await generateJson(request, { fetchImpl, sleep, models: ['noquota', 'backup'] });

    expect(result.model).toBe('backup');
    expect(fetchImpl).toHaveBeenCalledTimes(2);
  });

  it('reports the quota problem when every model is out of quota', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi.fn(async () => status(429));

    await expect(generateJson(request, { fetchImpl, sleep, models: ['a', 'b'] })).rejects.toThrow(
      'Limite de uso da IA atingido. Tente novamente mais tarde.',
    );
  });

  it('does not retry client errors nor expose provider messages', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi.fn(async () => status(400));

    const error = await generateJson(request, { fetchImpl, sleep, models: ['a', 'b'] }).catch(
      (e) => e,
    );
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(error.statusCode).toBe(503);
    expect(error.message).not.toContain('segredo');
  });

  it('rejects truncated or blocked answers', async () => {
    const { generateJson } = await load();
    const fetchImpl = vi.fn(async () => ok('{"answer":"incompl', 'MAX_TOKENS'));

    await expect(generateJson(request, { fetchImpl, sleep, models: ['a'] })).rejects.toThrow(
      'O tutor não conseguiu formular uma resposta. Reformule a pergunta.',
    );
  });

  it('gives up once the total time budget is spent, even with retries left', async () => {
    const { generateJson } = await load();
    let clock = 0;
    const now = vi.spyOn(Date, 'now').mockImplementation(() => clock);
    const fetchImpl = vi.fn(async () => {
      clock += 100_000; // each attempt "takes" 100 s
      return status(503);
    });

    await expect(
      generateJson(request, { fetchImpl, sleep, models: ['a', 'b'] }),
    ).rejects.toMatchObject({
      statusCode: 503,
    });
    // 6 attempts were allowed; the budget (150 s) stops it after 2.
    expect(fetchImpl).toHaveBeenCalledTimes(2);
    now.mockRestore();
  });

  it('fails fast without an API key', async () => {
    const { generateJson } = await load('');
    const fetchImpl = vi.fn();

    await expect(generateJson(request, { fetchImpl, models: ['a'] })).rejects.toMatchObject({
      statusCode: 503,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});

import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
/** Limit of the batchEmbedContents endpoint (checked against the live API). */
export const MAX_BATCH = 100;
const TIMEOUT_MS = 30_000;
const MAX_ATTEMPTS = 3;

export type EmbeddingTask = 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY';

export interface EmbedOptions {
  /** Document title (improves RETRIEVAL_DOCUMENT embeddings). */
  title?: string;
  /** Injected in tests. */
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

interface BatchResponse {
  embeddings?: { values?: number[] }[];
  error?: { code?: number; status?: string; message?: string };
}

const unavailable = (message = 'O serviço de IA está indisponível no momento. Tente novamente.') =>
  new AppError(503, 'SERVICE_UNAVAILABLE', message);

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function requireKey(): string {
  if (!env.GEMINI_API_KEY) {
    throw unavailable('O serviço de IA não está configurado. Avise o administrador.');
  }
  return env.GEMINI_API_KEY;
}

/** One batch call with retries on rate limits and transient server errors. */
async function embedBatch(
  texts: string[],
  task: EmbeddingTask,
  { title, fetchImpl = fetch, sleep = defaultSleep }: EmbedOptions,
): Promise<number[][]> {
  const model = `models/${env.GEMINI_EMBEDDING_MODEL}`;
  const body = JSON.stringify({
    requests: texts.map((text) => ({
      model,
      content: { parts: [{ text }] },
      embedContentConfig: {
        taskType: task,
        outputDimensionality: env.GEMINI_EMBEDDING_DIMENSIONS,
        ...(title && task === 'RETRIEVAL_DOCUMENT' && { title }),
      },
    })),
  });

  for (let attempt = 1; ; attempt++) {
    let response: Response;
    try {
      response = await fetchImpl(`${API_BASE}/${model}:batchEmbedContents`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': requireKey() },
        body,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (attempt < MAX_ATTEMPTS) {
        await sleep(attempt * 1000);
        continue;
      }
      logger.error({ err: error }, 'Gemini embeddings unreachable');
      throw unavailable();
    }

    const payload = (await response.json().catch(() => ({}))) as BatchResponse;
    const retryable = response.status === 429 || response.status >= 500;
    if (!response.ok && retryable && attempt < MAX_ATTEMPTS) {
      await sleep(attempt * 2000);
      continue;
    }
    if (!response.ok) {
      // Never forward provider messages to users; log a short summary only.
      logger.error(
        { status: response.status, providerStatus: payload.error?.status },
        'Gemini embeddings request failed',
      );
      if (response.status === 429) {
        throw unavailable('Limite de uso da IA atingido. Tente novamente em alguns minutos.');
      }
      throw unavailable();
    }

    const vectors = (payload.embeddings ?? []).map((item) => item.values ?? []);
    const valid =
      vectors.length === texts.length &&
      vectors.every((vector) => vector.length === env.GEMINI_EMBEDDING_DIMENSIONS);
    if (!valid) {
      logger.error(
        { expected: texts.length, received: vectors.length, dims: vectors[0]?.length },
        'Unexpected embeddings response',
      );
      throw unavailable();
    }
    return vectors;
  }
}

/**
 * Embeds texts with the configured Gemini model, in batches of at most 100.
 * Vectors have GEMINI_EMBEDDING_DIMENSIONS values (same as the pgvector column).
 */
export async function embedTexts(
  texts: string[],
  task: EmbeddingTask,
  options: EmbedOptions = {},
): Promise<number[][]> {
  requireKey();
  const vectors: number[][] = [];
  for (let start = 0; start < texts.length; start += MAX_BATCH) {
    vectors.push(...(await embedBatch(texts.slice(start, start + MAX_BATCH), task, options)));
  }
  return vectors;
}

/** pgvector text format: "[0.1,0.2,...]". */
export const toPgVector = (vector: number[]) => `[${vector.join(',')}]`;

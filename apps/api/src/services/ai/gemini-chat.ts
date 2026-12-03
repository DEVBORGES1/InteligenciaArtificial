import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TIMEOUT_MS = 90_000;
const ATTEMPTS_PER_MODEL = 3;
/** Total time budget for one call (all models and retries), so a request never hangs for minutes. */
const DEADLINE_MS = 150_000;

export interface ChatTurn {
  role: 'user' | 'model';
  text: string;
}

export interface GenerateJsonRequest {
  system: string;
  turns: ChatTurn[];
  /** JSON Schema of the expected answer (sent as responseJsonSchema). */
  schema: Record<string, unknown>;
  /** Output limit; defaults to 4096 (enough for a chat answer). */
  maxOutputTokens?: number;
}

export interface GenerateJsonResult {
  /** Raw JSON text produced by the model (validate before use). */
  json: string;
  model: string;
  usage: { promptTokens: number | null; outputTokens: number | null };
}

export interface GenerateOptions {
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
  models?: string[];
}

interface GenerateResponse {
  candidates?: {
    finishReason?: string;
    content?: { parts?: { text?: string; thought?: boolean }[] };
  }[];
  promptFeedback?: { blockReason?: string };
  usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
  error?: { status?: string };
}

const unavailable = (
  message = 'O tutor está indisponível no momento. Tente novamente em instantes.',
) => new AppError(503, 'SERVICE_UNAVAILABLE', message);

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Busy (503), out of quota (429) or failing (5xx): worth another attempt or model. */
const isRetryable = (status: number) => status === 429 || status >= 500;

/**
 * Asks a Gemini model for a JSON answer. Tries the configured chat model and,
 * when it is overloaded or out of quota, the fallback model. Provider error
 * messages are logged in short form and never returned to users.
 */
export async function generateJson(
  request: GenerateJsonRequest,
  {
    fetchImpl = fetch,
    sleep = defaultSleep,
    models = [env.GEMINI_CHAT_MODEL, env.GEMINI_CHAT_FALLBACK_MODEL].filter(
      (model): model is string => Boolean(model),
    ),
  }: GenerateOptions = {},
): Promise<GenerateJsonResult> {
  if (!env.GEMINI_API_KEY) {
    throw unavailable('O serviço de IA não está configurado. Avise o administrador.');
  }

  const body = JSON.stringify({
    systemInstruction: { parts: [{ text: request.system }] },
    contents: request.turns.map((turn) => ({ role: turn.role, parts: [{ text: turn.text }] })),
    generationConfig: {
      responseMimeType: 'application/json',
      responseJsonSchema: request.schema,
      // LOW is accepted by the 3.x flash models (MINIMAL is not by every one).
      thinkingConfig: { thinkingLevel: 'LOW' },
      maxOutputTokens: request.maxOutputTokens ?? 4096,
    },
  });

  let lastStatus = 0;
  const startedAt = Date.now();
  const remaining = () => DEADLINE_MS - (Date.now() - startedAt);
  for (const model of [...new Set(models)]) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      if (remaining() <= 0) throw unavailable();
      let response: Response;
      try {
        response = await fetchImpl(`${API_BASE}/models/${model}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body,
          signal: AbortSignal.timeout(Math.min(TIMEOUT_MS, Math.max(remaining(), 1000))),
        });
      } catch (error) {
        logger.warn({ model, errorName: (error as Error).name }, 'Gemini chat request failed');
        lastStatus = 0;
        if (attempt < ATTEMPTS_PER_MODEL) await sleep(2000);
        continue;
      }

      const payload = (await response.json().catch(() => ({}))) as GenerateResponse;
      if (!response.ok) {
        lastStatus = response.status;
        logger.warn(
          { model, status: response.status, providerStatus: payload.error?.status },
          'Gemini chat request rejected',
        );
        if (!isRetryable(response.status)) throw unavailable();
        // Out of quota does not recover in seconds: go straight to the next model.
        if (response.status === 429) break;
        if (attempt < ATTEMPTS_PER_MODEL) await sleep(2000 * attempt);
        continue;
      }

      const candidate = payload.candidates?.[0];
      const text = (candidate?.content?.parts ?? [])
        .filter((part) => !part.thought)
        .map((part) => part.text ?? '')
        .join('');
      if (!text || candidate?.finishReason !== 'STOP') {
        logger.warn(
          {
            model,
            finishReason: candidate?.finishReason,
            blockReason: payload.promptFeedback?.blockReason,
          },
          'Gemini chat returned no usable answer',
        );
        throw unavailable('O tutor não conseguiu formular uma resposta. Reformule a pergunta.');
      }

      return {
        json: text,
        model,
        usage: {
          promptTokens: payload.usageMetadata?.promptTokenCount ?? null,
          outputTokens: payload.usageMetadata?.candidatesTokenCount ?? null,
        },
      };
    }
  }

  throw lastStatus === 429
    ? unavailable('Limite de uso da IA atingido. Tente novamente mais tarde.')
    : unavailable();
}

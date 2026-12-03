import { randomUUID } from 'node:crypto';
import type { DbClient } from '../../config/supabase.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { sourcesRepository, type SourceDto } from '../../repositories/sources.repository.js';
import { AppError } from '../../utils/app-error.js';
import { detectFileType } from '../../utils/file-type.js';
import { assertPublicHttpUrl } from '../../utils/url-guard.js';
import { processingQueue } from './processing-queue.js';
import { sourceStorage, sourceStoragePath } from './storage.js';

export interface SourceContext {
  db: DbClient;
  userId: string;
  accessToken: string;
}

const INTERRUPTED =
  'O processamento foi interrompido (o servidor reiniciou). Use "Reprocessar" para tentar de novo.';
// A job never outlives its function (maxDuration 300 s on Vercel), and another
// instance may be running it: only past this window is a source lost.
const INTERRUPTED_AFTER_MS = 6 * 60_000;

async function requireNotebook(db: DbClient, notebookId: string) {
  const notebook = await notebooksRepository.findById(db, notebookId);
  if (!notebook) throw AppError.notFound('Caderno não encontrado.');
  return notebook;
}

/** Sources stuck in pending/processing without a job (lost on restart) become failed. */
async function recoverInterrupted(db: DbClient, source: SourceDto): Promise<SourceDto> {
  const inFlight = source.status === 'pending' || source.status === 'processing';
  const stale = Date.now() - new Date(source.updatedAt).getTime() > INTERRUPTED_AFTER_MS;
  if (!inFlight || !stale || processingQueue.isTracked(source.id)) return source;
  return (
    (await sourcesRepository.update(db, source.id, {
      status: 'failed',
      error_message: INTERRUPTED,
    })) ?? source
  );
}

function enqueue(ctx: SourceContext, sourceId: string) {
  processingQueue.enqueue({ sourceId, accessToken: ctx.accessToken });
}

const touchNotebook = (db: DbClient, notebookId: string) =>
  notebooksRepository.update(db, notebookId, {});

export const sourcesService = {
  async list(ctx: SourceContext, notebookId: string): Promise<SourceDto[]> {
    await requireNotebook(ctx.db, notebookId);
    const sources = await sourcesRepository.listByNotebook(ctx.db, notebookId);
    return Promise.all(sources.map((source) => recoverInterrupted(ctx.db, source)));
  },

  async get(ctx: SourceContext, id: string): Promise<SourceDto> {
    const source = await sourcesRepository.findById(ctx.db, id);
    if (!source) throw AppError.notFound('Fonte não encontrada.');
    return recoverInterrupted(ctx.db, source);
  },

  async addFile(
    ctx: SourceContext,
    notebookId: string,
    file: { originalname: string; mimetype: string; buffer: Buffer; size: number },
  ): Promise<SourceDto> {
    await requireNotebook(ctx.db, notebookId);
    const detected = detectFileType(file.originalname, file.mimetype, file.buffer);

    const id = randomUUID();
    const storagePath = sourceStoragePath(ctx.userId, notebookId, id, detected.extension);
    await sourceStorage.upload(ctx.db, storagePath, file.buffer, detected.mime);

    let source: SourceDto;
    try {
      source = await sourcesRepository.create(ctx.db, {
        id,
        user_id: ctx.userId,
        notebook_id: notebookId,
        title: file.originalname.trim().slice(0, 300) || `Arquivo .${detected.extension}`,
        type: detected.kind,
        storage_path: storagePath,
        original_url: null,
        mime_type: detected.mime,
        size_bytes: file.size,
      });
    } catch (error) {
      await sourceStorage.removeQuietly(ctx.db, [storagePath]);
      throw error;
    }

    await touchNotebook(ctx.db, notebookId);
    enqueue(ctx, source.id);
    return source;
  },

  async addUrl(
    ctx: SourceContext,
    notebookId: string,
    input: { url: string; title?: string | undefined },
  ): Promise<SourceDto> {
    await requireNotebook(ctx.db, notebookId);
    // Early feedback; the fetch re-validates every hop and the connected address.
    const url = (await assertPublicHttpUrl(input.url)).toString();

    const source = await sourcesRepository.create(ctx.db, {
      id: randomUUID(),
      user_id: ctx.userId,
      notebook_id: notebookId,
      // Without a title, the URL is used until the page title is known.
      title: input.title || url.slice(0, 300),
      type: 'url',
      storage_path: null,
      original_url: url,
      mime_type: null,
      size_bytes: null,
    });

    await touchNotebook(ctx.db, notebookId);
    enqueue(ctx, source.id);
    return source;
  },

  async rename(ctx: SourceContext, id: string, title: string): Promise<SourceDto> {
    const source = await sourcesRepository.update(ctx.db, id, { title });
    if (!source) throw AppError.notFound('Fonte não encontrada.');
    return source;
  },

  async remove(ctx: SourceContext, id: string): Promise<void> {
    const removed = await sourcesRepository.remove(ctx.db, id);
    if (!removed) throw AppError.notFound('Fonte não encontrada.');
    if (removed.storagePath) await sourceStorage.removeQuietly(ctx.db, [removed.storagePath]);
  },

  async reprocess(ctx: SourceContext, id: string): Promise<SourceDto> {
    const current = await sourcesRepository.findById(ctx.db, id);
    if (!current) throw AppError.notFound('Fonte não encontrada.');
    if (processingQueue.isTracked(id)) {
      throw new AppError(409, 'CONFLICT', 'Esta fonte já está sendo processada.');
    }
    const source = await sourcesRepository.update(ctx.db, id, {
      status: 'pending',
      error_message: null,
    });
    if (!source) throw AppError.notFound('Fonte não encontrada.');
    enqueue(ctx, id);
    return source;
  },
};

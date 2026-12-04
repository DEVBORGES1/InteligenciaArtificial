import { randomUUID } from 'node:crypto';
import type { DbClient } from '../../config/supabase.js';
import { notebooksRepository } from '../../repositories/notebooks.repository.js';
import { sourcesRepository, type SourceDto } from '../../repositories/sources.repository.js';
import { AppError } from '../../utils/app-error.js';
import { env } from '../../config/env.js';
import {
  detectFileType,
  extensionKind,
  fileTooLarge,
  type DetectedFile,
} from '../../utils/file-type.js';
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

/** Saves a stored file as a source, touches the notebook and queues processing. */
async function registerFile(
  ctx: SourceContext,
  notebookId: string,
  file: { id: string; fileName: string; detected: DetectedFile; storagePath: string; size: number },
): Promise<SourceDto> {
  const source = await sourcesRepository.create(ctx.db, {
    id: file.id,
    user_id: ctx.userId,
    notebook_id: notebookId,
    title: file.fileName.trim().slice(0, 300) || `Arquivo .${file.detected.extension}`,
    type: file.detected.kind,
    storage_path: file.storagePath,
    original_url: null,
    mime_type: file.detected.mime,
    size_bytes: file.size,
  });
  await touchNotebook(ctx.db, notebookId);
  enqueue(ctx, source.id);
  return source;
}

const VIDEO_HOSTS = ['youtube.com', 'youtu.be', 'youtube-nocookie.com', 'vimeo.com'];

/**
 * Video pages hold almost no readable text (the content is in the video), so
 * importing them would index menus and boilerplate as if it were the material.
 */
export function isVideoPage(raw: string): boolean {
  try {
    const host = new URL(raw).hostname.toLowerCase();
    return VIDEO_HOSTS.some((video) => host === video || host.endsWith(`.${video}`));
  } catch {
    return false;
  }
}

export const sourcesService = {
  async list(ctx: SourceContext, notebookId: string): Promise<SourceDto[]> {
    await requireNotebook(ctx.db, notebookId);
    const sources = await sourcesRepository.listByNotebook(ctx.db, notebookId);
    return Promise.all(sources.map((source) => recoverInterrupted(ctx.db, source)));
  },

  /** Sources of all notebooks (library view). */
  async listAll(ctx: SourceContext): Promise<SourceDto[]> {
    const sources = await sourcesRepository.listAll(ctx.db, ctx.userId);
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

    try {
      return await registerFile(ctx, notebookId, {
        id,
        fileName: file.originalname,
        detected,
        storagePath,
        size: file.size,
      });
    } catch (error) {
      await sourceStorage.removeQuietly(ctx.db, [storagePath]);
      throw error;
    }
  },

  /**
   * Direct upload, step 1: validates name and size and reserves the storage path
   * the browser uploads to (functions cannot receive large request bodies).
   */
  async createUpload(
    ctx: SourceContext,
    notebookId: string,
    input: { fileName: string; size: number },
  ): Promise<{ sourceId: string; path: string; contentType: string }> {
    await requireNotebook(ctx.db, notebookId);
    const { extension, mime } = extensionKind(input.fileName);
    if (input.size > env.MAX_UPLOAD_SIZE_MB * 1024 * 1024) throw fileTooLarge();
    const sourceId = randomUUID();
    return {
      sourceId,
      path: sourceStoragePath(ctx.userId, notebookId, sourceId, extension),
      // The bucket only accepts these types; browsers may send none (e.g. .md on Windows).
      contentType: mime,
    };
  },

  /**
   * Direct upload, step 2: checks the uploaded object (the path is always
   * recomputed here, never taken from the client) and registers the source.
   */
  async completeUpload(
    ctx: SourceContext,
    notebookId: string,
    sourceId: string,
    input: { fileName: string },
  ): Promise<SourceDto> {
    await requireNotebook(ctx.db, notebookId);
    const { extension } = extensionKind(input.fileName);
    const storagePath = sourceStoragePath(ctx.userId, notebookId, sourceId, extension);

    const buffer = await sourceStorage.downloadIfExists(ctx.db, storagePath);
    if (!buffer) throw AppError.badRequest('O arquivo não foi enviado. Tente novamente.');

    let detected: DetectedFile;
    try {
      // The declared type is unknown here: the content signature decides.
      detected = detectFileType(input.fileName, '', buffer);
    } catch (error) {
      await sourceStorage.removeQuietly(ctx.db, [storagePath]);
      throw error;
    }

    // On failure (e.g. 409, already registered) the file stays: it may belong
    // to the source created by the first call.
    return registerFile(ctx, notebookId, {
      id: sourceId,
      fileName: input.fileName,
      detected,
      storagePath,
      size: buffer.length,
    });
  },

  async addUrl(
    ctx: SourceContext,
    notebookId: string,
    input: { url: string; title?: string | undefined },
  ): Promise<SourceDto> {
    await requireNotebook(ctx.db, notebookId);
    if (isVideoPage(input.url)) {
      throw AppError.badRequest(
        'Vídeos ainda não são suportados: só o texto da página seria lido. Envie a transcrição em TXT, Markdown ou PDF.',
      );
    }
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

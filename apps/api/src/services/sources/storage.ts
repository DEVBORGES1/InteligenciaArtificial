import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import type { DbClient } from '../../config/supabase.js';
import { AppError } from '../../utils/app-error.js';

/**
 * Private bucket. Paths are `{user_id}/{notebook_id}/{source_id}/file.{ext}`;
 * Storage policies only allow a user inside their own `{user_id}/` folder.
 */
export function sourceStoragePath(
  userId: string,
  notebookId: string,
  sourceId: string,
  extension: string,
): string {
  return `${userId}/${notebookId}/${sourceId}/file.${extension}`;
}

const bucket = (db: DbClient) => db.storage.from(env.SUPABASE_STORAGE_BUCKET);

const storageFailure = (message: string, error: unknown) => {
  logger.error({ err: error }, message);
  return new AppError(503, 'SERVICE_UNAVAILABLE', 'Armazenamento indisponível no momento.');
};

export const sourceStorage = {
  async upload(db: DbClient, path: string, file: Buffer, contentType: string): Promise<void> {
    const { error } = await bucket(db).upload(path, file, { contentType, upsert: false });
    if (error) throw storageFailure('Storage upload failed', error);
  },

  async download(db: DbClient, path: string): Promise<Buffer> {
    const { data, error } = await bucket(db).download(path);
    if (error || !data) throw storageFailure('Storage download failed', error);
    return Buffer.from(await data.arrayBuffer());
  },

  /** Like `download`, but `null` when the object does not exist (upload never finished). */
  async downloadIfExists(db: DbClient, path: string): Promise<Buffer | null> {
    const { data, error } = await bucket(db).download(path);
    if (error) {
      // Supabase answers a missing object with 404 (older versions: 400 + statusCode "404").
      if (error.status === 404 || error.statusCode === '404') return null;
      throw storageFailure('Storage download failed', error);
    }
    return data ? Buffer.from(await data.arrayBuffer()) : null;
  },

  /** Best effort: a leftover file must not make the user-facing action fail. */
  async removeQuietly(db: DbClient, paths: string[]): Promise<void> {
    if (paths.length === 0) return;
    const { error } = await bucket(db).remove(paths);
    if (error) logger.warn({ err: error, count: paths.length }, 'Storage cleanup failed');
  },
};

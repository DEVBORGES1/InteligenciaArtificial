import { env } from '../../config/env.js';
import { bucketStorage } from '../storage/bucket.js';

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

export const sourceStorage = bucketStorage(() => env.SUPABASE_STORAGE_BUCKET);

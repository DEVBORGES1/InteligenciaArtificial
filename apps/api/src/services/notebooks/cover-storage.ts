import { env } from '../../config/env.js';
import { bucketStorage } from '../storage/bucket.js';

/** Files of one cover upload. Only `original` is required; the reduced versions are optional. */
export type CoverFile = 'original' | 'thumb' | 'display';

export const COVER_VARIANTS = ['thumb', 'display'] as const;

/** Every name a cover file can have (used to clean a folder without listing each file). */
export const COVER_FILE_NAMES = [
  'original.jpg',
  'original.png',
  'original.webp',
  'thumb.webp',
  'display.webp',
];

export const coverFolder = (userId: string, notebookId: string) => `${userId}/${notebookId}`;

/**
 * Public bucket. `{user_id}/{notebook_id}/{upload_id}/original.{ext}` keeps the
 * file exactly as sent; `thumb.webp` and `display.webp` are reduced copies.
 * Every upload has its own random folder, so a URL never changes content and can
 * be cached forever.
 */
export function coverStoragePath(
  userId: string,
  notebookId: string,
  uploadId: string,
  file: CoverFile,
  extension = 'webp',
): string {
  const name = file === 'original' ? `original.${extension}` : `${file}.webp`;
  return `${coverFolder(userId, notebookId)}/${uploadId}/${name}`;
}

/** Upload folder (`{user}/{notebook}/{upload}`) of a stored cover path. */
export const uploadFolderOf = (path: string) => path.split('/').slice(0, 3).join('/');

/** Public CDN URL of a cover file (no request needed: the bucket is public). */
export function coverPublicUrl(path: string): string {
  const base = (env.SUPABASE_URL ?? '').replace(/\/+$/, '');
  const encoded = path.split('/').map(encodeURIComponent).join('/');
  return `${base}/storage/v1/object/public/${encodeURIComponent(env.COVER_STORAGE_BUCKET)}/${encoded}`;
}

export const coverStorage = bucketStorage(() => env.COVER_STORAGE_BUCKET);

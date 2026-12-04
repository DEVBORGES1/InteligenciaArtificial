import { randomUUID } from 'node:crypto';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import type { DbClient } from '../../config/supabase.js';
import {
  notebooksRepository,
  type CoverColumns,
  type NotebookDto,
} from '../../repositories/notebooks.repository.js';
import { AppError } from '../../utils/app-error.js';
import { detectCoverImage, detectImage, extensionForMime } from '../../utils/image-type.js';
import { assertPublicHttpUrl } from '../../utils/url-guard.js';
import { fetchPublicImage } from '../sources/url-fetcher.js';
import {
  COVER_FILE_NAMES,
  COVER_VARIANTS,
  coverFolder,
  coverStorage,
  coverStoragePath,
  uploadFolderOf,
} from './cover-storage.js';

export interface CoverContext {
  db: DbClient;
  userId: string;
}

interface Position {
  positionX: number;
  positionY: number;
}

const NOT_FOUND = 'Caderno não encontrado.';
/** Reduced versions are made by the browser; anything bigger is not a thumbnail. */
const MAX_VARIANT_BYTES = 2 * 1024 * 1024;
/**
 * The imported image goes back to the browser in the response body, and Vercel
 * Functions cannot answer with more than ~4.5 MB.
 */
const MAX_IMPORT_BYTES = Math.min(env.COVER_MAX_UPLOAD_MB, 4) * 1024 * 1024;

const maxBytes = () => env.COVER_MAX_UPLOAD_MB * 1024 * 1024;

const tooLarge = () =>
  new AppError(
    413,
    'PAYLOAD_TOO_LARGE',
    `A imagem excede o limite de ${env.COVER_MAX_UPLOAD_MB} MB.`,
  );

const NO_COVER: Omit<CoverColumns, 'cover_position_x' | 'cover_position_y'> = {
  cover_preset: null,
  cover_path: null,
  cover_thumb_path: null,
  cover_display_path: null,
};

async function requireCover(db: DbClient, notebookId: string): Promise<CoverColumns> {
  const cover = await notebooksRepository.findCover(db, notebookId);
  if (!cover) throw AppError.notFound(NOT_FOUND);
  return cover;
}

/**
 * Removes every upload folder of the notebook except `keep` (the cover now in
 * use): the previous cover and uploads that were started but never completed.
 * Runs only after the database already points to the new state.
 */
async function sweepUnusedUploads(
  ctx: CoverContext,
  notebookId: string,
  keep: string[] = [],
): Promise<void> {
  const folder = coverFolder(ctx.userId, notebookId);
  const used = new Set(keep);
  const uploads = await coverStorage.listNames(ctx.db, folder);
  const stale = uploads
    .map((name) => `${folder}/${name}`)
    .filter((uploadFolder) => !used.has(uploadFolder));
  // Storage has no folders: removing every possible file name empties one.
  const paths = stale.flatMap((uploadFolder) =>
    COVER_FILE_NAMES.map((name) => `${uploadFolder}/${name}`),
  );
  await coverStorage.removeQuietly(ctx.db, paths);
}

/** Validates an optional reduced version; an unusable one is discarded (the original is used). */
async function checkedVariant(db: DbClient, path: string): Promise<string | null> {
  const buffer = await coverStorage.downloadIfExists(db, path);
  if (!buffer) return null;
  try {
    if (buffer.length > MAX_VARIANT_BYTES) throw new Error('variant too large');
    if (detectImage(buffer).format !== 'webp') throw new Error('variant is not webp');
    return path;
  } catch (error) {
    logger.warn({ err: error }, 'Discarding invalid cover variant');
    await coverStorage.removeQuietly(db, [path]);
    return null;
  }
}

export const coverService = {
  /**
   * Direct upload, step 1: checks type and size and reserves the paths the
   * browser uploads to (the original and, optionally, two reduced versions).
   */
  async createUpload(
    ctx: CoverContext,
    notebookId: string,
    input: { contentType: string; size: number },
  ) {
    await requireCover(ctx.db, notebookId);
    const extension = extensionForMime(input.contentType);
    if (!extension) {
      throw new AppError(
        415,
        'UNSUPPORTED_MEDIA_TYPE',
        'Formato não suportado. Envie JPG, PNG ou WEBP.',
      );
    }
    if (input.size > maxBytes()) throw tooLarge();

    const uploadId = randomUUID();
    const path = (file: 'original' | 'thumb' | 'display') =>
      coverStoragePath(ctx.userId, notebookId, uploadId, file, extension);
    return {
      uploadId,
      bucket: env.COVER_STORAGE_BUCKET,
      extension,
      maxBytes: maxBytes(),
      maxVariantBytes: MAX_VARIANT_BYTES,
      original: {
        path: path('original'),
        contentType: extension === 'jpg' ? 'image/jpeg' : `image/${extension}`,
      },
      thumb: { path: path('thumb'), contentType: 'image/webp' },
      display: { path: path('display'), contentType: 'image/webp' },
    };
  },

  /**
   * Direct upload, step 2: checks the uploaded original by its content (the
   * paths are always recomputed here, never taken from the client), saves the
   * cover and removes the previous one. A rejected upload leaves no file behind.
   */
  async completeUpload(
    ctx: CoverContext,
    notebookId: string,
    uploadId: string,
    input: { extension: 'jpg' | 'png' | 'webp' } & Position,
  ): Promise<NotebookDto> {
    await requireCover(ctx.db, notebookId);
    const originalPath = coverStoragePath(
      ctx.userId,
      notebookId,
      uploadId,
      'original',
      input.extension,
    );
    const variantPaths = COVER_VARIANTS.map((variant) =>
      coverStoragePath(ctx.userId, notebookId, uploadId, variant),
    );
    const discardUpload = () => coverStorage.removeQuietly(ctx.db, [originalPath, ...variantPaths]);

    const original = await coverStorage.downloadIfExists(ctx.db, originalPath);
    if (!original) {
      await discardUpload();
      throw AppError.badRequest('A imagem não foi enviada. Tente novamente.');
    }

    try {
      if (original.length > maxBytes()) throw tooLarge();
      const image = detectCoverImage(original);
      if (image.extension !== input.extension) {
        throw AppError.badRequest('O conteúdo do arquivo não corresponde ao formato informado.');
      }
    } catch (error) {
      await discardUpload();
      throw error;
    }

    const [thumbPath, displayPath] = await Promise.all(
      variantPaths.map((path) => checkedVariant(ctx.db, path)),
    );

    let notebook: NotebookDto | null;
    try {
      notebook = await notebooksRepository.updateCover(ctx.db, notebookId, {
        ...NO_COVER,
        cover_path: originalPath,
        cover_thumb_path: thumbPath ?? null,
        cover_display_path: displayPath ?? null,
        cover_position_x: input.positionX,
        cover_position_y: input.positionY,
      });
    } catch (error) {
      await discardUpload();
      throw error;
    }
    if (!notebook) {
      await discardUpload();
      throw AppError.notFound(NOT_FOUND);
    }

    await sweepUnusedUploads(ctx, notebookId, [uploadFolderOf(originalPath)]);
    return notebook;
  },

  /** Uses one of the DOCSENSE preset covers. */
  async setPreset(
    ctx: CoverContext,
    notebookId: string,
    input: { preset: string } & Position,
  ): Promise<NotebookDto> {
    await requireCover(ctx.db, notebookId);
    const notebook = await notebooksRepository.updateCover(ctx.db, notebookId, {
      ...NO_COVER,
      cover_preset: input.preset,
      cover_position_x: input.positionX,
      cover_position_y: input.positionY,
    });
    if (!notebook) throw AppError.notFound(NOT_FOUND);
    await sweepUnusedUploads(ctx, notebookId);
    return notebook;
  },

  /** Changes only the framing of the current cover. */
  async setPosition(ctx: CoverContext, notebookId: string, input: Position): Promise<NotebookDto> {
    const current = await requireCover(ctx.db, notebookId);
    if (!current.cover_path && !current.cover_preset) {
      throw new AppError(409, 'CONFLICT', 'Este caderno não tem capa.');
    }
    const notebook = await notebooksRepository.updateCover(ctx.db, notebookId, {
      cover_position_x: input.positionX,
      cover_position_y: input.positionY,
    });
    if (!notebook) throw AppError.notFound(NOT_FOUND);
    return notebook;
  },

  /** Removes the cover and its files. Removing an absent cover is not an error. */
  async remove(ctx: CoverContext, notebookId: string): Promise<NotebookDto> {
    await requireCover(ctx.db, notebookId);
    const notebook = await notebooksRepository.updateCover(ctx.db, notebookId, {
      ...NO_COVER,
      cover_position_x: 50,
      cover_position_y: 50,
    });
    if (!notebook) throw AppError.notFound(NOT_FOUND);
    await sweepUnusedUploads(ctx, notebookId);
    return notebook;
  },

  /** Every cover file of a notebook that is being deleted. */
  async removeAllFiles(ctx: CoverContext, notebookId: string): Promise<void> {
    await sweepUnusedUploads(ctx, notebookId);
  },

  /**
   * Downloads an image from a public URL (SSRF-safe) and returns it to the
   * browser (no notebook needed: a cover can be chosen while creating one), which then follows the regular upload flow: preview, framing,
   * reduced versions and the content check on completion.
   */
  async importFromUrl(rawUrl: string): Promise<{ body: Buffer; contentType: string }> {
    // Early feedback; the fetch re-validates every hop and the connected address.
    await assertPublicHttpUrl(rawUrl);
    const fetched = await fetchPublicImage(rawUrl, MAX_IMPORT_BYTES);
    const image = detectCoverImage(fetched.body);
    return { body: fetched.body, contentType: image.mime };
  },
};

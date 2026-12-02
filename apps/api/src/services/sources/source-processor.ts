import { logger } from '../../config/logger.js';
import { createUserClient } from '../../config/supabase.js';
import { extractHtml } from '../../processors/html.js';
import { extractSource, type ExtractionResult, type SourceKind } from '../../processors/index.js';
import { extractText } from '../../processors/text.js';
import { sourcesRepository, type SourceRecord } from '../../repositories/sources.repository.js';
import type { DbClient } from '../../config/supabase.js';
import type { Json } from '../../types/database.js';
import { AppError } from '../../utils/app-error.js';
import { embedTexts, toPgVector } from '../ai/gemini-embeddings.js';
import { chunkSections } from '../documents/chunker.js';
import { sourceStorage } from './storage.js';
import { fetchPublicPage } from './url-fetcher.js';

export interface ProcessingJob {
  sourceId: string;
  /** Access token of the user who asked for the processing (RLS applies). */
  accessToken: string;
}

const MAX_CHUNKS = 5000;
const GENERIC_FAILURE = 'Não foi possível processar a fonte. Tente reprocessar.';

interface Extracted extends ExtractionResult {
  title?: string | null;
  metadata: Record<string, Json>;
}

async function extract(db: DbClient, source: SourceRecord): Promise<Extracted> {
  if (source.type === 'url') {
    if (!source.original_url) throw AppError.badRequest('Fonte sem URL.');
    const page = await fetchPublicPage(source.original_url);
    const metadata = { finalUrl: page.url };
    if (page.contentType === 'text/html' || page.contentType === 'application/xhtml+xml') {
      const html = extractHtml(page.body);
      return { ...html, metadata };
    }
    return { ...extractText(Buffer.from(page.body, 'utf8')), metadata };
  }

  if (!source.storage_path) throw AppError.badRequest('Arquivo da fonte não encontrado.');
  const file = await sourceStorage.download(db, source.storage_path);
  return { ...(await extractSource(source.type as SourceKind, file)), metadata: {} };
}

/** Number of pages (PDF) or slides (PPTX) that had text. */
function countUnits(result: ExtractionResult): number | null {
  const units = result.sections
    .map((section) => section.pageNumber ?? section.slideNumber)
    .filter((value): value is number => value !== undefined);
  return units.length > 0 ? Math.max(...units) : null;
}

/**
 * Extracts, normalizes, chunks and embeds one source, then stores the chunks
 * (with their vectors) and the final status. Errors never escape: they become
 * a sanitized `failed` status.
 */
export async function processSource(job: ProcessingJob): Promise<void> {
  const db = createUserClient(job.accessToken);
  const source = await sourcesRepository.findRecord(db, job.sourceId);
  if (!source) return; // Deleted before processing started.

  await sourcesRepository.update(db, source.id, { status: 'processing', error_message: null });

  try {
    const result = await extract(db, source);
    const chunks = chunkSections(result.sections);
    if (chunks.length === 0) throw AppError.badRequest('A fonte não contém texto.');
    if (chunks.length > MAX_CHUNKS) throw AppError.badRequest('A fonte é grande demais.');

    const vectors = await embedTexts(
      chunks.map((chunk) => chunk.content),
      'RETRIEVAL_DOCUMENT',
      { title: result.title ?? source.title },
    );
    await sourcesRepository.replaceChunks(db, source, chunks, vectors.map(toPgVector));

    // A URL added without a title gets the page title.
    const title =
      source.type === 'url' && source.title === source.original_url && result.title
        ? result.title
        : undefined;

    await sourcesRepository.update(db, source.id, {
      status: 'ready',
      page_count: countUnits(result),
      processed_at: new Date().toISOString(),
      metadata: result.metadata,
      ...(title && { title }),
    });
  } catch (error) {
    const operational = error instanceof AppError && error.statusCode < 500;
    if (!operational) {
      logger.error({ err: error, sourceId: source.id }, 'Source processing failed');
    }
    const message = operational ? error.message : GENERIC_FAILURE;
    try {
      await sourcesRepository.update(db, source.id, {
        status: 'failed',
        error_message: message.slice(0, 1000),
      });
    } catch (updateError) {
      logger.error({ err: updateError, sourceId: source.id }, 'Could not record failure');
    }
  }
}

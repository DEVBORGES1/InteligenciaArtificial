import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
// Static import so the Vercel bundle ships the worker: it sets `globalThis.pdfjsWorker`,
// which pdf.js uses instead of import()-ing the file by a computed path it can't trace.
import 'pdfjs-dist/legacy/build/pdf.worker.mjs';
import { AppError } from '../utils/app-error.js';
import { normalizeText } from './text.js';
import type { ExtractedSection, ExtractionResult } from './types.js';

const MAX_PAGES = 1000;

/** Extracts text page by page so every chunk can cite its page number. */
export async function extractPdf(buffer: Buffer): Promise<ExtractionResult> {
  const loadingTask = getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: false,
    verbosity: 0,
  });

  try {
    const pdf = await loadingTask.promise;
    if (pdf.numPages > MAX_PAGES) throw AppError.badRequest('O PDF tem páginas demais.');

    const sections: ExtractedSection[] = [];
    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = normalizeText(
        content.items.map((item) => ('str' in item ? item.str : '')).join(' '),
      );
      if (text) sections.push({ text, pageNumber });
    }

    if (sections.length === 0) {
      throw AppError.badRequest(
        'O PDF não contém texto extraível (PDFs escaneados não são suportados).',
      );
    }
    return { sections };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw AppError.badRequest('Não foi possível ler o arquivo PDF.');
  } finally {
    await loadingTask.destroy();
  }
}

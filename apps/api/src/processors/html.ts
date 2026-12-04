import { Readability } from '@mozilla/readability';
import { parseHTML } from 'linkedom';
import { AppError } from '../utils/app-error.js';
import { normalizeText } from './text.js';
import type { ExtractionResult } from './types.js';

export interface HtmlExtraction extends ExtractionResult {
  title: string | null;
}

const NOISE = 'script, style, noscript, template, svg, iframe, nav, footer, header, aside, form';

/** Main readable text of a web page (Readability), falling back to the body text. */
export function extractHtml(html: string): HtmlExtraction {
  const { document } = parseHTML(html);
  const pageTitle = document.querySelector('title')?.textContent?.trim() || null;

  let text = '';
  let title = pageTitle;
  try {
    // linkedom implements the DOM subset Readability needs.
    const article = new Readability(document.cloneNode(true) as never).parse();
    if (article?.textContent) {
      text = article.textContent;
      title = article.title?.trim() || pageTitle;
    }
  } catch {
    // Readability can fail on unusual markup; use the fallback below.
  }

  if (!normalizeText(text)) {
    document.querySelectorAll(NOISE).forEach((element: { remove(): void }) => element.remove());
    text = document.body?.textContent ?? '';
  }

  const normalized = normalizeText(text.replace(/[ \t]{2,}/g, ' '));
  if (!normalized) throw AppError.badRequest('A página não contém texto legível.');
  return { sections: [{ text: normalized }], title: title?.slice(0, 300) || null };
}

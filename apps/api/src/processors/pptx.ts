import JSZip from 'jszip';
import { AppError } from '../utils/app-error.js';
import { normalizeText } from './text.js';
import type { ExtractedSection, ExtractionResult } from './types.js';

const MAX_SLIDES = 500;
const SLIDE_PATH = /^ppt\/slides\/slide(\d+)\.xml$/;

const ENTITIES: Record<string, string> = {
  '&amp;': '&',
  '&lt;': '<',
  '&gt;': '>',
  '&quot;': '"',
  '&apos;': "'",
};

function decodeEntities(value: string): string {
  return value.replace(/&(amp|lt|gt|quot|apos);/g, (match) => ENTITIES[match] ?? match);
}

/** Text of a slide: each `<a:p>` paragraph becomes a line made of its `<a:t>` runs. */
function slideText(xml: string): string {
  const paragraphs = xml.match(/<a:p[ >][\s\S]*?<\/a:p>/g) ?? [];
  return paragraphs
    .map((paragraph) =>
      [...paragraph.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)]
        .map((match) => decodeEntities(match[1] ?? ''))
        .join(''),
    )
    .join('\n');
}

export async function extractPptx(buffer: Buffer): Promise<ExtractionResult> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(buffer);
  } catch {
    throw AppError.badRequest('Não foi possível ler o arquivo PPTX.');
  }

  const slides = Object.keys(zip.files)
    .map((name) => ({ name, number: Number(SLIDE_PATH.exec(name)?.[1]) }))
    .filter((slide) => Number.isInteger(slide.number))
    .sort((a, b) => a.number - b.number);

  if (slides.length > MAX_SLIDES) throw AppError.badRequest('A apresentação tem slides demais.');

  const sections: ExtractedSection[] = [];
  for (const slide of slides) {
    const xml = await zip.file(slide.name)?.async('string');
    const text = normalizeText(slideText(xml ?? ''));
    if (text) sections.push({ text, slideNumber: slide.number });
  }

  if (sections.length === 0) throw AppError.badRequest('A apresentação não contém texto.');
  return { sections };
}

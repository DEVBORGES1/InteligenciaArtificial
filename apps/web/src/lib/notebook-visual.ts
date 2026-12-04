/**
 * Visual identity of a notebook (monogram tile and dot color), derived from
 * its id so it is stable across sessions without storing anything.
 */
export interface NotebookHue {
  bg: string;
  fg: string;
  bd: string;
}

export const NOTEBOOK_HUES: readonly NotebookHue[] = [
  { bg: '#2B1A16', fg: '#F08A6E', bd: '#40271F' },
  { bg: '#2A2214', fg: '#E9B55F', bd: '#3D311C' },
  { bg: '#15261C', fg: '#6FCF97', bd: '#1F3829' },
  { bg: '#162130', fg: '#7FAEEA', bd: '#213247' },
  { bg: '#221A2E', fg: '#B79BEA', bd: '#33264A' },
  { bg: '#132626', fg: '#5CC9C0', bd: '#1D3A39' },
];

export function notebookHue(id: string): NotebookHue {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return NOTEBOOK_HUES[hash % NOTEBOOK_HUES.length] ?? NOTEBOOK_HUES[0]!;
}

const STOPWORDS = new Set([
  'a',
  'à',
  'o',
  'e',
  'de',
  'da',
  'do',
  'das',
  'dos',
  'em',
  'na',
  'no',
  'para',
  'com',
  'the',
  'of',
  'and',
]);

/** Two-letter monogram: initials of the first two meaningful words ("Estruturas de Dados" → "ED"). */
export function notebookMonogram(title: string): string {
  const words = title
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/[^\p{L}\p{N}]/gu, ''))
    .filter(Boolean);
  const meaningful = words.filter((word) => !STOPWORDS.has(word.toLowerCase()));
  const pool = meaningful.length > 0 ? meaningful : words;
  if (pool.length === 0) return '··';
  if (pool.length === 1) return pool[0]!.slice(0, 2).toUpperCase();
  return (pool[0]![0]! + pool[1]![0]!).toUpperCase();
}

const relativeFormatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
const percentFormatter = new Intl.NumberFormat('pt-BR', {
  style: 'percent',
  maximumFractionDigits: 0,
});
const numberFormatter = new Intl.NumberFormat('pt-BR');

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ['year', 365 * 24 * 60 * 60],
  ['month', 30 * 24 * 60 * 60],
  ['week', 7 * 24 * 60 * 60],
  ['day', 24 * 60 * 60],
  ['hour', 60 * 60],
  ['minute', 60],
];

/** "há 2 dias", "ontem", "agora mesmo". */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const seconds = Math.round((new Date(iso).getTime() - now.getTime()) / 1000);
  for (const [unit, size] of UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeFormatter.format(Math.round(seconds / size), unit);
    }
  }
  return 'agora mesmo';
}

/** 0.734 → "73%". Returns "—" when there is no value. */
export function formatPercent(ratio: number | null): string {
  return ratio === null ? '—' : percentFormatter.format(ratio);
}

export function formatNumber(value: number): string {
  return numberFormatter.format(value);
}

/** Portuguese pluralization helper: plural(3, 'fonte', 'fontes') → "3 fontes". */
export function plural(count: number, singular: string, pluralForm: string): string {
  return `${formatNumber(count)} ${count === 1 ? singular : pluralForm}`;
}

/** "pág. 2" / "slide 3" for a cited passage, or null when it has no position. */
export function formatLocation(ref: {
  pageNumber: number | null;
  slideNumber: number | null;
}): string | null {
  if (ref.pageNumber !== null) return `pág. ${ref.pageNumber}`;
  if (ref.slideNumber !== null) return `slide ${ref.slideNumber}`;
  return null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Created in the last 24 hours (shows the "Novo" badge). */
export function isNew(iso: string, now: number = Date.now()): boolean {
  return now - new Date(iso).getTime() < DAY_MS;
}

import { WEAK_THRESHOLD } from '@/lib/workspace';
import type { EvolutionPoint } from '@/types/domain';

const GRID = [100, 75, 50, 25, 0];
const TARGET = WEAK_THRESHOLD * 100;
/** Most recent attempts shown; more points would make the labels collide. */
export const MAX_CHART_POINTS = 10;

const shortDate = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: '2-digit' });

/**
 * Line chart of quiz scores (0–100%): SVG line and area, HTML dots with their
 * values, and the 70% target. The values are also listed for screen readers.
 */
export function EvolutionChart({ points: all }: { points: EvolutionPoint[] }) {
  const points = all.slice(-MAX_CHART_POINTS);
  const x = (index: number) => (points.length === 1 ? 50 : (index / (points.length - 1)) * 100);
  const y = (value: number) => 100 - Math.min(100, Math.max(0, value));
  const line = points.map((point, index) => `${x(index)},${y(point.percentage)}`).join(' ');
  const area = `M0,100 L${points
    .map((point, index) => `${x(index)},${y(point.percentage)}`)
    .join(' L')} L100,100 Z`;

  return (
    <figure className="m-0">
      <div aria-hidden className="relative mt-[18px] mr-1.5 ml-[34px] h-[230px]">
        {GRID.map((tick) => (
          <div
            key={tick}
            className="absolute inset-x-0 border-t"
            style={{ top: `${y(tick)}%`, borderColor: '#222' }}
          >
            <span className="absolute -top-[7px] -left-[34px] font-mono text-[10px] text-faint">
              {tick}%
            </span>
          </div>
        ))}
        <div
          className="absolute inset-x-0 border-t border-dashed border-primary-light/70"
          style={{ top: `${y(TARGET)}%` }}
        />
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 size-full overflow-visible"
        >
          <defs>
            <linearGradient id="evolution-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#E53925" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#E53925" stopOpacity="0" />
            </linearGradient>
          </defs>
          {points.length > 1 && <path d={area} fill="url(#evolution-area)" />}
          <polyline
            points={line}
            fill="none"
            stroke="#E53925"
            strokeWidth="2"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
        </svg>
        {points.map((point, index) => (
          <div
            key={point.attemptId}
            title={point.quizTitle}
            className="absolute size-[11px] -translate-1/2 rounded-full border-2 border-primary bg-surface"
            style={{ left: `${x(index)}%`, top: `${y(point.percentage)}%` }}
          >
            <span className="absolute bottom-3.5 left-1/2 -translate-x-1/2 font-mono text-[11px] whitespace-nowrap text-fg">
              {Math.round(point.percentage)}%
            </span>
          </div>
        ))}
      </div>
      <div aria-hidden className="relative mt-2.5 mr-1.5 ml-[34px] h-4">
        {points.map((point, index) => (
          <span
            key={point.attemptId}
            className="absolute -translate-x-1/2 font-mono text-[10px] whitespace-nowrap text-[#777]"
            style={{ left: `${x(index)}%` }}
          >
            {shortDate.format(new Date(point.submittedAt))}
          </span>
        ))}
      </div>
      <figcaption className="mt-2.5 flex items-center gap-1.5 text-[11.5px] text-[#777]">
        <span className="w-3.5 border-t border-dashed border-primary-light" aria-hidden />
        {TARGET}% · abaixo disso o assunto entra nas recomendações
      </figcaption>
      <ol className="sr-only" aria-label="Notas dos simulados">
        {points.map((point) => (
          <li key={point.attemptId}>
            {point.quizTitle}: {Math.round(point.percentage)}% em{' '}
            {shortDate.format(new Date(point.submittedAt))}
          </li>
        ))}
      </ol>
    </figure>
  );
}

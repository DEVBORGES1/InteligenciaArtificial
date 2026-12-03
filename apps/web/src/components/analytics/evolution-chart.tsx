import { formatRelativeTime } from '@/lib/format';
import type { EvolutionPoint } from '@/types/domain';

const W = 480;
const H = 180;
const PAD = { top: 12, right: 16, bottom: 24, left: 32 };

/** Line chart of quiz scores (0–100%) in plain SVG, with the values also listed for screen readers. */
export function EvolutionChart({ points }: { points: EvolutionPoint[] }) {
  const innerW = W - PAD.left - PAD.right;
  const innerH = H - PAD.top - PAD.bottom;
  const x = (index: number) =>
    PAD.left + (points.length === 1 ? innerW / 2 : (index / (points.length - 1)) * innerW);
  const y = (value: number) =>
    PAD.top + innerH - (Math.min(100, Math.max(0, value)) / 100) * innerH;
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i)},${y(p.percentage)}`).join(' ');

  return (
    <figure>
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full"
        role="img"
        aria-label={`Evolução das notas: de ${Math.round(points[0]!.percentage)}% a ${Math.round(points.at(-1)!.percentage)}% em ${points.length} simulados`}
      >
        {[0, 50, 100].map((tick) => (
          <g key={tick}>
            <line
              x1={PAD.left}
              x2={W - PAD.right}
              y1={y(tick)}
              y2={y(tick)}
              className="stroke-border"
              strokeDasharray="3 3"
            />
            <text
              x={PAD.left - 6}
              y={y(tick) + 4}
              textAnchor="end"
              className="fill-subtle text-[10px]"
            >
              {tick}%
            </text>
          </g>
        ))}
        <path d={path} fill="none" className="stroke-primary" strokeWidth={2} />
        {points.map((p, i) => (
          <circle
            key={p.attemptId}
            cx={x(i)}
            cy={y(p.percentage)}
            r={3.5}
            className="fill-primary-light"
          />
        ))}
      </svg>
      <ol className="sr-only">
        {points.map((p) => (
          <li key={p.attemptId}>
            {p.quizTitle}: {Math.round(p.percentage)}% ({formatRelativeTime(p.submittedAt)})
          </li>
        ))}
      </ol>
    </figure>
  );
}

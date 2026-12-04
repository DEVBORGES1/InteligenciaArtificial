import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger' | 'demo' | 'solid';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-border-strong bg-elevated text-dim',
  primary: 'border-primary/25 bg-primary/10 text-primary-light',
  success: 'border-success/22 bg-success/8 text-success',
  warning: 'border-warning/22 bg-warning/8 text-warning',
  danger: 'border-primary/28 bg-primary/8 text-primary-strong',
  demo: 'border-demo/22 bg-demo/8 text-demo uppercase tracking-[0.08em]',
  solid: 'border-primary bg-primary text-white',
};

/** Small monospace label (tags, counters, status). */
export function Badge({
  tone = 'neutral',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        'badge inline-flex items-center gap-1 rounded-md border px-1.5 py-px font-mono text-[10.5px] leading-4 whitespace-nowrap',
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}

/** Marks content that comes from fictitious demonstration data. */
export function DemoBadge({ className }: { className?: string }) {
  return (
    <Badge tone="demo" className={className} title="Dados fictícios do modo demonstração">
      Demo
    </Badge>
  );
}

/** Count pill used in navigation and tabs. `hot` highlights pending work. */
export function CountPill({ value, hot = false }: { value: number; hot?: boolean }) {
  return (
    <span
      className={cn(
        'rounded-md px-1.5 py-0.5 font-mono text-[10.5px] leading-none',
        hot ? 'bg-primary/14 text-primary-light' : 'bg-elevated text-subtle',
      )}
    >
      {value}
    </span>
  );
}

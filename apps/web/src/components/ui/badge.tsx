import type { ComponentProps } from 'react';
import { cn } from '@/lib/cn';

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'demo';

const tones: Record<BadgeTone, string> = {
  neutral: 'border-border bg-elevated text-muted',
  primary: 'border-primary/40 bg-primary-subtle text-primary-light',
  success: 'border-success/30 bg-success/10 text-success',
  warning: 'border-warning/30 bg-warning/10 text-warning',
  demo: 'border-warning/40 bg-warning/10 text-warning uppercase tracking-wider',
};

export function Badge({
  tone = 'neutral',
  className,
  ...props
}: ComponentProps<'span'> & { tone?: BadgeTone }) {
  return (
    <span
      className={cn(
        'badge inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap',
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

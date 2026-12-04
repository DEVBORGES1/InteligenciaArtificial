import { CircleAlert, CircleCheck, Clock, LoaderCircle } from 'lucide-react';
import type { SourceStatus } from '@/services/sources';
import { cn } from '@/lib/cn';

/** Monospace file-type tag (PDF, DOCX, URL…). */
export function TypeTag({ children, className }: { children: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex h-[19px] items-center rounded-[5px] border border-[#2c2c2c] bg-[#1d1d1d] px-1.5 font-mono text-[10px] tracking-[0.04em] text-[#a1a1a1]',
        className,
      )}
    >
      {children}
    </span>
  );
}

const STATUS = {
  ready: { label: 'Pronta', icon: CircleCheck, cls: 'border-success/22 bg-success/8 text-success' },
  processing: {
    label: 'Processando',
    icon: LoaderCircle,
    cls: 'border-warning/22 bg-warning/8 text-warning',
  },
  pending: { label: 'Na fila', icon: Clock, cls: 'border-border-strong bg-elevated text-dim' },
  failed: {
    label: 'Falhou',
    icon: CircleAlert,
    cls: 'border-primary/28 bg-primary/8 text-primary-strong',
  },
} satisfies Record<SourceStatus, unknown>;

/** Status pill of a source. Always icon + text, never color alone. */
export function SourceStatusBadge({
  status,
  className,
}: {
  status: SourceStatus;
  className?: string;
}) {
  const { label, icon: Icon, cls } = STATUS[status];
  return (
    <span
      className={cn(
        'inline-flex h-[22px] items-center gap-1.5 rounded-full border px-2 text-[11.5px] whitespace-nowrap',
        cls,
        className,
      )}
    >
      <Icon className={cn('size-3', status === 'processing' && 'animate-spin')} aria-hidden />
      {label}
    </span>
  );
}

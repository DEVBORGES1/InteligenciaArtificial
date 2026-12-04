import { X, type LucideIcon } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const widths = {
  sm: 'max-w-[440px]',
  md: 'max-w-[480px]',
  lg: 'max-w-[520px]',
  xl: 'max-w-[640px]',
};

/**
 * Modal dialog on top of the native <dialog> element: focus trapping, Escape
 * and the backdrop are handled by the browser. Header with an icon tile,
 * body, and a darker footer for the actions (mockup pattern).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  icon: Icon,
  tone = 'default',
  size = 'lg',
  children,
  footer,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: ReactNode;
  icon?: LucideIcon;
  tone?: 'default' | 'danger';
  size?: keyof typeof widths;
  children?: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => {
        // Click on the backdrop (the dialog element itself) closes it.
        if (event.target === event.currentTarget) onClose();
      }}
      className={cn(
        'm-auto max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] overflow-auto rounded-[18px] border border-[#2e2e2e] bg-modal p-0 text-fg shadow-[0_28px_70px_rgba(0,0,0,.55)] open:animate-pop',
        widths[size],
        className,
      )}
    >
      <div className="flex items-start gap-3.5 px-5 pt-5">
        {Icon && (
          <span
            aria-hidden
            className={cn(
              'flex size-[38px] shrink-0 items-center justify-center rounded-[11px] border',
              tone === 'danger'
                ? 'border-primary/30 bg-primary/10 text-primary-strong'
                : 'border-[#2e2e2e] bg-[#222] text-[#e5e5e5]',
            )}
          >
            <Icon className="size-[18px]" />
          </span>
        )}
        <div className="min-w-0 flex-1">
          <h2 id={titleId} className="text-base font-semibold tracking-[-0.01em]">
            {title}
          </h2>
          {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar diálogo"
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-lg text-icon transition-colors hover:bg-[#262626] hover:text-fg"
        >
          <X className="size-4" />
        </button>
      </div>
      <div className="flex flex-col gap-3.5 px-5 pt-[18px] pb-5">{children}</div>
      {footer && (
        <div className="flex flex-wrap justify-end gap-2 border-t border-[#262626] bg-[#161616] px-5 py-3.5">
          {footer}
        </div>
      )}
    </dialog>
  );
}

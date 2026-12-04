import { CircleAlert, CircleCheck, Info, X } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import type { ToastVariant } from '@/contexts/toast-context';

const icons: Record<ToastVariant, typeof Info> = {
  success: CircleCheck,
  error: CircleAlert,
  info: Info,
};

const iconColors: Record<ToastVariant, string> = {
  success: 'text-success',
  error: 'text-danger',
  info: 'text-info',
};

export function Toaster() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-relevant="additions"
      className="pointer-events-none fixed right-4 bottom-[calc(76px+env(safe-area-inset-bottom))] z-[70] flex w-[min(340px,calc(100%-32px))] flex-col gap-2 md:bottom-4"
    >
      {toasts.map((toast) => {
        const Icon = icons[toast.variant];
        return (
          <div
            key={toast.id}
            role={toast.variant === 'error' ? 'alert' : 'status'}
            className="pointer-events-auto flex w-full animate-slide-up items-start gap-2.5 rounded-xl border border-[#313131] bg-toast py-3 pr-3 pl-3.5 shadow-[0_14px_36px_rgba(0,0,0,.5)]"
          >
            <Icon
              className={cn('mt-px size-[17px] shrink-0', iconColors[toast.variant])}
              aria-hidden
            />
            <div className="min-w-0 flex-1">
              <p className="text-[13px] font-medium">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-muted text-pretty">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="inline-flex size-[22px] shrink-0 items-center justify-center rounded-md text-icon transition-colors hover:bg-[#2a2a2a] hover:text-fg"
              aria-label="Fechar notificação"
            >
              <X className="size-[13px]" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

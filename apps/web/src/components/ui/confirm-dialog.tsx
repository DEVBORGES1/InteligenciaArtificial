import { Trash2, type LucideIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from './button';
import { Dialog } from './dialog';
import { FormError } from './text-field';

/**
 * Destructive confirmation (delete source, material, card…). Shows the error
 * inside the dialog when the action fails, so nothing is lost silently.
 */
export function ConfirmDialog({
  open,
  title,
  description = 'Esta ação não pode ser desfeita.',
  confirmLabel,
  icon = Trash2,
  children,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel: string;
  icon?: LucideIcon;
  children?: ReactNode;
  onConfirm: () => Promise<void>;
  onClose: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function confirm() {
    setBusy(true);
    setError(null);
    try {
      await onConfirm();
      setBusy(false);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Não foi possível concluir a ação.');
      setBusy(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={() => {
        setError(null);
        onClose();
      }}
      size="sm"
      tone="danger"
      icon={icon}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Cancelar
          </Button>
          <Button onClick={confirm} disabled={busy}>
            {busy ? 'Excluindo…' : confirmLabel}
          </Button>
        </>
      }
    >
      {children && <div className="text-[13.5px] leading-relaxed text-dim">{children}</div>}
      <FormError message={error} />
    </Dialog>
  );
}

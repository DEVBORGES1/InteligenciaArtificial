import { CheckCircle2, CircleAlert, Link2, LoaderCircle, Upload } from 'lucide-react';
import { useId, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { cn } from '@/lib/cn';
import { uploadErrorText, type UploadItem } from '@/hooks/use-upload-queue';
import { MAX_UPLOAD_MB } from '@/services/sources';
import { FormError } from '../ui/text-field';

const ACCEPT = '.pdf,.docx,.pptx,.txt,.md,.markdown';

/** Dashed drop zone that also opens the file picker (mockup "Arraste arquivos aqui"). */
export function FileDropzone({
  onFiles,
  disabled = false,
  compact = false,
  label = 'Arraste arquivos aqui ou',
  accept = ACCEPT,
  multiple = true,
  formats = `PDF · DOCX · PPTX · TXT · MD · até ${MAX_UPLOAD_MB} MB`,
  inputLabel = 'Selecionar arquivos',
}: {
  onFiles: (files: File[]) => void;
  disabled?: boolean;
  compact?: boolean;
  label?: string;
  /** File input `accept` (the API validates again). */
  accept?: string;
  multiple?: boolean;
  /** Formats and size limit shown under the label. */
  formats?: string;
  inputLabel?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    if (!disabled) onFiles([...event.dataTransfer.files]);
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!disabled) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'group flex flex-col items-center gap-2 rounded-[14px] border border-dashed text-center transition-colors',
        compact ? 'px-3 py-4' : 'px-4 py-[26px]',
        dragging
          ? 'border-primary bg-primary/4 text-fg'
          : 'border-[#383838] bg-inset text-[#a1a1a1] hover:border-primary hover:bg-primary/4',
        disabled && 'pointer-events-none opacity-60',
      )}
    >
      {!compact && (
        <span
          aria-hidden
          className="flex size-10 items-center justify-center rounded-xl border border-[#2e2e2e] bg-[#1f1f1f] text-[#e5e5e5]"
        >
          <Upload className="size-[18px]" />
        </span>
      )}
      <p className={cn('text-fg', compact ? 'text-[12.5px]' : 'text-[13.5px]')}>
        {label}{' '}
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="underline underline-offset-2 hover:text-primary-light"
        >
          selecione
        </button>
      </p>
      <p className="font-mono text-[10.5px] text-[#777]">{formats}</p>
      <input
        ref={inputRef}
        type="file"
        multiple={multiple}
        accept={accept}
        className="sr-only"
        aria-label={inputLabel}
        tabIndex={-1}
        onChange={(event) => {
          onFiles([...(event.target.files ?? [])]);
          event.target.value = '';
        }}
      />
    </div>
  );
}

export function UploadList({ items }: { items: UploadItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="flex flex-col gap-1.5" aria-label="Envios">
      {items.map((item) => (
        <li key={item.key} className="flex items-start gap-2 text-[13px]">
          {item.state === 'sending' && (
            <LoaderCircle className="mt-0.5 size-4 shrink-0 animate-spin text-subtle" aria-hidden />
          )}
          {item.state === 'sent' && (
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
          )}
          {item.state === 'error' && (
            <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
          )}
          <span className="min-w-0">
            <span className="block truncate">{item.name}</span>
            <span className={cn('text-xs', item.state === 'error' ? 'text-danger' : 'text-subtle')}>
              {item.state === 'sending' && 'Enviando…'}
              {item.state === 'sent' && 'Enviado — processando'}
              {item.state === 'error' && item.message}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Field to import a public web page. The submit button may live elsewhere
 * (e.g. the dialog footer) through `formId`.
 */
export function UrlImportForm({
  formId,
  onAddUrl,
  onBusyChange,
  disabled = false,
  label = 'Endereço da página',
}: {
  formId: string;
  onAddUrl: (url: string) => Promise<unknown>;
  onBusyChange?: (busy: boolean) => void;
  disabled?: boolean;
  label?: string;
}) {
  const urlId = useId();
  const hintId = useId();
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const value = url.trim();
    if (!/^https?:\/\/\S+\.\S+/i.test(value)) {
      setError('Informe um endereço começando com http:// ou https://');
      return;
    }
    setBusy(true);
    onBusyChange?.(true);
    setError(null);
    try {
      await onAddUrl(value);
      setUrl('');
    } catch (err) {
      setError(uploadErrorText(err));
    } finally {
      setBusy(false);
      onBusyChange?.(false);
    }
  }

  return (
    <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-[7px]">
      <label htmlFor={urlId} className="text-[12.5px] text-[#a1a1a1]">
        {label}
      </label>
      <span className="flex h-10 items-center gap-2 rounded-(--radius-control) border border-[#2e2e2e] bg-inset px-3 focus-within:border-primary-light">
        <Link2 className="size-[15px] shrink-0 text-icon" aria-hidden />
        <input
          id={urlId}
          type="url"
          inputMode="url"
          placeholder="https://"
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          disabled={disabled || busy}
          aria-invalid={error ? true : undefined}
          aria-describedby={hintId}
          className="h-full min-w-0 flex-1 bg-transparent text-[13.5px] text-fg outline-none"
        />
      </span>
      <span id={hintId} className="text-[11.5px] text-[#777]">
        Apenas páginas públicas com texto (vídeos ainda não são suportados). O conteúdo é extraído e
        indexado para o tutor.
      </span>
      <FormError message={error} />
    </form>
  );
}

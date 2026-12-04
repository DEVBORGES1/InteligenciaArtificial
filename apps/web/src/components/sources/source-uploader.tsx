import { CheckCircle2, CircleAlert, FileUp, Link2, LoaderCircle } from 'lucide-react';
import { useId, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { cn } from '@/lib/cn';
import { ApiError } from '@/services/api';
import { MAX_UPLOAD_MB, validateFile } from '@/services/sources';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { FormError } from '../ui/text-field';

const FORMATS = ['PDF', 'DOCX', 'PPTX', 'TXT', 'Markdown'];
const ACCEPT = '.pdf,.docx,.pptx,.txt,.md,.markdown';

interface UploadItem {
  key: string;
  name: string;
  state: 'sending' | 'sent' | 'error';
  message?: string;
}

const errorText = (error: unknown) =>
  error instanceof ApiError ? error.message : 'Não foi possível enviar.';

/** Drop zone for files plus a field to import a web page. */
export function SourceUploader({
  onUpload,
  onAddUrl,
  disabled = false,
}: {
  onUpload: (file: File) => Promise<unknown>;
  onAddUrl: (url: string) => Promise<unknown>;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const urlId = useId();
  const [dragging, setDragging] = useState(false);
  const [items, setItems] = useState<UploadItem[]>([]);
  const [url, setUrl] = useState('');
  const [urlError, setUrlError] = useState<string | null>(null);
  const [addingUrl, setAddingUrl] = useState(false);

  const update = (key: string, patch: Partial<UploadItem>) =>
    setItems((current) => current.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  async function sendFiles(files: File[]) {
    if (disabled || files.length === 0) return;
    const batch = files.map((file, index) => ({
      file,
      key: `${Date.now()}-${index}-${file.name}`,
      invalid: validateFile(file),
    }));
    setItems((current) => [
      ...batch.map(({ key, file, invalid }) => ({
        key,
        name: file.name,
        state: invalid ? ('error' as const) : ('sending' as const),
        ...(invalid && { message: invalid }),
      })),
      ...current,
    ]);
    // One at a time: keeps memory and server load predictable.
    for (const { file, key, invalid } of batch) {
      if (invalid) continue;
      try {
        await onUpload(file);
        update(key, { state: 'sent' });
      } catch (error) {
        update(key, { state: 'error', message: errorText(error) });
      }
    }
  }

  function handleDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    void sendFiles([...event.dataTransfer.files]);
  }

  async function handleUrl(event: FormEvent) {
    event.preventDefault();
    const value = url.trim();
    if (!/^https?:\/\//i.test(value)) {
      setUrlError('Informe um endereço começando com http:// ou https://');
      return;
    }
    setAddingUrl(true);
    setUrlError(null);
    try {
      await onAddUrl(value);
      setUrl('');
    } catch (error) {
      setUrlError(errorText(error));
    } finally {
      setAddingUrl(false);
    }
  }

  return (
    <div className="space-y-4">
      <div
        onDragOver={(event) => {
          event.preventDefault();
          if (!disabled) setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={handleDrop}
        className={cn(
          'flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-8 text-center transition-colors',
          dragging ? 'border-primary-light bg-primary-subtle' : 'border-border-strong bg-card',
          disabled && 'opacity-60',
        )}
      >
        <FileUp className="size-7 text-subtle" aria-hidden />
        <div>
          <p className="font-medium">Arraste arquivos aqui</p>
          <p className="text-sm text-muted">até {MAX_UPLOAD_MB} MB cada</p>
        </div>
        <Button variant="secondary" onClick={() => inputRef.current?.click()} disabled={disabled}>
          Selecionar arquivos
        </Button>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept={ACCEPT}
          className="sr-only"
          aria-label="Selecionar arquivos"
          tabIndex={-1}
          onChange={(event) => {
            void sendFiles([...(event.target.files ?? [])]);
            event.target.value = '';
          }}
        />
        <div className="flex flex-wrap justify-center gap-1.5">
          {FORMATS.map((format) => (
            <Badge key={format}>{format}</Badge>
          ))}
        </div>
      </div>

      {items.length > 0 && (
        <ul className="space-y-1.5" aria-label="Envios">
          {items.map((item) => (
            <li key={item.key} className="flex items-start gap-2 text-sm">
              {item.state === 'sending' && (
                <LoaderCircle
                  className="mt-0.5 size-4 shrink-0 animate-spin text-subtle"
                  aria-hidden
                />
              )}
              {item.state === 'sent' && (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              )}
              {item.state === 'error' && (
                <CircleAlert className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
              )}
              <span className="min-w-0">
                <span className="block truncate">{item.name}</span>
                <span
                  className={cn('text-xs', item.state === 'error' ? 'text-danger' : 'text-subtle')}
                >
                  {item.state === 'sending' && 'Enviando…'}
                  {item.state === 'sent' && 'Enviado — processando'}
                  {item.state === 'error' && item.message}
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleUrl} noValidate className="space-y-2">
        <label htmlFor={urlId} className="block text-sm font-medium">
          Ou importe uma página da web
        </label>
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Link2
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle"
              aria-hidden
            />
            <input
              id={urlId}
              type="url"
              inputMode="url"
              placeholder="https://exemplo.com/artigo"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              disabled={disabled || addingUrl}
              aria-invalid={urlError ? true : undefined}
              className="h-10 w-full rounded-xl border border-border bg-card pr-3 pl-9 text-sm text-fg placeholder:text-subtle transition-colors hover:border-border-strong focus:border-primary-light focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" disabled={disabled || addingUrl || !url.trim()}>
            {addingUrl ? 'Importando…' : 'Importar'}
          </Button>
        </div>
        <FormError message={urlError} />
      </form>
    </div>
  );
}

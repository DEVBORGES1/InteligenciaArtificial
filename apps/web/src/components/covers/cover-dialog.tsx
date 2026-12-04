import {
  ArrowLeft,
  Check,
  ImageIcon,
  Images,
  Link2,
  LoaderCircle,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { CoverChange } from '@/contexts/notebooks-context';
import { cn } from '@/lib/cn';
import {
  COVER_ACCEPT,
  COVER_MAX_MB,
  COVER_PRESETS,
  coverSources,
  inspectCoverFile,
  presetUrls,
} from '@/lib/covers';
import { errorMessage } from '@/lib/errors';
import { coversApi, type CoverPosition } from '@/services/notebooks';
import type { NotebookCover } from '@/types/domain';
import { FileDropzone } from '../sources/source-uploader';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { CoverPositionEditor } from './cover-position-editor';
import { SegmentedControl } from '../ui/segmented';
import { FormError, TextField } from '../ui/text-field';

type Tab = 'gallery' | 'upload' | 'link';
type Step = 'choose' | 'adjust' | 'remove';

/** The image being framed in the "adjust" step. */
type Candidate =
  | { kind: 'file'; file: Blob; previewUrl: string; origin: 'upload' | 'url' }
  | { kind: 'preset'; preset: string }
  | { kind: 'current' };

const CENTER: CoverPosition = { positionX: 50, positionY: 50 };

const TABS: { value: Tab; label: string; icon: typeof Images }[] = [
  { value: 'gallery', label: 'Galeria', icon: Images },
  { value: 'upload', label: 'Enviar', icon: Upload },
  { value: 'link', label: 'Link', icon: Link2 },
];

/**
 * "Alterar capa": choose a DOCSENSE cover, send an image or import one from a
 * link, then frame it before confirming. Also removes the cover. Rendered with
 * a `key` per opening, so every opening starts from the current cover.
 *
 * The dialog only describes the change (`onSubmit`); the caller saves it, or
 * keeps it as a draft while a notebook is being created.
 */
export function CoverDialog({
  open,
  title,
  cover,
  initialStep = 'choose',
  onSubmit,
  onClose,
}: {
  open: boolean;
  /** Notebook title, shown as context. */
  title: string;
  cover: NotebookCover | null;
  /** `adjust` opens straight on the framing of the current cover. */
  initialStep?: 'choose' | 'adjust';
  onSubmit: (change: CoverChange) => void;
  onClose: () => void;
}) {
  const startAdjusting = initialStep === 'adjust' && cover !== null;
  const [step, setStep] = useState<Step>(startAdjusting ? 'adjust' : 'choose');
  const [tab, setTab] = useState<Tab>(cover?.type === 'image' ? 'upload' : 'gallery');
  const [candidate, setCandidate] = useState<Candidate | null>(
    startAdjusting ? { kind: 'current' } : null,
  );
  const [position, setPosition] = useState<CoverPosition>(
    cover ? { positionX: cover.positionX, positionY: cover.positionY } : CENTER,
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [url, setUrl] = useState('');
  const urlFormId = useId();

  // A preview URL that was not handed to the caller is released on close.
  const pendingUrl = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
    },
    [],
  );

  function forgetFile() {
    if (pendingUrl.current) URL.revokeObjectURL(pendingUrl.current);
    pendingUrl.current = null;
  }

  async function acceptFile(file: Blob, origin: 'upload' | 'url') {
    setError(null);
    setBusy(true);
    const previewUrl = URL.createObjectURL(file);
    const problem = await inspectCoverFile(file, previewUrl);
    setBusy(false);
    if (problem) {
      URL.revokeObjectURL(previewUrl);
      setError(problem);
      return;
    }
    forgetFile();
    pendingUrl.current = previewUrl;
    setCandidate({ kind: 'file', file, previewUrl, origin });
    setPosition(CENTER);
    setStep('adjust');
  }

  async function importUrl(event: FormEvent) {
    event.preventDefault();
    const value = url.trim();
    if (!value) {
      setError('Informe a URL da imagem.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const blob = await coversApi.importFromUrl(value);
      await acceptFile(blob, 'url');
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível importar a imagem.'));
      setBusy(false);
    }
  }

  function choosePreset(preset: string) {
    setError(null);
    setCandidate({ kind: 'preset', preset });
    setPosition(CENTER);
    setStep('adjust');
  }

  function back() {
    setError(null);
    setStep('choose');
  }

  function confirm() {
    if (!candidate) return;
    if (candidate.kind === 'file') {
      // From now on the caller owns (and releases) the preview URL.
      pendingUrl.current = null;
      onSubmit({
        kind: 'file',
        file: candidate.file,
        previewUrl: candidate.previewUrl,
        origin: candidate.origin,
        ...position,
      });
    } else if (candidate.kind === 'preset') {
      onSubmit({ kind: 'preset', preset: candidate.preset, ...position });
    } else {
      onSubmit({ kind: 'position', ...position });
    }
    onClose();
  }

  const previewSrc =
    candidate?.kind === 'file'
      ? candidate.previewUrl
      : candidate?.kind === 'preset'
        ? presetUrls(candidate.preset).display
        : cover
          ? coverSources(cover, 'display').src
          : '';

  const footer =
    step === 'adjust' ? (
      <>
        {!startAdjusting && (
          <Button variant="ghost" className="mr-auto" onClick={back}>
            <ArrowLeft /> Voltar
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
        <Button onClick={confirm}>
          <Check /> {candidate?.kind === 'current' ? 'Salvar posição' : 'Confirmar capa'}
        </Button>
      </>
    ) : step === 'remove' ? (
      <>
        <Button variant="secondary" onClick={back}>
          Cancelar
        </Button>
        <Button
          onClick={() => {
            onSubmit({ kind: 'remove' });
            onClose();
          }}
        >
          <Trash2 /> Remover capa
        </Button>
      </>
    ) : (
      <>
        {cover && (
          <Button variant="danger" className="mr-auto" onClick={() => setStep('remove')}>
            <Trash2 /> Remover capa
          </Button>
        )}
        {cover && (
          <Button
            variant="secondary"
            onClick={() => {
              setCandidate({ kind: 'current' });
              setStep('adjust');
            }}
          >
            Reposicionar atual
          </Button>
        )}
        <Button variant="secondary" onClick={onClose}>
          Cancelar
        </Button>
      </>
    );

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="xl"
      icon={ImageIcon}
      title={
        step === 'adjust' ? 'Ajustar capa' : step === 'remove' ? 'Remover capa?' : 'Capa do caderno'
      }
      description={
        step === 'adjust'
          ? 'Escolha a parte da imagem que fica visível. A imagem original é mantida.'
          : step === 'remove'
            ? title
            : `Personalize “${title}” com uma imagem.`
      }
      footer={footer}
    >
      {step === 'adjust' && previewSrc && (
        <CoverPositionEditor src={previewSrc} position={position} onChange={setPosition} />
      )}

      {step === 'remove' && (
        <p className="text-[13.5px] leading-relaxed text-dim">
          O caderno volta a usar o visual padrão. A imagem enviada é excluída do armazenamento.
        </p>
      )}

      {step === 'choose' && (
        <>
          <SegmentedControl
            label="Origem da capa"
            value={tab}
            onChange={(next) => {
              setError(null);
              setTab(next);
            }}
            options={TABS}
            className="self-start"
          />
          <FormError message={error} />

          {tab === 'gallery' && (
            <ul aria-label="Capas predefinidas" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {COVER_PRESETS.map((preset) => {
                const current = cover?.type === 'preset' && cover.preset === preset.id;
                return (
                  <li key={preset.id}>
                    <button
                      type="button"
                      onClick={() => choosePreset(preset.id)}
                      aria-label={`Capa ${preset.label}`}
                      aria-pressed={current}
                      className={cn(
                        'group block w-full overflow-hidden rounded-[11px] border text-left transition-[border-color,transform] hover:-translate-y-px focus-visible:outline-2 focus-visible:outline-primary-light',
                        current ? 'border-primary' : 'border-[#2e2e2e] hover:border-border-hover',
                      )}
                    >
                      <span className="relative block aspect-[2.8/1] bg-inset sm:aspect-[2.2/1]">
                        <img
                          src={presetUrls(preset.id).thumb}
                          alt=""
                          loading="lazy"
                          decoding="async"
                          className="absolute inset-0 size-full object-cover"
                        />
                        {current && (
                          <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-primary text-white">
                            <Check className="size-3" aria-hidden />
                          </span>
                        )}
                      </span>
                      <span className="block px-2.5 py-1.5 text-[12px] text-dim group-hover:text-fg">
                        {preset.label}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {tab === 'upload' &&
            (busy ? (
              <Busy label="Verificando imagem…" />
            ) : (
              <FileDropzone
                label="Arraste uma imagem aqui ou"
                accept={COVER_ACCEPT}
                multiple={false}
                inputLabel="Selecionar imagem"
                formats={`JPG · PNG · WEBP · até ${COVER_MAX_MB} MB`}
                onFiles={(files) => {
                  const [file] = files;
                  if (file) void acceptFile(file, 'upload');
                }}
              />
            ))}

          {tab === 'link' && (
            <form id={urlFormId} onSubmit={importUrl} noValidate className="flex flex-col gap-3">
              <TextField
                label="URL da imagem"
                name="cover-url"
                type="url"
                inputMode="url"
                placeholder="https://exemplo.com/imagem.jpg"
                value={url}
                disabled={busy}
                onChange={(event) => setUrl(event.target.value)}
                hint="Endereço público de uma imagem JPG, PNG ou WEBP de até 4 MB. A imagem é copiada para o DOCSENSE."
              />
              <Button type="submit" className="self-start" disabled={busy}>
                {busy ? (
                  <>
                    <LoaderCircle className="animate-spin" /> Importando…
                  </>
                ) : (
                  <>
                    <Link2 /> Importar imagem
                  </>
                )}
              </Button>
            </form>
          )}
        </>
      )}
    </Dialog>
  );
}

function Busy({ label }: { label: string }) {
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-[#383838] bg-inset px-4 py-10 text-[13px] text-muted"
    >
      <LoaderCircle className="size-4 animate-spin" aria-hidden />
      {label}
    </div>
  );
}

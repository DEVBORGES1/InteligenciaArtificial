import { FolderPlus, ImagePlus, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import type { CoverChange } from '@/contexts/notebooks-context';
import { useCoverActions } from '@/hooks/use-cover-actions';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import { validateNotebookTitle } from '@/lib/validation';
import type { NotebookCover, NotebookSummary } from '@/types/domain';
import { CoverDialog } from '../covers/cover-dialog';
import { CoverImage, CoverPlaceholder } from '../covers/cover-image';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FormError, TextAreaField, TextField } from '../ui/text-field';

/** Cover the form shows: the saved one with the pending (unsaved) change applied. */
function draftCover(saved: NotebookCover | null, draft: CoverChange | null): NotebookCover | null {
  if (!draft) return saved;
  switch (draft.kind) {
    case 'file':
      return {
        type: 'image',
        url: draft.previewUrl,
        thumbUrl: draft.previewUrl,
        displayUrl: draft.previewUrl,
        positionX: draft.positionX,
        positionY: draft.positionY,
      };
    case 'preset':
      return {
        type: 'preset',
        preset: draft.preset,
        positionX: draft.positionX,
        positionY: draft.positionY,
      };
    case 'position':
      return saved && { ...saved, positionX: draft.positionX, positionY: draft.positionY };
    case 'remove':
      return null;
  }
}

/** Combines a new change with the unsaved one (reframing a new image keeps the image). */
function mergeDraft(current: CoverChange | null, next: CoverChange): CoverChange {
  if (
    next.kind === 'position' &&
    current &&
    (current.kind === 'file' || current.kind === 'preset')
  ) {
    return { ...current, positionX: next.positionX, positionY: next.positionY };
  }
  return next;
}

/**
 * Creates a notebook, or edits one when `notebook` is given. Rendered with a
 * `key` per opening, so the fields start from the notebook being edited.
 */
export function NotebookFormDialog({
  open,
  notebook,
  onClose,
}: {
  open: boolean;
  notebook: NotebookSummary | null;
  onClose: () => void;
}) {
  const { create, update } = useNotebooks();
  const { showToast } = useToast();
  const formId = useId();
  const [title, setTitle] = useState(notebook?.title ?? '');
  const [description, setDescription] = useState(notebook?.description ?? '');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [coverDraft, setCoverDraft] = useState<CoverChange | null>(null);
  const [coverDialog, setCoverDialog] = useState<{
    step: 'choose' | 'adjust';
    opening: number;
  } | null>(null);
  const saveCoverChange = useCoverActions();
  const editing = notebook !== null;
  const cover = draftCover(notebook?.cover ?? null, coverDraft);

  // A chosen image that is never saved releases its preview URL.
  const unsavedPreview = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (unsavedPreview.current) URL.revokeObjectURL(unsavedPreview.current);
    },
    [],
  );

  function changeCover(change: CoverChange) {
    const next = mergeDraft(coverDraft, change);
    // The previous unsaved image is no longer shown anywhere.
    if (coverDraft?.kind === 'file' && (next.kind !== 'file' || next.file !== coverDraft.file)) {
      URL.revokeObjectURL(coverDraft.previewUrl);
    }
    unsavedPreview.current = next.kind === 'file' ? next.previewUrl : null;
    setCoverDraft(next);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = validateNotebookTitle(title);
    setTitleError(invalid);
    if (invalid) return;

    const input = { title: title.trim(), description: description.trim() || null };
    setSubmitting(true);
    setFormError(null);
    try {
      const saved = notebook ? await update(notebook.id, input) : await create(input);
      showToast({
        title: notebook ? 'Alterações salvas' : 'Caderno criado',
        description: input.title,
        variant: 'success',
      });
      if (coverDraft) {
        // The provider shows the cover at once and reverts it if saving fails.
        unsavedPreview.current = null;
        void saveCoverChange(saved.id, coverDraft, { title: input.title, quiet: true });
      }
      onClose();
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'Não foi possível salvar o caderno.');
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="md"
      icon={editing ? Pencil : FolderPlus}
      title={editing ? 'Editar caderno' : 'Novo caderno'}
      description={
        editing
          ? 'Atualize o título, a descrição e a capa.'
          : 'Reúna fontes sobre um assunto e estude com a IA.'
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={submitting}>
            {submitting ? 'Salvando…' : editing ? 'Salvar alterações' : 'Criar caderno'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <FormError message={formError} />
        <TextField
          label="Título"
          name="title"
          maxLength={200}
          placeholder="Ex.: Cálculo I"
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError}
        />
        <TextAreaField
          label="Descrição"
          optional
          name="description"
          maxLength={2000}
          placeholder="Sobre o que é este caderno?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
        <CoverField
          id={notebook?.id ?? 'new-notebook'}
          cover={cover}
          disabled={submitting}
          onChoose={() =>
            setCoverDialog((current) => ({ step: 'choose', opening: (current?.opening ?? 0) + 1 }))
          }
          onRemove={() => changeCover({ kind: 'remove' })}
        />
      </form>
      {coverDialog && (
        <CoverDialog
          key={coverDialog.opening}
          open
          title={title.trim() || 'Novo caderno'}
          cover={cover}
          initialStep={coverDialog.step}
          onSubmit={changeCover}
          onClose={() => setCoverDialog(null)}
        />
      )}
    </Dialog>
  );
}

/** "Capa (opcional)": preview of the cover with choose/change and remove. */
function CoverField({
  id,
  cover,
  disabled,
  onChoose,
  onRemove,
}: {
  id: string;
  cover: NotebookCover | null;
  disabled: boolean;
  onChoose: () => void;
  onRemove: () => void;
}) {
  return (
    <div className="flex flex-col gap-[7px]">
      <span className="text-[12.5px] text-[#a1a1a1]">
        Capa <span className="text-faint">(opcional)</span>
      </span>
      <div className="relative h-[92px] overflow-hidden rounded-xl border border-[#2e2e2e] bg-inset">
        {cover ? (
          <CoverImage cover={cover} notebookId={id} size="thumb" />
        ) : (
          <CoverPlaceholder id={id} />
        )}
        <div className="absolute right-2 bottom-2 flex gap-1.5">
          {cover && (
            <Button
              size="xs"
              variant="secondary"
              disabled={disabled}
              onClick={onRemove}
              className="border-white/12 bg-black/55 backdrop-blur-md hover:bg-black/75"
            >
              <Trash2 /> Remover
            </Button>
          )}
          <Button
            size="xs"
            variant="secondary"
            disabled={disabled}
            onClick={onChoose}
            className="border-white/12 bg-black/55 backdrop-blur-md hover:bg-black/75"
          >
            <ImagePlus /> {cover ? 'Alterar capa' : 'Escolher capa'}
          </Button>
        </div>
      </div>
    </div>
  );
}

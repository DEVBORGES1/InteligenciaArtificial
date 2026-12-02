import { useId, useState, type FormEvent } from 'react';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import { validateNotebookTitle } from '@/lib/validation';
import type { NotebookSummary } from '@/types/domain';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';
import { FormError, TextAreaField, TextField } from '../ui/text-field';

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
  const editing = notebook !== null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const invalid = validateNotebookTitle(title);
    setTitleError(invalid);
    if (invalid) return;

    const input = { title: title.trim(), description: description.trim() || null };
    setSubmitting(true);
    setFormError(null);
    try {
      if (notebook) {
        await update(notebook.id, input);
        showToast({ title: 'Caderno atualizado', variant: 'success' });
      } else {
        await create(input);
        showToast({ title: 'Caderno criado', description: input.title, variant: 'success' });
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
      title={editing ? 'Editar caderno' : 'Novo caderno'}
      description="Um caderno reúne as fontes de estudo de um mesmo assunto."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            Cancelar
          </Button>
          <Button type="submit" form={formId} disabled={submitting}>
            {submitting ? 'Salvando…' : editing ? 'Salvar' : 'Criar caderno'}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={handleSubmit} noValidate className="space-y-4">
        <FormError message={formError} />
        <TextField
          label="Título"
          name="title"
          maxLength={200}
          placeholder="Ex.: Biologia celular"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          error={titleError}
        />
        <TextAreaField
          label="Descrição (opcional)"
          name="description"
          maxLength={2000}
          placeholder="Sobre o que é este caderno?"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </form>
    </Dialog>
  );
}

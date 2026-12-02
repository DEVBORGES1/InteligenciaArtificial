import { FileUp, Link2 } from 'lucide-react';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Dialog } from '../ui/dialog';

const FORMATS = ['PDF', 'DOCX', 'PPTX', 'TXT', 'Markdown', 'URL'];

/**
 * Entry point for adding sources. Uploading arrives with Sprint 3 (Storage and
 * processing), so the actions are shown disabled until then — nothing is faked.
 */
export function AddMaterialDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Adicionar material"
      description="Envie arquivos ou importe páginas da web para um caderno."
      footer={
        <Button variant="secondary" onClick={onClose}>
          Fechar
        </Button>
      }
    >
      <div className="space-y-4">
        <div
          aria-disabled="true"
          className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border-strong bg-card px-6 py-8 text-center opacity-70"
        >
          <FileUp className="size-7 text-subtle" aria-hidden />
          <p className="font-medium">Arraste arquivos ou clique para selecionar</p>
          <div className="flex flex-wrap justify-center gap-1.5">
            {FORMATS.map((format) => (
              <Badge key={format}>{format}</Badge>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-border bg-card px-3 py-2.5 opacity-70">
          <Link2 className="size-4 text-subtle" aria-hidden />
          <span className="text-sm text-subtle">https://exemplo.com/artigo</span>
        </div>

        <p className="flex items-start gap-2 rounded-xl border border-border bg-surface p-3 text-sm text-muted">
          <Badge tone="primary" className="mt-0.5">
            Em breve
          </Badge>
          O envio de arquivos e links chega na próxima etapa. Por enquanto, crie seus cadernos para
          organizar os assuntos.
        </p>
      </div>
    </Dialog>
  );
}

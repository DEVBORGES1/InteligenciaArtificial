import { BookOpenText, Printer, Sparkles, Trash2 } from 'lucide-react';
import { errorMessage } from '@/lib/errors';
import { useEffect, useRef, useState } from 'react';
import { printElement } from '@/lib/print';
import { SourceFilter } from '@/components/sources/source-filter';
import { useSourceSelection } from '@/hooks/use-source-selection';
import type { SourceDto } from '@/services/sources';
import { formatRelativeTime, formatLocation } from '@/lib/format';
import { MATERIAL_LABEL, studyApi, type MaterialDto, type MaterialType } from '@/services/study';
import { AnswerText } from '../tutor/answer-text';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/empty-state';
import { FormError } from '../ui/text-field';

const TYPES = Object.keys(MATERIAL_LABEL) as MaterialType[];

/** Generates and shows summaries, guides, concepts, glossaries and reviews of a notebook. */
export function StudyMaterials({
  notebookId,
  sources,
}: {
  notebookId: string;
  /** Sources the AI can use (processed and indexed). */
  sources: SourceDto[];
}) {
  const hasReadySources = sources.length > 0;
  const selection = useSourceSelection(sources);
  const [items, setItems] = useState<MaterialDto[] | null>(null);
  const [type, setType] = useState<MaterialType>('summary');
  const [topic, setTopic] = useState('');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    studyApi
      .listMaterials(notebookId)
      .then((data) => active && setItems(data))
      .catch((err: unknown) => {
        if (!active) return;
        setItems([]);
        setError(errorMessage(err, 'Não foi possível carregar os materiais.'));
      });
    return () => {
      active = false;
    };
  }, [notebookId]);

  async function generate() {
    if (type === 'topic_summary' && topic.trim().length < 2) {
      setError('Informe o tópico do resumo.');
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const created = await studyApi.generateMaterial(notebookId, {
        type,
        ...(type === 'topic_summary' && { topic: topic.trim() }),
        ...(selection.selected.length > 0 && { sourceIds: selection.selected }),
      });
      setItems((current) => [created, ...(current ?? [])]);
      setOpenId(created.id);
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível gerar agora.'));
    } finally {
      setGenerating(false);
    }
  }

  async function remove(id: string) {
    try {
      await studyApi.removeMaterial(id);
      setItems((current) => (current ?? []).filter((item) => item.id !== id));
      setOpenId((current) => (current === id ? null : current));
    } catch (err) {
      setError(errorMessage(err, 'Não foi possível excluir.'));
    }
  }

  return (
    <div className="space-y-4">
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          void generate();
        }}
      >
        <label className="space-y-1 text-sm">
          <span className="text-muted">Tipo de material</span>
          <select
            value={type}
            onChange={(event) => setType(event.target.value as MaterialType)}
            className="block h-10 rounded-xl border border-border bg-card px-3 text-fg"
          >
            {TYPES.map((value) => (
              <option key={value} value={value}>
                {MATERIAL_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        {type === 'topic_summary' && (
          <label className="min-w-48 flex-1 space-y-1 text-sm">
            <span className="text-muted">Tópico</span>
            <input
              value={topic}
              onChange={(event) => setTopic(event.target.value)}
              maxLength={200}
              className="block h-10 w-full rounded-xl border border-border bg-card px-3 text-fg"
            />
          </label>
        )}
        <Button type="submit" disabled={generating || !hasReadySources}>
          <Sparkles /> {generating ? 'Gerando…' : 'Gerar'}
        </Button>
      </form>
      <SourceFilter sources={sources} selected={selection.selected} onToggle={selection.toggle} />
      {!hasReadySources && (
        <p className="text-sm text-muted">
          Adicione e processe ao menos uma fonte para gerar materiais.
        </p>
      )}
      {generating && (
        <p role="status" className="text-sm text-muted">
          Gerando o material com a IA. Isso pode levar alguns minutos.
        </p>
      )}
      {error && <FormError message={error} />}

      {items === null ? null : items.length === 0 ? (
        <EmptyState
          compact
          icon={BookOpenText}
          title="Nenhum material gerado"
          description="Gere um resumo, guia de estudos, glossário ou revisão a partir das suas fontes."
        />
      ) : (
        <ul className="space-y-3">
          {items.map((item) => {
            const open = openId === item.id;
            return (
              <li key={item.id} className="rounded-xl border border-border bg-card/50 p-4">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    aria-expanded={open}
                    onClick={() => setOpenId(open ? null : item.id)}
                  >
                    <span className="block truncate font-medium">{item.title}</span>
                    <span className="text-xs text-subtle">
                      {MATERIAL_LABEL[item.type]} · {formatRelativeTime(item.createdAt)}
                    </span>
                  </button>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Excluir ${item.title}`}
                    onClick={() => void remove(item.id)}
                  >
                    <Trash2 />
                  </Button>
                </div>
                {open && <MaterialView material={item} />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function MaterialView({ material }: { material: MaterialDto }) {
  const [cited, setCited] = useState<number | null>(null);
  const areaRef = useRef<HTMLDivElement>(null);
  const reference = material.content.references.find((ref) => ref.index === cited);
  return (
    <div ref={areaRef} className="mt-4 space-y-4 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-semibold">{material.title}</h3>
        <Button
          variant="ghost"
          size="sm"
          className="no-print"
          onClick={() => printElement(areaRef.current)}
        >
          <Printer /> Exportar PDF
        </Button>
      </div>
      {material.content.sections.map((section, index) => (
        <section key={index} className="space-y-1">
          <h4 className="font-semibold">{section.heading}</h4>
          <AnswerText text={section.text} onCite={setCited} />
        </section>
      ))}
      {reference && (
        <aside
          role="note"
          aria-label={`Fonte ${reference.index}`}
          className="rounded-lg border border-border bg-elevated p-3 text-sm"
        >
          <p className="font-medium">
            {reference.sourceTitle}
            {formatLocation(reference) && (
              <span className="text-muted"> · {formatLocation(reference)}</span>
            )}
          </p>
          <p className="mt-1 text-muted">{reference.quote}</p>
        </aside>
      )}
    </div>
  );
}

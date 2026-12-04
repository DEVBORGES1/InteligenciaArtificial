import { Copy, FileText, NotebookPen, Printer, ScrollText, Sparkles, Trash2 } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import {
  lastNotebookId,
  libraryPath,
  notebookPath,
  summaryPath,
} from '@/components/layout/nav-items';
import { AnswerText } from '@/components/tutor/answer-text';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink, IconButton } from '@/components/ui/button';
import { Chip, ChipGroup } from '@/components/ui/chips';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookDot } from '@/components/ui/notebook-tile';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { FormError } from '@/components/ui/text-field';
import { useLibrary } from '@/hooks/use-library';
import { useNotebooks } from '@/hooks/use-notebooks';
import { useToast } from '@/hooks/use-toast';
import { useRefreshAggregates } from '@/hooks/use-workspace-data';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatLocation, formatRelativeTime, isNew } from '@/lib/format';
import { printElement } from '@/lib/print';
import {
  MATERIAL_LABEL,
  studyApi,
  type MaterialDto,
  type MaterialSummaryDto,
  type MaterialType,
} from '@/services/study';

const TYPES = Object.keys(MATERIAL_LABEL) as MaterialType[];

/** Every generated summary/guide/glossary, with a reader that shows the cited passages. */
export function SummariesPage() {
  const library = useLibrary();
  const { notebooks } = useNotebooks();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [type, setType] = useState<MaterialType | 'all'>('all');

  const titleOf = (id: string) =>
    notebooks.find((notebook) => notebook.id === id)?.title ??
    (library.isDemo ? 'Caderno de exemplo' : 'Caderno');

  const materials = library.materials.toSorted((a, b) => b.createdAt.localeCompare(a.createdAt));
  const filtered = type === 'all' ? materials : materials.filter((item) => item.type === type);
  const selectedId = params.get('m');
  const selected =
    materials.find((item) => item.id === selectedId) ?? (selectedId ? null : filtered[0]) ?? null;

  function select(id: string) {
    setParams({ m: id }, { replace: true });
  }

  function generateInNotebook() {
    const target =
      notebooks.find((notebook) => notebook.id === lastNotebookId()) ??
      notebooks.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    void navigate(target ? notebookPath(target.id) : libraryPath('cadernos'));
  }

  const header = (
    <PageHeader
      title={
        <>
          Resumos e guias
          {library.isDemo && <DemoBadge />}
        </>
      }
      description="Materiais gerados só com o que está nas suas fontes — cada trecho aponta para a origem."
      actions={
        <Button variant="secondary" onClick={generateInNotebook}>
          <Sparkles /> Gerar no caderno
        </Button>
      }
    />
  );

  if (library.status === 'loading') {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <div
          className="grid gap-4 lg:grid-cols-[300px_1fr]"
          role="status"
          aria-label="Carregando materiais"
        >
          <Skeleton className="h-72" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (library.status === 'error') {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <EmptyState
          icon={ScrollText}
          title="Não foi possível carregar os materiais"
          description={library.errorMessage ?? 'Tente novamente em instantes.'}
          action={<Button onClick={library.reload}>Tentar novamente</Button>}
        />
      </div>
    );
  }

  if (materials.length === 0) {
    return (
      <div className="flex flex-col gap-[18px]">
        {header}
        <EmptyState
          icon={ScrollText}
          title="Nenhum material gerado ainda"
          description="Abra um caderno com fontes prontas e use as ferramentas para gerar resumos, guias de estudo, glossários e revisões."
          action={
            <Button onClick={generateInNotebook}>
              <Sparkles /> Gerar no caderno
            </Button>
          }
        />
      </div>
    );
  }

  const counts = new Map<MaterialType, number>();
  for (const item of materials) counts.set(item.type, (counts.get(item.type) ?? 0) + 1);

  return (
    <div className="flex flex-col gap-[18px]">
      {header}
      <ChipGroup label="Tipo de material">
        <Chip active={type === 'all'} count={materials.length} onClick={() => setType('all')}>
          Todos
        </Chip>
        {TYPES.filter((item) => counts.has(item)).map((item) => (
          <Chip
            key={item}
            active={type === item}
            count={counts.get(item)}
            onClick={() => setType(item)}
          >
            {MATERIAL_LABEL[item]}
          </Chip>
        ))}
      </ChipGroup>

      <div className="grid items-start gap-4 lg:grid-cols-[300px_1fr]">
        <ul
          aria-label="Materiais"
          className="flex flex-col gap-0.5 rounded-[14px] border border-[#262626] bg-inset p-1.5 max-lg:max-h-[320px] max-lg:overflow-y-auto"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-[13px] text-subtle">
              Nenhum material deste tipo ainda.
            </li>
          ) : (
            filtered.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => select(item.id)}
                  aria-current={item.id === selected?.id || undefined}
                  className={cn(
                    'flex w-full flex-col gap-[5px] rounded-[10px] border px-3 py-[11px] text-left hover:bg-raised',
                    item.id === selected?.id
                      ? 'border-border-strong bg-raised'
                      : 'border-transparent',
                  )}
                >
                  <span className="flex items-center gap-2 font-mono text-[10px] tracking-[0.06em] text-subtle uppercase">
                    {MATERIAL_LABEL[item.type]}
                    {isNew(item.createdAt) && (
                      <span className="rounded bg-primary px-[5px] py-px text-white">Novo</span>
                    )}
                  </span>
                  <span className="text-[13.5px] leading-[1.35] font-medium">{item.title}</span>
                  <span className="flex items-center gap-1.5 text-[11.5px] text-subtle">
                    <NotebookDot id={item.notebookId} />
                    <span className="truncate">
                      {titleOf(item.notebookId)} · {formatRelativeTime(item.createdAt)}
                    </span>
                  </span>
                </button>
              </li>
            ))
          )}
        </ul>

        {selected ? (
          <Reader
            key={selected.id}
            summary={selected}
            notebookTitle={titleOf(selected.notebookId)}
            isDemo={library.isDemo}
            onDelete={async () => {
              await library.removeMaterial(selected.id);
              setParams({}, { replace: true });
            }}
          />
        ) : (
          <EmptyState
            compact
            icon={FileText}
            title="Material não encontrado"
            description="Ele pode ter sido excluído. Escolha outro material na lista."
            action={
              <ButtonLink to={summaryPath()} variant="secondary" size="sm">
                Ver todos
              </ButtonLink>
            }
          />
        )}
      </div>
    </div>
  );
}

function Reader({
  summary,
  notebookTitle,
  isDemo,
  onDelete,
}: {
  summary: MaterialSummaryDto;
  notebookTitle: string;
  isDemo: boolean;
  onDelete: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const refreshAggregates = useRefreshAggregates();
  const [material, setMaterial] = useState<MaterialDto | null>(null);
  const areaRef = useRef<HTMLElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [cited, setCited] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    studyApi
      .getMaterial(summary.id)
      .then((data) => active && setMaterial(data))
      .catch(
        (err: unknown) =>
          active && setError(errorMessage(err, 'Não foi possível abrir o material.')),
      );
    return () => {
      active = false;
    };
  }, [summary.id, isDemo]);

  function copy() {
    if (!material) return;
    const text = [
      material.title,
      ...material.content.sections.map((section) => `${section.heading}\n\n${section.text}`),
    ].join('\n\n');
    void navigator.clipboard
      ?.writeText(text)
      .then(() => showToast({ title: 'Material copiado', variant: 'success' }))
      .catch(() => showToast({ title: 'Não foi possível copiar.', variant: 'error' }));
  }

  return (
    <article
      ref={areaRef}
      aria-label={summary.title}
      className="min-w-0 overflow-hidden rounded-2xl border border-[#262626] bg-inset"
    >
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-[#222] px-6 pt-5 pb-4">
        <div className="min-w-0 flex-[1_1_280px]">
          <span className="font-mono text-[10.5px] tracking-[0.08em] text-primary uppercase">
            {MATERIAL_LABEL[summary.type]}
          </span>
          <h2 className="mt-1.5 text-[21px] leading-tight font-semibold tracking-[-0.02em]">
            {summary.title}
          </h2>
          <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-subtle">
            <NotebookDot id={summary.notebookId} />
            {notebookTitle} · gerado {formatRelativeTime(summary.createdAt)}
          </p>
        </div>
        {!isDemo && (
          <div className="no-print flex gap-1">
            <ButtonLink to={notebookPath(summary.notebookId)} variant="secondary" size="sm">
              <NotebookPen /> Caderno
            </ButtonLink>
            <IconButton label="Copiar material" onClick={copy} disabled={!material}>
              <Copy />
            </IconButton>
            <IconButton
              label="Exportar PDF"
              onClick={() => printElement(areaRef.current)}
              disabled={!material}
            >
              <Printer />
            </IconButton>
            <IconButton label="Excluir material" tone="danger" onClick={() => setDeleting(true)}>
              <Trash2 />
            </IconButton>
          </div>
        )}
      </header>

      {isDemo ? (
        <p className="px-6 py-8 text-[13.5px] text-muted">
          Este é um material de exemplo do modo demonstração. Desative o modo demonstração em
          Configurações para ver e gerar os seus materiais.
        </p>
      ) : error ? (
        <div className="px-6 py-6">
          <FormError message={error} />
        </div>
      ) : !material ? (
        <div
          className="flex max-w-[720px] flex-col gap-3 px-6 py-6"
          role="status"
          aria-label="Carregando material"
        >
          <Skeleton className="h-5 w-1/3" />
          <Skeleton className="h-20" />
          <Skeleton className="h-5 w-1/4" />
          <Skeleton className="h-16" />
        </div>
      ) : (
        <>
          <div className="flex max-w-[720px] flex-col gap-5 px-6 py-[22px]">
            {material.content.sections.map((section, index) => (
              <section key={index}>
                <h3 className="mb-1.5 text-[15px] font-semibold">{section.heading}</h3>
                <div className="text-soft [&_.text-sm]:text-sm [&_p]:leading-[1.65]">
                  <AnswerText text={section.text} onCite={setCited} />
                </div>
              </section>
            ))}
          </div>
          {material.content.references.length > 0 && (
            <footer className="flex flex-col gap-2 border-t border-[#222] px-6 pt-4 pb-[22px]">
              <span className="font-mono text-[10.5px] tracking-[0.08em] text-[#777] uppercase">
                Referências
              </span>
              <ol className="flex flex-col gap-2">
                {material.content.references.map((reference) => {
                  const active = reference.index === cited;
                  const where = formatLocation(reference);
                  return (
                    <li
                      key={reference.index}
                      className={cn(
                        'rounded-[9px] border px-2.5 py-2 transition-colors',
                        active ? 'border-primary/40 bg-primary/8' : 'border-[#262626]',
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => setCited(active ? null : reference.index)}
                        aria-expanded={active}
                        className="flex w-full items-center gap-2.5 text-left"
                      >
                        <span className="font-mono text-[11px] text-primary-light">
                          [{reference.index}]
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px]">
                          {reference.sourceTitle}
                        </span>
                        {where && (
                          <span className="rounded-[5px] bg-[#222] px-1.5 py-0.5 font-mono text-[10.5px] text-[#a1a1a1]">
                            {where}
                          </span>
                        )}
                      </button>
                      {active && reference.quote && (
                        <blockquote className="mt-2 ml-7 animate-fade-in border-l-2 border-primary/50 pl-3 text-[12.5px] leading-[1.55] whitespace-pre-line text-[#a1a1a1]">
                          “{reference.quote}”
                        </blockquote>
                      )}
                    </li>
                  );
                })}
              </ol>
            </footer>
          )}
        </>
      )}

      <ConfirmDialog
        open={deleting}
        title="Excluir material?"
        description={`“${summary.title}” será removido. As fontes do caderno não são afetadas.`}
        confirmLabel="Excluir material"
        icon={Trash2}
        onConfirm={async () => {
          await onDelete();
          refreshAggregates();
          showToast({ title: 'Material excluído', variant: 'success' });
        }}
        onClose={() => setDeleting(false)}
      />
    </article>
  );
}

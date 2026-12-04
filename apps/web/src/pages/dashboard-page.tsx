import {
  ArrowRight,
  ArrowUpRight,
  Bot,
  ChevronRight,
  ClipboardCheck,
  Files,
  FolderPlus,
  History,
  Layers,
  Lightbulb,
  MessageSquare,
  NotebookPen,
  NotebookText,
  ScrollText,
  Target,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { ActivityTimeline } from '@/components/activity/activity-timeline';
import {
  flashcardsPath,
  lastNotebookId,
  libraryPath,
  notebookPath,
  quizPath,
  ROUTES,
  summaryPath,
} from '@/components/layout/nav-items';
import { NotebooksLoadError } from '@/components/notebooks/notebooks-load-state';
import { TypeTags } from '@/components/notebooks/type-tags';
import { DemoBadge } from '@/components/ui/badge';
import { Button, ButtonLink } from '@/components/ui/button';
import { EmptyState } from '@/components/ui/empty-state';
import { NotebookTile } from '@/components/ui/notebook-tile';
import { Skeleton } from '@/components/ui/skeleton';
import { StatCard, StatGrid } from '@/components/ui/stat-card';
import { useAuth } from '@/hooks/use-auth';
import { useLayout } from '@/hooks/use-layout';
import { useLibrary } from '@/hooks/use-library';
import { useWorkspaceData } from '@/hooks/use-workspace-data';
import { formatNumber, formatPercent, formatRelativeTime, plural } from '@/lib/format';
import { greeting } from '@/lib/labels';
import { ratio, topicsNeedingReview, weakTopics } from '@/lib/workspace';
import { isInProgress } from '@/services/sources';
import { MATERIAL_LABEL, type MaterialType } from '@/services/study';
import type { NotebookSummary, WorkspaceView } from '@/types/domain';

const RECENT_NOTEBOOKS = 4;
const RECENT_ACTIVITIES = 5;

const dateLabel = () => {
  const label = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date());
  return label.charAt(0).toUpperCase() + label.slice(1);
};

const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export function DashboardPage() {
  const { user } = useAuth();
  const workspace = useWorkspaceData();
  const library = useLibrary();
  const firstName = user?.displayName.split(/\s+/)[0] ?? '';
  const weak = weakTopics(workspace.topics);
  const notebooks = workspace.notebooks.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const demo = workspace.isDemo && <DemoBadge />;

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <p className="font-mono text-[11px] tracking-[0.08em] text-subtle uppercase">
          {dateLabel()}
        </p>
        <h1 className="text-[24px] leading-tight font-semibold tracking-[-0.03em] sm:text-[28px]">
          {greeting()}
          {firstName ? `, ${firstName}` : ''}.
        </h1>
        {workspace.aggregatesLoaded ? (
          <p className="text-sm text-muted text-pretty">
            Você tem{' '}
            <span className="text-fg">
              {plural(workspace.stats.dueFlashcards, 'flashcard', 'flashcards')}
            </span>{' '}
            para revisar e{' '}
            <span className="text-fg">{plural(weak.length, 'assunto', 'assuntos')}</span> abaixo de
            70% de acerto. {demo}
          </p>
        ) : (
          <Skeleton className="h-4 w-96 max-w-full" />
        )}
      </header>

      {workspace.status === 'error' ? (
        <NotebooksLoadError
          message={workspace.errorMessage ?? 'Tente novamente em instantes.'}
          onRetry={workspace.reload}
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 min-[1200px]:grid-cols-[1.65fr_1fr]">
            <ContinueStudying workspace={workspace} notebooks={notebooks} />
            <ProgressCard
              workspace={workspace}
              processing={library.sources.filter(isInProgress).length}
              sourcesLoaded={library.status === 'ready'}
            />
          </div>

          <div className="grid grid-cols-1 gap-4 min-[1200px]:grid-cols-[1.65fr_1fr]">
            <RecentNotebooks workspace={workspace} notebooks={notebooks} />
            <Panel
              title={<>Atividades recentes {demo}</>}
              titleId="activities-title"
              link={{ to: ROUTES.history, label: 'Histórico' }}
              className="px-[18px] py-4"
            >
              {workspace.activities.length === 0 ? (
                <EmptyState
                  compact
                  icon={History}
                  title="Sem atividades"
                  description="Suas ações de estudo aparecerão aqui."
                />
              ) : (
                <ActivityTimeline items={workspace.activities.slice(0, RECENT_ACTIVITIES)} />
              )}
            </Panel>
          </div>

          <LearningTools workspace={workspace} materialCount={library.materials.length} />
        </>
      )}
    </div>
  );
}

function Panel({
  title,
  titleId,
  link,
  className,
  children,
}: {
  title: ReactNode;
  titleId: string;
  link?: { to: string; label: string };
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className={`min-w-0 rounded-(--radius-card) border border-border bg-[#181818] ${className ?? ''}`}
    >
      <div className="flex items-center justify-between gap-2 pb-3">
        <h2
          id={titleId}
          className="flex items-center gap-2 text-[14.5px] font-semibold tracking-[-0.01em]"
        >
          {title}
        </h2>
        {link && (
          <Link
            to={link.to}
            className="inline-flex items-center gap-1 text-[12.5px] text-[#a1a1a1] hover:text-fg"
          >
            {link.label}
            <ArrowRight className="size-[13px]" aria-hidden />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

function ContinueStudying({
  workspace,
  notebooks,
}: {
  workspace: WorkspaceView;
  notebooks: NotebookSummary[];
}) {
  const { openCreateNotebook, openAddMaterial } = useLayout();
  const { recent } = workspace;
  // The notebook of the last conversation, else the one opened last, else the most recent.
  const remembered = lastNotebookId();
  const notebook =
    notebooks.find((item) => item.id === recent.conversation?.notebookId) ??
    notebooks.find((item) => item.id === remembered) ??
    notebooks[0];

  const shell = (children: ReactNode) => (
    <section
      aria-labelledby="continue-title"
      className="relative flex min-w-0 flex-col gap-[18px] overflow-hidden rounded-(--radius-card) border border-border bg-[#181818] p-5"
    >
      <span
        aria-hidden
        className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(229,57,37,.6)_50%,transparent_90%)]"
      />
      {children}
    </section>
  );

  if (workspace.status === 'loading') {
    return shell(
      <div className="flex flex-col gap-4" role="status" aria-label="Carregando">
        <Skeleton className="h-3 w-40" />
        <div className="flex gap-3.5">
          <Skeleton className="size-11 rounded-xl" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-4 w-full" />
          </div>
        </div>
        <Skeleton className="h-32 rounded-xl" />
      </div>,
    );
  }

  if (!notebook) {
    return shell(
      <>
        <span id="continue-title" className="eyebrow">
          Comece por aqui
        </span>
        <div>
          <h2 className="text-[19px] font-semibold tracking-[-0.02em]">
            Crie seu primeiro caderno
          </h2>
          <p className="mt-1 text-[13.5px] text-muted text-pretty">
            Reúna PDFs, slides, documentos e links sobre um assunto. A IA responde com base neles,
            gera resumos, flashcards e simulados.
          </p>
        </div>
        <ol className="grid gap-2 sm:grid-cols-3">
          {[
            ['1', 'Crie um caderno', 'Um por disciplina ou assunto.'],
            ['2', 'Adicione fontes', 'Arquivos ou páginas da web.'],
            ['3', 'Estude com a IA', 'Tutor, resumos, flashcards, simulados.'],
          ].map(([step, title, text]) => (
            <li key={step} className="flex gap-2.5 rounded-xl border border-[#262626] bg-inset p-3">
              <span className="font-mono text-[11px] text-primary-light">{step}</span>
              <span>
                <span className="block text-[13px] font-medium">{title}</span>
                <span className="block text-xs text-subtle">{text}</span>
              </span>
            </li>
          ))}
        </ol>
        <div className="mt-auto flex flex-wrap gap-2">
          <Button onClick={openCreateNotebook}>
            <FolderPlus /> Criar caderno
          </Button>
        </div>
      </>,
    );
  }

  const deck = workspace.flashcardDecks.find((item) => item.notebookId === notebook.id);
  const lastAttempt = workspace.evolution.at(-1);
  const rows: { icon: LucideIcon; title: string; meta: string; cta: string; to: string }[] = [];
  if (recent.conversation) {
    rows.push({
      icon: MessageSquare,
      title: recent.conversation.title ?? 'Conversa com o tutor',
      meta: `Conversa no modo ${recent.conversation.mode === 'teacher' ? 'Professor' : 'Chat'} · ${formatRelativeTime(recent.conversation.updatedAt)}`,
      cta: 'Retomar',
      to: notebookPath(recent.conversation.notebookId, recent.conversation.id),
    });
  }
  if (lastAttempt && !workspace.isDemo) {
    rows.push({
      icon: ClipboardCheck,
      title: `Simulado: ${lastAttempt.quizTitle}`,
      meta: `Última tentativa: ${lastAttempt.score}/${lastAttempt.totalQuestions} (${Math.round(lastAttempt.percentage)}%) · ${formatRelativeTime(lastAttempt.submittedAt)}`,
      cta: 'Refazer',
      to: quizPath(lastAttempt.quizId),
    });
  }
  if (recent.material) {
    rows.push({
      icon: Lightbulb,
      title: recent.material.title,
      meta: `${MATERIAL_LABEL[recent.material.type as MaterialType] ?? 'Material'} · gerado ${formatRelativeTime(recent.material.createdAt)}`,
      cta: 'Ler',
      to: summaryPath(recent.material.id),
    });
  }

  const navigable = !workspace.isDemo;

  return shell(
    <>
      <div className="flex items-center justify-between gap-3">
        <span id="continue-title" className="eyebrow">
          Continuar estudando
        </span>
        <span className="font-mono text-[11px] text-subtle">
          Atualizado {formatRelativeTime(notebook.updatedAt)}
        </span>
      </div>
      <div className="flex items-start gap-3.5">
        <NotebookTile id={notebook.id} title={notebook.title} size="lg" cover={notebook.cover} />
        <div className="min-w-0 flex-1">
          <h2 className="text-[19px] font-semibold tracking-[-0.02em]">{notebook.title}</h2>
          <p className="mt-1 text-[13.5px] text-muted text-pretty">
            {notebook.description ?? 'Sem descrição.'}
          </p>
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
            <TypeTags types={notebook.sourceTypes} />
            <span className="ml-1 text-xs text-subtle">
              {plural(notebook.sourceCount, 'fonte', 'fontes')}
            </span>
          </div>
        </div>
      </div>

      {rows.length > 0 ? (
        <ul className="overflow-hidden rounded-xl border border-[#262626]">
          {rows.map((row) => (
            <li key={row.cta} className="border-t border-line first:border-t-0">
              <Link
                to={row.to}
                className="flex items-center gap-3 bg-inset px-3.5 py-[11px] transition-colors hover:bg-raised"
              >
                <span
                  aria-hidden
                  className="flex size-[30px] shrink-0 items-center justify-center rounded-lg border border-border-input bg-[#1f1f1f] text-dim"
                >
                  <row.icon className="size-[15px]" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{row.title}</span>
                  <span className="block truncate text-xs text-subtle">{row.meta}</span>
                </span>
                <span className="flex shrink-0 items-center gap-1 text-[12.5px] text-soft">
                  {row.cta}
                  <ArrowRight className="size-3.5" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        notebook.sourceCount === 0 &&
        navigable && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#2e2e2e] bg-inset px-3.5 py-3 text-[13px] text-muted">
            Este caderno ainda não tem fontes. Adicione arquivos ou links para estudar com a IA.
            <Button size="sm" variant="secondary" onClick={() => openAddMaterial(notebook.id)}>
              <Upload /> Adicionar fonte
            </Button>
          </div>
        )
      )}

      {navigable && (
        <div className="mt-auto flex flex-wrap gap-2">
          <ButtonLink to={notebookPath(notebook.id)}>
            <NotebookPen /> Abrir caderno
          </ButtonLink>
          <ButtonLink to={flashcardsPath(deck ? notebook.id : undefined)} variant="secondary">
            <Layers /> Revisar flashcards
          </ButtonLink>
        </div>
      )}
    </>,
  );
}

function ProgressCard({
  workspace,
  processing,
  sourcesLoaded,
}: {
  workspace: WorkspaceView;
  processing: number;
  sourcesLoaded: boolean;
}) {
  const { stats } = workspace;
  const updatedToday = workspace.notebooks.filter((notebook) => isToday(notebook.updatedAt)).length;
  const lowest = topicsNeedingReview(workspace.topics, 2);
  const loading = !workspace.aggregatesLoaded;

  return (
    <section
      aria-labelledby="progress-title"
      className="flex min-w-0 flex-col gap-4 rounded-(--radius-card) border border-border bg-[#181818] p-5"
    >
      <div className="flex items-center justify-between gap-2">
        <span id="progress-title" className="eyebrow flex items-center gap-2">
          Seu progresso {workspace.isDemo && <DemoBadge />}
        </span>
        <Link
          to={ROUTES.performance}
          className="inline-flex items-center gap-1 text-[12.5px] text-[#a1a1a1] hover:text-fg"
        >
          Desempenho <ArrowUpRight className="size-[13px]" aria-hidden />
        </Link>
      </div>
      <StatGrid className="grid-cols-2">
        <StatCard
          icon={NotebookText}
          label="Cadernos"
          value={formatNumber(stats.notebooks)}
          hint={
            updatedToday > 0
              ? plural(updatedToday, 'atualizado hoje', 'atualizados hoje')
              : 'nenhum atualizado hoje'
          }
        />
        <StatCard
          icon={Files}
          label="Fontes"
          value={formatNumber(stats.sources)}
          hint={
            !sourcesLoaded
              ? ' '
              : processing > 0
                ? `${formatNumber(processing)} em processamento`
                : stats.sources > 0
                  ? 'todas processadas'
                  : 'nenhuma fonte ainda'
          }
        />
        <StatCard
          icon={Layers}
          label="Flashcards"
          value={loading ? '—' : formatNumber(stats.flashcards)}
          hint={loading ? ' ' : `${formatNumber(stats.dueFlashcards)} para revisar`}
        />
        <StatCard
          icon={Target}
          label="Taxa de acerto"
          value={loading ? '—' : formatPercent(stats.accuracy)}
          hint={
            loading
              ? ' '
              : stats.questionsAnswered === 0
                ? 'nenhuma questão respondida'
                : `em ${plural(stats.questionsAnswered, 'questão respondida', 'questões respondidas')}`
          }
        />
      </StatGrid>
      <div className="flex flex-col gap-0.5">
        <p className="mb-1.5 text-[12.5px] text-muted">Assuntos com menor acerto</p>
        {lowest.length === 0 ? (
          <p className="text-xs text-subtle">
            {loading ? 'Carregando…' : 'Responda simulados para ver seus pontos fracos.'}
          </p>
        ) : (
          lowest.map((topic) => {
            const value = ratio(topic);
            return (
              <Link
                key={`${topic.notebookId}-${topic.topic}`}
                to={ROUTES.performance}
                className="flex flex-col gap-1.5 py-[7px]"
              >
                <span className="flex justify-between gap-2 text-[13px]">
                  <span className="truncate">{topic.topic}</span>
                  <span
                    className={`font-mono text-xs ${value < 0.7 ? 'text-primary-light' : 'text-dim'}`}
                  >
                    {formatPercent(value)}
                  </span>
                </span>
                <span className="h-1 overflow-hidden rounded bg-[#262626]" aria-hidden>
                  <span
                    className={`block h-full rounded ${value < 0.7 ? 'bg-primary' : 'bg-[#bdbdbd]'}`}
                    style={{ width: `${value * 100}%` }}
                  />
                </span>
              </Link>
            );
          })
        )}
      </div>
    </section>
  );
}

function RecentNotebooks({
  workspace,
  notebooks,
}: {
  workspace: WorkspaceView;
  notebooks: NotebookSummary[];
}) {
  const { openCreateNotebook } = useLayout();
  const navigate = useNavigate();
  const recent = notebooks.slice(0, RECENT_NOTEBOOKS);

  return (
    <Panel
      title={<>Cadernos recentes {workspace.isDemo && <DemoBadge />}</>}
      titleId="recent-notebooks-title"
      link={recent.length > 0 ? { to: libraryPath('cadernos'), label: 'Ver todos' } : undefined}
      className="px-2 pt-4 pb-2 [&>div:first-child]:px-2.5"
    >
      {workspace.status === 'loading' ? (
        <div className="space-y-2 p-2.5" role="status" aria-label="Carregando cadernos">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-11" />
          ))}
        </div>
      ) : recent.length === 0 ? (
        <div className="p-2">
          <EmptyState
            compact
            icon={FolderPlus}
            title="Nenhum caderno ainda"
            description="Crie um caderno para reunir PDFs, slides, documentos ou links sobre um assunto."
            action={
              <Button variant="secondary" size="sm" onClick={openCreateNotebook}>
                <FolderPlus /> Criar caderno
              </Button>
            }
          />
        </div>
      ) : (
        <ul>
          {recent.map((notebook) => {
            const content = (
              <>
                <NotebookTile id={notebook.id} title={notebook.title} cover={notebook.cover} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13.5px] font-medium">{notebook.title}</span>
                  <span className="block truncate text-xs text-subtle">
                    {notebook.description ?? 'Sem descrição.'}
                  </span>
                </span>
                <span className="hidden shrink-0 lg:block">
                  <TypeTags types={notebook.sourceTypes} max={3} />
                </span>
                <span className="min-w-[74px] shrink-0 text-right text-xs text-subtle">
                  {formatRelativeTime(notebook.updatedAt)}
                </span>
                <ChevronRight className="size-[15px] shrink-0 text-[#555]" aria-hidden />
              </>
            );
            return (
              <li key={notebook.id}>
                {workspace.isDemo ? (
                  <div className="flex items-center gap-3 rounded-[10px] p-2.5">{content}</div>
                ) : (
                  <button
                    type="button"
                    onClick={() => navigate(notebookPath(notebook.id))}
                    className="flex w-full items-center gap-3 rounded-[10px] p-2.5 text-left transition-colors hover:bg-[#1f1f1f]"
                    aria-label={`Abrir caderno ${notebook.title}`}
                  >
                    {content}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function LearningTools({
  workspace,
  materialCount,
}: {
  workspace: WorkspaceView;
  materialCount: number;
}) {
  const navigate = useNavigate();
  const { stats, quizzes } = workspace;
  const best = quizzes.reduce<number | null>(
    (max, quiz) => (quiz.bestScore === null ? max : Math.max(max ?? 0, quiz.bestScore)),
    null,
  );

  function openTutor() {
    const remembered = lastNotebookId();
    const target =
      workspace.notebooks.find((notebook) => notebook.id === remembered) ?? workspace.notebooks[0];
    navigate(target && !workspace.isDemo ? notebookPath(target.id) : libraryPath('cadernos'));
  }

  const tools: { icon: LucideIcon; title: string; desc: string; onClick: () => void }[] = [
    { icon: Bot, title: 'Tutor IA', desc: 'Pergunte aos seus materiais', onClick: openTutor },
    {
      icon: ScrollText,
      title: 'Resumos e guias',
      desc:
        materialCount > 0
          ? plural(materialCount, 'material gerado', 'materiais gerados')
          : 'Gere resumos das suas fontes',
      onClick: () => navigate(ROUTES.summaries),
    },
    {
      icon: Layers,
      title: 'Flashcards',
      desc:
        stats.flashcards > 0
          ? `${plural(stats.dueFlashcards, 'cartão', 'cartões')} para revisar`
          : 'Memorize com repetição',
      onClick: () => navigate(ROUTES.flashcards),
    },
    {
      icon: ClipboardCheck,
      title: 'Simulados',
      desc:
        quizzes.length > 0
          ? `${plural(quizzes.length, 'simulado', 'simulados')}${best !== null ? ` · melhor nota ${formatPercent(best)}` : ''}`
          : 'Teste seus conhecimentos',
      onClick: () => navigate(ROUTES.quizzes),
    },
  ];

  return (
    <section aria-labelledby="tools-title" className="flex flex-col gap-3">
      <h2 id="tools-title" className="eyebrow">
        Ferramentas de aprendizagem
      </h2>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3">
        {tools.map((tool) => (
          <button
            key={tool.title}
            type="button"
            onClick={tool.onClick}
            className="flex items-center gap-3 rounded-[14px] border border-border bg-card p-4 text-left transition-[background-color,border-color,transform] hover:-translate-y-px hover:border-[#363636] hover:bg-raised"
          >
            <span
              aria-hidden
              className="flex size-[34px] shrink-0 items-center justify-center rounded-[10px] border border-[#2e2e2e] bg-[#222] text-[#e5e5e5]"
            >
              <tool.icon className="size-[17px]" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[13.5px] font-medium">{tool.title}</span>
              <span className="mt-0.5 block truncate text-xs text-subtle">{tool.desc}</span>
            </span>
            <ArrowUpRight className="size-[15px] shrink-0 text-[#5c5c5c]" aria-hidden />
          </button>
        ))}
      </div>
    </section>
  );
}

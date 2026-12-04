import {
  BookOpenText,
  ChevronRight,
  ClipboardCheck,
  FileText,
  Layers,
  Lightbulb,
  LoaderCircle,
  NotebookTabs,
  ScrollText,
  Sparkles,
  Target,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { cn } from '@/lib/cn';
import { isNew } from '@/lib/format';
import { MATERIAL_LABEL, type MaterialType } from '@/services/study';
import { summaryPath } from '../layout/nav-items';
import { Button, IconButton } from '../ui/button';

export type ToolId = MaterialType | 'flashcards' | 'quiz';

interface Tool {
  id: ToolId;
  label: string;
  desc: string;
  icon: LucideIcon;
}

const TOOLS: Tool[] = [
  {
    id: 'summary',
    label: 'Gerar resumo',
    desc: 'Visão geral de todas as fontes',
    icon: ScrollText,
  },
  {
    id: 'study_guide',
    label: 'Criar guia de estudos',
    desc: 'Roteiro com tópicos e perguntas',
    icon: BookOpenText,
  },
  { id: 'flashcards', label: 'Gerar flashcards', desc: 'Cartões de frente e verso', icon: Layers },
  {
    id: 'quiz',
    label: 'Criar simulado',
    desc: 'Múltipla escolha com gabarito',
    icon: ClipboardCheck,
  },
  {
    id: 'key_concepts',
    label: 'Revisar conceitos',
    desc: 'Conceitos-chave explicados',
    icon: Lightbulb,
  },
  {
    id: 'glossary',
    label: 'Glossário',
    desc: 'Termos e definições das fontes',
    icon: NotebookTabs,
  },
  {
    id: 'review',
    label: 'Revisão final',
    desc: 'Pontos para revisar antes da prova',
    icon: Target,
  },
  {
    id: 'topic_summary',
    label: 'Resumo por tópico',
    desc: 'Aprofunde um assunto específico',
    icon: Sparkles,
  },
];

export interface GeneratedItem {
  id: string;
  type: MaterialType;
  title: string;
  createdAt: string;
}

/** Right column of the study environment: generators based on the notebook's sources. */
export function ToolsPanel({
  materials,
  busy,
  disabled,
  onRun,
  onClose,
}: {
  materials: GeneratedItem[] | null;
  /** Tool currently generating, if any. */
  busy: ToolId | null;
  /** Reason the tools are unavailable (e.g. no ready source), or null. */
  disabled: string | null;
  onRun: (tool: ToolId, topic?: string) => void;
  onClose?: () => void;
}) {
  const [askingTopic, setAskingTopic] = useState(false);
  const [topic, setTopic] = useState('');

  function submitTopic(event: FormEvent) {
    event.preventDefault();
    if (topic.trim().length < 2) return;
    onRun('topic_summary', topic.trim());
    setAskingTopic(false);
    setTopic('');
  }

  return (
    <aside aria-label="Ferramentas" className="flex h-full min-h-0 flex-col bg-panel">
      <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-3.5 pb-1.5">
        <h2 className="text-[13.5px] font-semibold">Ferramentas</h2>
        <span className="font-mono text-[10px] tracking-[0.06em] text-faint">
          BASEADO NAS FONTES
        </span>
        {onClose && (
          <IconButton label="Fechar ferramentas" size="icon-sm" onClick={onClose} className="-mr-1">
            <X />
          </IconButton>
        )}
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 pt-1 pb-3">
        {disabled && (
          <p className="mx-2 mb-1 rounded-lg border border-[#262626] bg-card px-2.5 py-2 text-[11.5px] leading-snug text-muted">
            {disabled}
          </p>
        )}
        <ul className="flex flex-col gap-0.5">
          {TOOLS.map((tool) => {
            const running = busy === tool.id;
            return (
              <li key={tool.id}>
                <button
                  type="button"
                  disabled={busy !== null || disabled !== null}
                  onClick={() =>
                    tool.id === 'topic_summary' ? setAskingTopic((open) => !open) : onRun(tool.id)
                  }
                  aria-expanded={tool.id === 'topic_summary' ? askingTopic : undefined}
                  className={cn(
                    'flex w-full items-center gap-[11px] rounded-[10px] px-2 py-2.5 text-left transition-[background-color,opacity] enabled:hover:bg-[#1b1b1b]',
                    (busy !== null && !running) || disabled ? 'opacity-50' : '',
                  )}
                >
                  <span
                    aria-hidden
                    className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-border-input bg-[#1e1e1e] text-[#e5e5e5]"
                  >
                    <tool.icon className="size-[15px]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">{tool.label}</span>
                    <span className="mt-px block text-[11.5px] text-subtle">{tool.desc}</span>
                  </span>
                  {running ? (
                    <LoaderCircle
                      className="size-[15px] animate-spin text-primary"
                      aria-label="Gerando"
                    />
                  ) : (
                    <ChevronRight className="size-[15px] text-[#555]" aria-hidden />
                  )}
                </button>
                {tool.id === 'topic_summary' && askingTopic && (
                  <form onSubmit={submitTopic} className="mx-2 mt-1 mb-2 flex gap-1.5">
                    <label className="sr-only" htmlFor="topic-summary-input">
                      Tópico do resumo
                    </label>
                    <input
                      id="topic-summary-input"
                      autoFocus
                      value={topic}
                      maxLength={200}
                      onChange={(event) => setTopic(event.target.value)}
                      placeholder="Ex.: rotações em árvores AVL"
                      className="h-8 min-w-0 flex-1 rounded-lg border border-[#2e2e2e] bg-inset px-2.5 text-[12.5px] outline-none focus:border-primary-light"
                    />
                    <Button type="submit" size="sm" disabled={topic.trim().length < 2}>
                      Gerar
                    </Button>
                  </form>
                )}
              </li>
            );
          })}
        </ul>

        <div className="mx-2 my-2.5 h-px bg-divider" aria-hidden />
        <p className="mx-2 mt-0.5 mb-1.5 font-mono text-[10px] tracking-[0.09em] text-[#777] uppercase">
          Gerados neste caderno
        </p>
        {busy && busy !== 'flashcards' && busy !== 'quiz' && (
          <div
            role="status"
            className="mx-1 mb-1 flex flex-col gap-2 rounded-[10px] border border-[#262626] bg-card p-2.5"
          >
            <span className="flex items-center gap-1.5 text-xs text-dim">
              <Sparkles className="size-[13px] text-primary" aria-hidden />
              Gerando {MATERIAL_LABEL[busy].toLowerCase()}… pode levar alguns minutos.
            </span>
            <span className="h-[7px] w-[90%] animate-shimmer rounded bg-[linear-gradient(90deg,#1c1c1c_0%,#2a2a2a_50%,#1c1c1c_100%)] bg-size-[200%_100%]" />
            <span className="h-[7px] w-[70%] animate-shimmer rounded bg-[linear-gradient(90deg,#1c1c1c_0%,#2a2a2a_50%,#1c1c1c_100%)] bg-size-[200%_100%]" />
          </div>
        )}
        {materials === null ? null : materials.length === 0 ? (
          <p className="mx-2 text-xs leading-normal text-[#777]">
            Resumos, guias e glossários gerados aparecem aqui.
          </p>
        ) : (
          <ul className="flex flex-col">
            {materials.map((material) => (
              <li key={material.id}>
                <Link
                  to={summaryPath(material.id)}
                  className="flex animate-slide-up items-center gap-2.5 rounded-[9px] px-2 py-[9px] hover:bg-[#1b1b1b]"
                  title={material.title}
                >
                  <FileText className="size-3.5 shrink-0 text-subtle" aria-hidden />
                  <span className="min-w-0 flex-1 truncate text-[12.5px]">
                    {MATERIAL_LABEL[material.type]}
                    <span className="sr-only">: {material.title}</span>
                  </span>
                  {isNew(material.createdAt) && (
                    <span className="rounded-[5px] bg-primary/14 px-1.5 py-px font-mono text-[10px] text-primary-light">
                      NOVO
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
}

import {
  ArrowUp,
  Bot,
  ChevronDown,
  CircleAlert,
  Copy,
  FileText,
  Files,
  GraduationCap,
  MessageSquare,
  SquarePen,
  Trash2,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/cn';
import { errorMessage } from '@/lib/errors';
import { formatLocation, formatRelativeTime, plural } from '@/lib/format';
import {
  MODE_LABEL,
  tutorApi,
  type CitationDto,
  type ConversationDto,
  type MessageDto,
  type TutorMode,
} from '@/services/tutor';
import { BrandMark } from '../layout/brand';
import { Button, IconButton } from '../ui/button';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { Skeleton } from '../ui/skeleton';
import { FormError } from '../ui/text-field';
import { AnswerText } from './answer-text';

const MAX_LENGTH = 2000;

const MODE_ICON: Record<TutorMode, LucideIcon> = { chat: MessageSquare, teacher: GraduationCap };

const MODE_INFO: Record<TutorMode, { hint: string; title: string; description: string }> = {
  chat: {
    hint: 'Respostas diretas com citações',
    title: 'Pergunte aos seus materiais',
    description:
      'Respostas diretas, sempre com as fontes citadas. Se o assunto não estiver nos materiais, o tutor avisa.',
  },
  teacher: {
    hint: 'Passo a passo + pergunta de prática',
    title: 'Aula particular',
    description:
      'O tutor explica passo a passo, com base nas suas fontes, e termina com uma pergunta para você praticar.',
  },
};

export interface TutorPanelProps {
  notebookId: string;
  /** Conversation from the URL (`?c=`), or null. */
  conversationId: string | null;
  onConversationChange: (id: string | null, options?: { replace?: boolean }) => void;
  /** Ready sources in the notebook and the ones the student kept checked. */
  usableCount: number;
  usedSourceIds: string[];
  usageLabel: string;
  /** Questions derived from the notebook's real data (weak topics, source titles). */
  suggestions: string[];
  /** Opens the sources list (on mobile, switches tab). */
  onShowSources: () => void;
}

/** Center column of the study environment: conversations with the tutor. */
export function TutorPanel({
  notebookId,
  conversationId,
  onConversationChange,
  usableCount,
  usedSourceIds,
  usageLabel,
  suggestions,
  onShowSources,
}: TutorPanelProps) {
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<ConversationDto[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [messages, setMessages] = useState<{ id: string; items: MessageDto[] } | null>(null);
  const [loadFailure, setLoadFailure] = useState<{ id: string; message: string } | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<{ question: string; sources: number } | null>(null);
  const [sendError, setSendError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<ConversationDto | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    let active = true;
    tutorApi
      .list(notebookId)
      .then((data) => {
        if (!active) return;
        setConversations(data);
        setListError(null);
      })
      .catch((err: unknown) => {
        if (active) setListError(errorMessage(err, 'Não foi possível carregar as conversas.'));
      });
    return () => {
      active = false;
    };
  }, [notebookId]);

  const sorted = (conversations ?? []).toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const conversation = sorted.find((item) => item.id === conversationId) ?? null;

  // No conversation in the URL (or a stale one): reopen the most recent.
  useEffect(() => {
    if (conversations === null) return;
    if (conversationId && conversations.some((item) => item.id === conversationId)) return;
    const latest = conversations.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
    if (latest) onConversationChange(latest.id, { replace: true });
    else if (conversationId) onConversationChange(null, { replace: true });
  }, [conversations, conversationId, onConversationChange]);

  useEffect(() => {
    if (!conversation) return;
    const id = conversation.id;
    let active = true;
    tutorApi
      .messages(id)
      .then((items) => active && setMessages({ id, items }))
      .catch(
        (err: unknown) =>
          active &&
          setLoadFailure({
            id,
            message: errorMessage(err, 'Não foi possível carregar a conversa.'),
          }),
      );
    return () => {
      active = false;
    };
    // Reload only when the conversation itself changes, not when its updatedAt does.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversation?.id]);

  const items = conversation && messages?.id === conversation.id ? messages.items : null;
  const messagesError =
    conversation && loadFailure?.id === conversation.id ? loadFailure.message : null;

  useEffect(() => {
    const box = scrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [items, pending]);

  useEffect(() => {
    if (!pickerOpen) return;
    const close = (event: globalThis.KeyboardEvent) =>
      event.key === 'Escape' && setPickerOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [pickerOpen]);

  function upsert(updated: ConversationDto) {
    setConversations((current) => [
      updated,
      ...(current ?? []).filter((item) => item.id !== updated.id),
    ]);
  }

  async function startConversation(mode: TutorMode): Promise<ConversationDto | null> {
    setPickerOpen(false);
    try {
      const created = await tutorApi.create(notebookId, mode);
      upsert(created);
      setMessages({ id: created.id, items: [] });
      onConversationChange(created.id);
      textareaRef.current?.focus();
      return created;
    } catch (err) {
      showToast({
        title: errorMessage(err, 'Não foi possível criar a conversa.'),
        variant: 'error',
      });
      return null;
    }
  }

  async function send(text = draft) {
    const content = text.trim();
    if (content.length < 2 || pending) return;
    if (usableCount === 0) {
      setSendError('Adicione uma fonte e aguarde o processamento para conversar com o tutor.');
      return;
    }
    if (usedSourceIds.length === 0) {
      setSendError('Marque ao menos uma fonte para o tutor consultar.');
      return;
    }
    setSendError(null);
    setDraft('');
    setPending({ question: content, sources: usedSourceIds.length });
    try {
      const target = conversation ?? (await startConversation('chat'));
      if (!target) {
        setDraft(content);
        return;
      }
      // All ready sources checked: let the API search the whole notebook.
      const filter = usedSourceIds.length < usableCount ? usedSourceIds : [];
      const result = await tutorApi.ask(target.id, content, filter);
      setMessages((current) => ({
        id: target.id,
        items: [
          ...(current?.id === target.id ? current.items : []),
          result.question,
          result.answer,
        ],
      }));
      upsert(result.conversation);
    } catch (err) {
      setDraft(content);
      setSendError(errorMessage(err, 'Não foi possível enviar a pergunta.'));
    } finally {
      setPending(null);
    }
  }

  async function removeConversation(target: ConversationDto) {
    await tutorApi.remove(target.id);
    const rest = (conversations ?? []).filter((item) => item.id !== target.id);
    setConversations(rest);
    if (target.id === conversation?.id) {
      const next = rest.toSorted((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
      onConversationChange(next?.id ?? null, { replace: true });
    }
    showToast({ title: 'Conversa excluída', variant: 'success' });
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const mode = conversation?.mode ?? 'chat';
  const ModeIcon = MODE_ICON[mode];
  const loadingList = conversations === null && !listError;
  const empty = conversation !== null && items !== null && items.length === 0 && !pending;
  const canSend = draft.trim().length >= 2 && !pending;

  return (
    <section aria-label="Tutor" className="relative flex h-full min-h-0 min-w-0 flex-col">
      <div className="flex h-[50px] shrink-0 items-center gap-2.5 border-b border-[#1c1c1c] px-4">
        <button
          type="button"
          onClick={() => setPickerOpen((open) => !open)}
          aria-label={`Trocar conversa: ${conversation ? (conversation.title ?? 'Nova conversa') : 'nenhuma selecionada'}`}
          aria-expanded={pickerOpen}
          aria-haspopup="dialog"
          className="flex h-8 min-w-0 items-center gap-2 rounded-[9px] border border-transparent pr-2.5 pl-2 text-[13.5px] font-medium hover:border-border-input hover:bg-[#1a1a1a]"
        >
          <ModeIcon className="size-[15px] shrink-0 text-primary" aria-hidden />
          <span className="truncate">
            {conversation ? (conversation.title ?? 'Nova conversa') : 'Conversas'}
          </span>
          <ChevronDown className="size-3.5 shrink-0 text-subtle" aria-hidden />
        </button>
        {conversation && (
          <span className="rounded-md border border-primary/25 bg-primary/10 px-[7px] py-[3px] font-mono text-[10px] tracking-[0.06em] whitespace-nowrap text-primary-light uppercase">
            {MODE_LABEL[conversation.mode]}
          </span>
        )}
        <div className="flex-1" />
        <Button size="xs" variant="secondary" onClick={() => setPickerOpen(true)}>
          <SquarePen /> <span className="max-sm:sr-only">Nova conversa</span>
        </Button>
      </div>

      {pickerOpen && (
        <>
          <button
            type="button"
            tabIndex={-1}
            aria-hidden
            className="absolute inset-0 z-5 cursor-default"
            onClick={() => setPickerOpen(false)}
          />
          <div
            role="dialog"
            aria-label="Conversas"
            className="absolute top-[46px] left-3 z-6 w-[min(340px,calc(100%-24px))] animate-pop rounded-[14px] border border-border-strong bg-[#1b1b1b] p-1.5 shadow-[0_18px_48px_rgba(0,0,0,.55)]"
          >
            <p className="mx-2 my-1.5 font-mono text-[10px] tracking-[0.09em] text-[#777] uppercase">
              Nova conversa
            </p>
            <div className="grid grid-cols-2 gap-1.5 px-0.5 pb-1.5">
              {(['chat', 'teacher'] as const).map((item) => {
                const Icon = MODE_ICON[item];
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => void startConversation(item)}
                    className="flex flex-col items-start gap-1 rounded-[10px] border border-[#2c2c2c] bg-inset p-2.5 text-left hover:border-primary"
                  >
                    <span className="flex items-center gap-1.5 text-[13px] font-medium">
                      <Icon className="size-3.5 text-primary" aria-hidden />
                      {MODE_LABEL[item]}
                    </span>
                    <span className="text-[11.5px] leading-[1.35] text-subtle">
                      {MODE_INFO[item].hint}
                    </span>
                  </button>
                );
              })}
            </div>
            {sorted.length > 0 && (
              <>
                <p className="mx-2 mt-1.5 mb-1 font-mono text-[10px] tracking-[0.09em] text-[#777] uppercase">
                  Histórico
                </p>
                <ul className="max-h-[280px] overflow-y-auto">
                  {sorted.map((item) => {
                    const Icon = MODE_ICON[item.mode];
                    const current = item.id === conversation?.id;
                    return (
                      <li key={item.id} className="group flex items-center">
                        <button
                          type="button"
                          aria-current={current || undefined}
                          onClick={() => {
                            onConversationChange(item.id);
                            setPickerOpen(false);
                          }}
                          className={cn(
                            'flex min-w-0 flex-1 items-center gap-2.5 rounded-[9px] p-2 text-left hover:bg-[#242424]',
                            current && 'bg-[#242424]',
                          )}
                        >
                          <Icon className="size-3.5 shrink-0 text-subtle" aria-hidden />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[13px]">
                              {item.title ?? 'Nova conversa'}
                            </span>
                            <span className="block text-[11px] text-faint">
                              {MODE_LABEL[item.mode]} · {formatRelativeTime(item.updatedAt)}
                            </span>
                          </span>
                        </button>
                        <IconButton
                          label={`Excluir conversa ${item.title ?? 'sem título'}`}
                          tone="danger"
                          size="icon-sm"
                          onClick={() => {
                            setPickerOpen(false);
                            setDeleting(item);
                          }}
                          className="opacity-60 group-hover:opacity-100 focus-visible:opacity-100"
                        >
                          <Trash2 />
                        </IconButton>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
          </div>
        </>
      )}

      <div
        ref={scrollRef}
        className="min-h-0 flex-1 overflow-y-auto px-5 pt-6 pb-3"
        aria-live="polite"
      >
        <div className="mx-auto flex max-w-[720px] flex-col gap-[22px]">
          {listError ? (
            <FormError message={listError} />
          ) : loadingList || (conversation && items === null && !messagesError) ? (
            <div className="flex flex-col gap-3" role="status" aria-label="Carregando conversa">
              <Skeleton className="ml-auto h-10 w-2/3" />
              <Skeleton className="h-24 w-5/6" />
            </div>
          ) : messagesError ? (
            <FormError message={messagesError} />
          ) : !conversation && !pending ? (
            <Intro
              icon={Bot}
              title="Escolha ou comece uma conversa"
              description="No modo Chat as respostas são diretas; no modo Professor, o tutor explica passo a passo e propõe uma pergunta para você praticar."
            >
              <div className="mt-1.5 flex flex-wrap justify-center gap-2">
                <Button size="sm" onClick={() => void startConversation('chat')}>
                  <MessageSquare /> Chat
                </Button>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => void startConversation('teacher')}
                >
                  <GraduationCap /> Modo professor
                </Button>
              </div>
              {usableCount === 0 && (
                <p className="mt-2 max-w-[420px] rounded-[10px] border border-warning/25 bg-warning/8 px-3 py-2 text-[12.5px] leading-normal text-warning">
                  O tutor ainda não tem o que ler: adicione uma fonte e aguarde o processamento.
                </p>
              )}
            </Intro>
          ) : empty ? (
            <Intro
              icon={ModeIcon}
              title={MODE_INFO[mode].title}
              description={MODE_INFO[mode].description}
            />
          ) : (
            items?.map((message) =>
              message.role === 'user' ? (
                <UserBubble key={message.id} content={message.content} />
              ) : (
                <AssistantMessage
                  key={message.id}
                  message={message}
                  onCopy={() =>
                    void navigator.clipboard
                      ?.writeText(message.content)
                      .then(() => showToast({ title: 'Resposta copiada', variant: 'success' }))
                      .catch(() =>
                        showToast({ title: 'Não foi possível copiar.', variant: 'error' }),
                      )
                  }
                />
              ),
            )
          )}
          {pending && (
            <>
              <UserBubble content={pending.question} />
              <div className="flex animate-fade-in gap-3" role="status">
                <BrandMark className="size-[26px]" />
                <div className="flex flex-1 flex-col gap-2.5 pt-1">
                  <p className="flex items-center gap-2 text-[13px] text-[#a1a1a1]">
                    Consultando {plural(pending.sources, 'fonte', 'fontes')}
                    <span className="inline-flex gap-[3px]" aria-hidden>
                      {[0, 200, 400].map((delay) => (
                        <span
                          key={delay}
                          className="size-1 animate-dot rounded-full bg-primary"
                          style={{ animationDelay: `${delay}ms` }}
                        />
                      ))}
                    </span>
                  </p>
                  <span className="h-[9px] w-[88%] animate-shimmer rounded-[5px] bg-[linear-gradient(90deg,#1a1a1a_0%,#262626_50%,#1a1a1a_100%)] bg-size-[200%_100%]" />
                  <span className="h-[9px] w-[72%] animate-shimmer rounded-[5px] bg-[linear-gradient(90deg,#1a1a1a_0%,#262626_50%,#1a1a1a_100%)] bg-size-[200%_100%]" />
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="shrink-0 px-4 pt-2 pb-4">
        <div className="mx-auto flex max-w-[720px] flex-col gap-2">
          {suggestions.length > 0 && !pending && (!items || items.length === 0) && (
            <ul
              className="scrollbar-none flex gap-1.5 overflow-x-auto pb-0.5"
              aria-label="Sugestões de perguntas"
            >
              {suggestions.map((suggestion) => (
                <li key={suggestion} className="shrink-0">
                  <button
                    type="button"
                    onClick={() => void send(suggestion)}
                    disabled={usableCount === 0}
                    className="inline-flex h-[30px] items-center gap-1.5 rounded-full border border-border-input bg-inset px-[11px] text-[12.5px] whitespace-nowrap text-dim enabled:hover:border-border-hover enabled:hover:text-fg disabled:opacity-50"
                  >
                    {suggestion}
                  </button>
                </li>
              ))}
            </ul>
          )}
          <FormError message={sendError} />
          <form
            onSubmit={(event) => {
              event.preventDefault();
              void send();
            }}
            className="rounded-2xl border border-[#2e2e2e] bg-[#181818] pt-2.5 pr-2.5 pb-2 pl-3.5 shadow-[0_8px_28px_rgba(0,0,0,.25)] focus-within:border-border-hover"
          >
            <label htmlFor="tutor-question" className="sr-only">
              Sua pergunta
            </label>
            <textarea
              ref={textareaRef}
              id="tutor-question"
              rows={2}
              maxLength={MAX_LENGTH}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
              disabled={pending !== null}
              placeholder={
                mode === 'teacher'
                  ? 'O que você quer aprender?'
                  : 'Faça uma pergunta sobre seus materiais…'
              }
              className="w-full resize-none border-none bg-transparent py-0.5 text-sm leading-normal outline-none focus-visible:outline-none disabled:opacity-60"
            />
            <div className="mt-1 flex items-center gap-2">
              <button
                type="button"
                onClick={onShowSources}
                className="inline-flex h-[26px] max-w-[60%] items-center gap-[5px] overflow-hidden rounded-full border border-[#2c2c2c] bg-[#1e1e1e] px-[9px] text-[11.5px] whitespace-nowrap text-[#a1a1a1] hover:text-fg"
              >
                <Files className="size-3 shrink-0" aria-hidden />
                <span className="truncate">{usageLabel}</span>
              </button>
              <div className="flex-1" />
              <span className="hidden font-mono text-[10.5px] whitespace-nowrap text-[#666] lg:inline">
                Enter envia · Shift+Enter quebra linha
              </span>
              <button
                type="submit"
                aria-label="Enviar pergunta"
                disabled={!canSend}
                className={cn(
                  'inline-flex size-8 shrink-0 items-center justify-center rounded-[10px] transition-colors',
                  canSend
                    ? 'bg-primary text-white hover:bg-primary-hover'
                    : 'bg-[#242424] text-[#555]',
                )}
              >
                <ArrowUp className="size-[17px]" strokeWidth={2.25} />
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Excluir conversa?"
        description="As perguntas e respostas desta conversa serão removidas. Esta ação não pode ser desfeita."
        confirmLabel="Excluir conversa"
        icon={Trash2}
        onConfirm={() => removeConversation(deleting!)}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

function Intro({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex animate-fade-in flex-col items-center gap-2.5 px-2 pt-9 pb-2 text-center">
      <span className="flex size-11 items-center justify-center rounded-[13px] border border-[#2e2e2e] bg-raised text-primary">
        <Icon className="size-[21px]" aria-hidden />
      </span>
      <h2 className="text-lg font-semibold tracking-[-0.02em]">{title}</h2>
      <p className="max-w-[420px] text-[13.5px] leading-normal text-muted">{description}</p>
      {children}
    </div>
  );
}

function UserBubble({ content }: { content: string }) {
  return (
    <div className="flex animate-slide-up justify-end">
      <p className="max-w-[80%] rounded-[14px_14px_4px_14px] border border-[#2c2c2c] bg-elevated px-3.5 py-2.5 text-sm leading-normal whitespace-pre-line">
        {content}
      </p>
    </div>
  );
}

function AssistantMessage({ message, onCopy }: { message: MessageDto; onCopy: () => void }) {
  const [open, setOpen] = useState<number | null>(null);
  const count = message.citations.length;
  return (
    <div className="flex animate-slide-up gap-3">
      <BrandMark className="mt-px size-[26px]" />
      <div className="flex min-w-0 flex-1 flex-col gap-2.5">
        <div className="text-[#e5e5e5] [&_strong]:text-fg">
          <AnswerText
            text={message.content}
            onCite={(index) => setOpen((current) => (current === index ? null : index))}
          />
        </div>
        {message.answeredFromSources === false && (
          <p className="flex items-center gap-1.5 text-xs text-warning">
            <CircleAlert className="size-[13px]" aria-hidden />
            Os materiais não cobrem totalmente esta pergunta.
          </p>
        )}
        {count > 0 && (
          <ol
            aria-label="Fontes citadas"
            className="overflow-hidden rounded-xl border border-[#242424]"
          >
            {message.citations.map((citation) => (
              <CitationRow
                key={citation.index}
                citation={citation}
                open={open === citation.index}
                onToggle={() =>
                  setOpen((current) => (current === citation.index ? null : citation.index))
                }
              />
            ))}
          </ol>
        )}
        <div className="-mt-0.5 flex items-center gap-1">
          <span className="mr-1 text-[11.5px] text-[#777]">
            {count > 0 ? `${plural(count, 'fonte citada', 'fontes citadas')}` : 'Sem citações'}
          </span>
          <IconButton label="Copiar resposta" size="icon-sm" onClick={onCopy}>
            <Copy />
          </IconButton>
        </div>
      </div>
    </div>
  );
}

function CitationRow({
  citation,
  open,
  onToggle,
}: {
  citation: CitationDto;
  open: boolean;
  onToggle: () => void;
}) {
  const where = formatLocation(citation);
  return (
    <li className={cn('border-b border-divider last:border-b-0', open && 'bg-[#161616]')}>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={citation.quote ? open : undefined}
        className="flex w-full items-center gap-[9px] px-[11px] py-2 text-left hover:bg-[#1a1a1a]"
      >
        <span className="min-w-[18px] font-mono text-[10.5px] font-semibold text-primary-light">
          [{citation.index}]
        </span>
        <FileText className="size-[13px] shrink-0 text-subtle" aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[12.5px]">
          {citation.sourceTitle ?? 'Fonte excluída'}
        </span>
        {where && (
          <span className="font-mono text-[10.5px] whitespace-nowrap text-faint">{where}</span>
        )}
      </button>
      {open && citation.quote && (
        <blockquote className="mx-3 mb-[11px] ml-[39px] animate-fade-in border-l-2 border-primary/50 py-0.5 pl-3 text-[12.5px] leading-[1.55] whitespace-pre-line text-[#a1a1a1]">
          “{citation.quote}”
        </blockquote>
      )}
    </li>
  );
}

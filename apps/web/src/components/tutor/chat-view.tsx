import { Bot, CircleAlert, GraduationCap, LoaderCircle, MessageSquare, Send } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';
import { ApiError } from '@/services/api';
import type { SourceDto } from '@/services/sources';
import { tutorApi, type ConversationDto, type MessageDto } from '@/services/tutor';
import { SourceFilter } from '../sources/source-filter';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { EmptyState } from '../ui/empty-state';
import { Skeleton } from '../ui/skeleton';
import { FormError } from '../ui/text-field';
import { AnswerText } from './answer-text';

const MAX_LENGTH = 2000;

function where(citation: MessageDto['citations'][number]) {
  if (citation.pageNumber !== null) return `pág. ${citation.pageNumber}`;
  if (citation.slideNumber !== null) return `slide ${citation.slideNumber}`;
  return null;
}

function AssistantMessage({ message }: { message: MessageDto }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="flex gap-3">
      <span
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary-subtle text-primary-light"
        aria-hidden
      >
        <Bot className="size-4" />
      </span>
      <div className="min-w-0 flex-1 space-y-3 rounded-2xl rounded-tl-sm border border-border bg-card p-4">
        <AnswerText text={message.content} onCite={(index) => setOpen(index)} />
        {message.answeredFromSources === false && (
          <p className="flex items-center gap-1.5 text-xs text-warning">
            <CircleAlert className="size-3.5" aria-hidden /> Os materiais não cobrem totalmente esta
            pergunta.
          </p>
        )}
        {message.citations.length > 0 && (
          <ol className="space-y-1.5 border-t border-border pt-3" aria-label="Fontes citadas">
            {message.citations.map((citation) => (
              <li key={citation.index}>
                <details
                  open={open === citation.index}
                  onToggle={(event) => {
                    const isOpen = (event.target as HTMLDetailsElement).open;
                    setOpen((current) =>
                      isOpen ? citation.index : current === citation.index ? null : current,
                    );
                  }}
                  className="group rounded-lg text-xs"
                >
                  <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-elevated">
                    <span className="font-semibold text-primary-light">[{citation.index}]</span>
                    <span className="min-w-0 truncate font-medium text-fg">
                      {citation.sourceTitle ?? 'Fonte excluída'}
                    </span>
                    {where(citation) && <Badge>{where(citation)}</Badge>}
                  </summary>
                  {citation.quote && (
                    <blockquote className="mt-1 ml-1.5 border-l-2 border-primary/40 pl-3 whitespace-pre-line text-muted">
                      {citation.quote}
                    </blockquote>
                  )}
                </details>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}

function UserMessage({ content }: { content: string }) {
  return (
    <div className="flex justify-end">
      <p className="max-w-[85%] rounded-2xl rounded-tr-sm bg-primary px-4 py-2.5 text-sm whitespace-pre-line text-white">
        {content}
      </p>
    </div>
  );
}

/** One conversation: history, pending answer and the question box. */
export function ChatView({
  conversation,
  sources,
  onAnswered,
}: {
  conversation: ConversationDto;
  sources: SourceDto[];
  onAnswered: (conversation: ConversationDto) => void;
}) {
  const [messages, setMessages] = useState<MessageDto[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const endRef = useRef<HTMLDivElement>(null);
  const activeSelection = selected.filter((id) => sources.some((source) => source.id === id));

  useEffect(() => {
    let active = true;
    tutorApi
      .messages(conversation.id)
      .then((data) => active && setMessages(data))
      .catch(
        (err: unknown) =>
          active &&
          setLoadError(
            err instanceof ApiError ? err.message : 'Não foi possível carregar a conversa.',
          ),
      );
    return () => {
      active = false;
    };
  }, [conversation.id]);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end', behavior: 'smooth' });
  }, [messages, pending]);

  async function send(event?: FormEvent) {
    event?.preventDefault();
    const content = draft.trim();
    if (content.length < 2 || pending) return;
    setPending(content);
    setError(null);
    setDraft('');
    try {
      const result = await tutorApi.ask(conversation.id, content, activeSelection);
      setMessages((current) => [...(current ?? []), result.question, result.answer]);
      onAnswered(result.conversation);
    } catch (err) {
      setDraft(content);
      setError(err instanceof ApiError ? err.message : 'Não foi possível enviar a pergunta.');
    } finally {
      setPending(null);
    }
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send();
    }
  }

  const ModeIcon = conversation.mode === 'teacher' ? GraduationCap : MessageSquare;

  return (
    <section className="flex min-h-[32rem] min-w-0 flex-col" aria-label="Conversa com o tutor">
      <header className="flex items-center gap-2 border-b border-border pb-3">
        <ModeIcon className="size-4 text-primary-light" aria-hidden />
        <h2 className="min-w-0 truncate font-semibold">{conversation.title ?? 'Nova conversa'}</h2>
        <Badge tone="primary" className="ml-auto">
          {conversation.mode === 'teacher' ? 'Modo professor' : 'Chat'}
        </Badge>
      </header>

      <div className="flex-1 space-y-4 py-4" aria-live="polite">
        {loadError ? (
          <FormError message={loadError} />
        ) : messages === null ? (
          <div className="space-y-3" role="status" aria-label="Carregando conversa">
            <Skeleton className="ml-auto h-10 w-2/3" />
            <Skeleton className="h-24 w-5/6" />
          </div>
        ) : messages.length === 0 && !pending ? (
          <EmptyState
            compact
            icon={ModeIcon}
            title={
              conversation.mode === 'teacher' ? 'Aula particular' : 'Pergunte aos seus materiais'
            }
            description={
              conversation.mode === 'teacher'
                ? 'O tutor explica passo a passo, com base nas suas fontes, e termina com uma pergunta para você praticar.'
                : 'Respostas diretas, sempre com as fontes citadas. Se o assunto não estiver nos materiais, o tutor avisa.'
            }
          />
        ) : (
          messages.map((message) =>
            message.role === 'user' ? (
              <UserMessage key={message.id} content={message.content} />
            ) : (
              <AssistantMessage key={message.id} message={message} />
            ),
          )
        )}
        {pending && (
          <>
            <UserMessage content={pending} />
            <p className="flex items-center gap-2 text-sm text-muted" role="status">
              <LoaderCircle className="size-4 animate-spin" aria-hidden />O tutor está consultando
              seus materiais… isso pode levar até um minuto.
            </p>
          </>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="space-y-2 border-t border-border pt-3">
        <SourceFilter
          sources={sources}
          selected={activeSelection}
          onToggle={(id) =>
            setSelected((current) =>
              current.includes(id) ? current.filter((item) => item !== id) : [...current, id],
            )
          }
        />
        <FormError message={error} />
        <div className="flex items-end gap-2">
          <label htmlFor="tutor-question" className="sr-only">
            Sua pergunta
          </label>
          <textarea
            id="tutor-question"
            rows={2}
            maxLength={MAX_LENGTH}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={handleKeyDown}
            disabled={pending !== null}
            placeholder={
              conversation.mode === 'teacher'
                ? 'O que você quer aprender?'
                : 'Faça uma pergunta sobre seus materiais'
            }
            className={cn(
              'min-h-12 w-full resize-none rounded-xl border border-border bg-card px-3 py-2.5 text-sm text-fg placeholder:text-subtle',
              'transition-colors hover:border-border-strong focus:border-primary-light focus:outline-none disabled:opacity-60',
            )}
          />
          <Button
            type="submit"
            size="icon"
            disabled={pending !== null || draft.trim().length < 2}
            aria-label="Enviar pergunta"
          >
            <Send />
          </Button>
        </div>
        <p className="text-[11px] text-subtle">Enter envia · Shift+Enter quebra a linha</p>
      </form>
    </section>
  );
}

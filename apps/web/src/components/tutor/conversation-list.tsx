import { GraduationCap, MessageSquare, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/format';
import { MODE_LABEL, type ConversationDto, type TutorMode } from '@/services/tutor';
import { Button } from '../ui/button';

export function ConversationList({
  conversations,
  selectedId,
  creating,
  onSelect,
  onCreate,
  onDelete,
}: {
  conversations: ConversationDto[];
  selectedId: string | null;
  creating: boolean;
  onSelect: (id: string) => void;
  onCreate: (mode: TutorMode) => void;
  onDelete: (conversation: ConversationDto) => void;
}) {
  const [mode, setMode] = useState<TutorMode>('chat');

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div
          role="radiogroup"
          aria-label="Modo da nova conversa"
          className="grid grid-cols-2 gap-1 rounded-xl border border-border bg-card p-1"
        >
          {(['chat', 'teacher'] as const).map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={mode === value}
              onClick={() => setMode(value)}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm transition-colors',
                mode === value ? 'bg-primary-subtle text-fg' : 'text-muted hover:text-fg',
              )}
            >
              {value === 'teacher' ? (
                <GraduationCap className="size-4" aria-hidden />
              ) : (
                <MessageSquare className="size-4" aria-hidden />
              )}
              {MODE_LABEL[value]}
            </button>
          ))}
        </div>
        <Button className="w-full" onClick={() => onCreate(mode)} disabled={creating}>
          <Plus /> {creating ? 'Criando…' : 'Nova conversa'}
        </Button>
      </div>

      {conversations.length > 0 && (
        <ul className="space-y-1" aria-label="Conversas">
          {conversations.map((conversation) => {
            const Icon = conversation.mode === 'teacher' ? GraduationCap : MessageSquare;
            const active = conversation.id === selectedId;
            return (
              <li key={conversation.id} className="group flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => onSelect(conversation.id)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex min-w-0 flex-1 items-start gap-2 rounded-xl px-3 py-2 text-left text-sm transition-colors',
                    active ? 'bg-primary-subtle text-fg' : 'text-muted hover:bg-card hover:text-fg',
                  )}
                >
                  <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate font-medium">
                      {conversation.title ?? 'Nova conversa'}
                    </span>
                    <span className="text-xs text-subtle">
                      {MODE_LABEL[conversation.mode]} · {formatRelativeTime(conversation.updatedAt)}
                    </span>
                  </span>
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-8 shrink-0 hover:text-primary-light"
                  onClick={() => onDelete(conversation)}
                  aria-label={`Excluir conversa ${conversation.title ?? 'sem título'}`}
                >
                  <Trash2 />
                </Button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

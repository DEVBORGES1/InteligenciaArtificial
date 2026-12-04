import type { DbClient } from '../config/supabase.js';
import type { Json } from '../types/database.js';
import { toDbAppError } from '../utils/db-error.js';

export type TutorModeValue = 'chat' | 'teacher';

export interface ConversationDto {
  id: string;
  notebookId: string;
  title: string | null;
  mode: TutorModeValue;
  createdAt: string;
  updatedAt: string;
}

export interface CitationDto {
  index: number;
  chunkId: string | null;
  sourceId: string | null;
  /** null when the source was deleted after the answer. */
  sourceTitle: string | null;
  quote: string | null;
  pageNumber: number | null;
  slideNumber: number | null;
}

export interface MessageDto {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  selectedSourceIds: string[];
  /** Assistant only: false when the materials did not cover the question. */
  answeredFromSources: boolean | null;
  citations: CitationDto[];
  createdAt: string;
}

const CONVERSATION_COLUMNS = 'id, notebook_id, title, mode, created_at, updated_at';
const MESSAGE_COLUMNS =
  'id, role, content, selected_source_ids, metadata, created_at, message_citations(citation_index, chunk_id, source_id, quote, page_number, slide_number, sources(title))';

interface ConversationRecord {
  id: string;
  notebook_id: string;
  title: string | null;
  mode: string;
  created_at: string;
  updated_at: string;
}

const toConversation = (row: ConversationRecord): ConversationDto => ({
  id: row.id,
  notebookId: row.notebook_id,
  title: row.title,
  mode: row.mode as TutorModeValue,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

interface MessageRecord {
  id: string;
  role: string;
  content: string;
  selected_source_ids: string[];
  metadata: Json;
  created_at: string;
  message_citations: {
    citation_index: number;
    chunk_id: string | null;
    source_id: string | null;
    quote: string | null;
    page_number: number | null;
    slide_number: number | null;
    sources: { title: string } | null;
  }[];
}

function toMessage(row: MessageRecord): MessageDto {
  const metadata = (row.metadata ?? {}) as { answeredFromSources?: boolean };
  return {
    id: row.id,
    role: row.role as MessageDto['role'],
    content: row.content,
    selectedSourceIds: row.selected_source_ids,
    answeredFromSources: row.role === 'assistant' ? (metadata.answeredFromSources ?? null) : null,
    citations: row.message_citations
      .map((citation) => ({
        index: citation.citation_index,
        chunkId: citation.chunk_id,
        sourceId: citation.source_id,
        sourceTitle: citation.sources?.title ?? null,
        quote: citation.quote,
        pageNumber: citation.page_number,
        slideNumber: citation.slide_number,
      }))
      .sort((a, b) => a.index - b.index),
    createdAt: row.created_at,
  };
}

export interface NewCitation {
  citation_index: number;
  chunk_id: string;
  source_id: string;
  quote: string;
  page_number: number | null;
  slide_number: number | null;
  similarity: number;
}

// Cliente do usuário: o RLS limita tudo às conversas dele.
export const conversationsRepository = {
  async listByNotebook(db: DbClient, notebookId: string): Promise<ConversationDto[]> {
    const { data, error } = await db
      .from('conversations')
      .select(CONVERSATION_COLUMNS)
      .eq('notebook_id', notebookId)
      .order('updated_at', { ascending: false })
      .limit(100);
    if (error) throw toDbAppError(error);
    return data.map(toConversation);
  },

  async findById(db: DbClient, id: string): Promise<ConversationDto | null> {
    const { data, error } = await db
      .from('conversations')
      .select(CONVERSATION_COLUMNS)
      .eq('id', id)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toConversation(data) : null;
  },

  async create(
    db: DbClient,
    row: { user_id: string; notebook_id: string; mode: TutorModeValue; title: string | null },
  ): Promise<ConversationDto> {
    const { data, error } = await db
      .from('conversations')
      .insert(row)
      .select(CONVERSATION_COLUMNS)
      .single();
    if (error) throw toDbAppError(error);
    return toConversation(data);
  },

  async update(
    db: DbClient,
    id: string,
    patch: { title?: string | null },
  ): Promise<ConversationDto | null> {
    const { data, error } = await db
      .from('conversations')
      .update({ ...patch, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select(CONVERSATION_COLUMNS)
      .maybeSingle();
    if (error) throw toDbAppError(error);
    return data ? toConversation(data) : null;
  },

  async remove(db: DbClient, id: string): Promise<boolean> {
    const { data, error } = await db.from('conversations').delete().eq('id', id).select('id');
    if (error) throw toDbAppError(error);
    return data.length > 0;
  },

  async listMessages(db: DbClient, conversationId: string, limit = 200): Promise<MessageDto[]> {
    const { data, error } = await db
      .from('messages')
      .select(MESSAGE_COLUMNS)
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .limit(limit);
    if (error) throw toDbAppError(error);
    return (data as unknown as MessageRecord[]).map(toMessage);
  },

  async addMessage(
    db: DbClient,
    row: {
      user_id: string;
      conversation_id: string;
      role: 'user' | 'assistant';
      content: string;
      selected_source_ids?: string[];
      metadata?: Record<string, Json>;
    },
    citations: NewCitation[] = [],
  ): Promise<MessageDto> {
    const { data, error } = await db.from('messages').insert(row).select('id').single();
    if (error) throw toDbAppError(error);

    if (citations.length > 0) {
      const insert = await db
        .from('message_citations')
        .insert(
          citations.map((citation) => ({ ...citation, user_id: row.user_id, message_id: data.id })),
        );
      if (insert.error) throw toDbAppError(insert.error);
    }

    const created = await db.from('messages').select(MESSAGE_COLUMNS).eq('id', data.id).single();
    if (created.error) throw toDbAppError(created.error);
    return toMessage(created.data as unknown as MessageRecord);
  },

  async removeMessage(db: DbClient, id: string): Promise<void> {
    const { error } = await db.from('messages').delete().eq('id', id);
    if (error) throw toDbAppError(error);
  },
};

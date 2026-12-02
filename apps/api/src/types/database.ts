// Tipos do banco para o cliente Supabase. Recorte dos tipos gerados pelo Supabase
// (`supabase gen types typescript`), apenas com as tabelas que a API já usa.
// Ao usar novas tabelas, copie as definições da geração atualizada.

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

type Table<Row, Insert, Update, Relationships extends unknown[] = []> = {
  Row: Row;
  Insert: Insert;
  Update: Update;
  Relationships: Relationships;
};

type Rel<
  Name extends string,
  Columns extends string[],
  Ref extends string,
  RefColumns extends string[],
> = {
  foreignKeyName: Name;
  columns: Columns;
  isOneToOne: false;
  referencedRelation: Ref;
  referencedColumns: RefColumns;
};

type NotebookFk<T extends string> = Rel<
  `${T}_notebook_id_user_id_fkey`,
  ['notebook_id', 'user_id'],
  'notebooks',
  ['id', 'user_id']
>;

export type NotebookRow = {
  created_at: string;
  description: string | null;
  id: string;
  last_activity_at: string;
  title: string;
  updated_at: string;
  user_id: string;
};

export type SourceRow = {
  created_at: string;
  error_message: string | null;
  id: string;
  metadata: NonNullable<Json>;
  mime_type: string | null;
  notebook_id: string;
  original_url: string | null;
  page_count: number | null;
  processed_at: string | null;
  size_bytes: number | null;
  status: string;
  storage_path: string | null;
  title: string;
  type: string;
  updated_at: string;
  user_id: string;
};

export type DocumentChunkRow = {
  chunk_index: number;
  content: string;
  created_at: string;
  embedding: string | null;
  id: string;
  metadata: NonNullable<Json>;
  notebook_id: string;
  page_number: number | null;
  slide_number: number | null;
  source_id: string;
  token_count: number | null;
  user_id: string;
};

export type ConversationRow = {
  created_at: string;
  id: string;
  mode: string;
  notebook_id: string;
  title: string | null;
  updated_at: string;
  user_id: string;
};

export type MessageRow = {
  content: string;
  conversation_id: string;
  created_at: string;
  id: string;
  metadata: NonNullable<Json>;
  role: string;
  selected_source_ids: string[];
  user_id: string;
};

export type MessageCitationRow = {
  chunk_id: string | null;
  citation_index: number;
  created_at: string;
  id: string;
  message_id: string;
  page_number: number | null;
  quote: string | null;
  similarity: number | null;
  slide_number: number | null;
  source_id: string | null;
  user_id: string;
};

export type ProfileRow = {
  avatar_url: string | null;
  created_at: string;
  display_name: string | null;
  id: string;
  updated_at: string;
};

export type Database = {
  __InternalSupabase: { PostgrestVersion: '17.1' };
  public: {
    Tables: {
      notebooks: Table<
        NotebookRow,
        Partial<NotebookRow> & Pick<NotebookRow, 'title' | 'user_id'>,
        Partial<NotebookRow>
      >;
      sources: Table<
        SourceRow,
        Partial<SourceRow> & Pick<SourceRow, 'notebook_id' | 'title' | 'type' | 'user_id'>,
        Partial<SourceRow>,
        [NotebookFk<'sources'>]
      >;
      document_chunks: Table<
        DocumentChunkRow,
        Partial<DocumentChunkRow> &
          Pick<
            DocumentChunkRow,
            'chunk_index' | 'content' | 'notebook_id' | 'source_id' | 'user_id'
          >,
        Partial<DocumentChunkRow>,
        [
          NotebookFk<'document_chunks'>,
          Rel<
            'document_chunks_source_id_user_id_fkey',
            ['source_id', 'user_id'],
            'sources',
            ['id', 'user_id']
          >,
        ]
      >;
      conversations: Table<
        ConversationRow,
        Partial<ConversationRow> & Pick<ConversationRow, 'notebook_id' | 'user_id'>,
        Partial<Pick<ConversationRow, 'title' | 'updated_at'>>,
        [NotebookFk<'conversations'>]
      >;
      messages: Table<
        MessageRow,
        Partial<MessageRow> & Pick<MessageRow, 'content' | 'conversation_id' | 'role' | 'user_id'>,
        Partial<MessageRow>,
        [
          Rel<
            'messages_conversation_id_user_id_fkey',
            ['conversation_id', 'user_id'],
            'conversations',
            ['id', 'user_id']
          >,
        ]
      >;
      message_citations: Table<
        MessageCitationRow,
        Partial<MessageCitationRow> &
          Pick<MessageCitationRow, 'citation_index' | 'message_id' | 'user_id'>,
        Partial<MessageCitationRow>,
        [
          Rel<
            'message_citations_message_id_user_id_fkey',
            ['message_id', 'user_id'],
            'messages',
            ['id', 'user_id']
          >,
          Rel<
            'message_citations_source_id_user_id_fkey',
            ['source_id', 'user_id'],
            'sources',
            ['id', 'user_id']
          >,
          Rel<
            'message_citations_chunk_id_user_id_fkey',
            ['chunk_id', 'user_id'],
            'document_chunks',
            ['id', 'user_id']
          >,
        ]
      >;
      profiles: Table<
        ProfileRow,
        Partial<ProfileRow> & Pick<ProfileRow, 'id'>,
        Partial<Pick<ProfileRow, 'display_name' | 'avatar_url'>>
      >;
    };
    Views: { [_ in never]: never };
    Functions: {
      match_document_chunks: {
        Args: {
          query_embedding: string;
          p_notebook_id: string;
          p_source_ids?: string[];
          match_count?: number;
          min_similarity?: number;
        };
        Returns: {
          id: string;
          source_id: string;
          chunk_index: number;
          content: string;
          page_number: number | null;
          slide_number: number | null;
          metadata: Json;
          similarity: number;
        }[];
      };
    };
    Enums: { [_ in never]: never };
    CompositeTypes: { [_ in never]: never };
  };
};

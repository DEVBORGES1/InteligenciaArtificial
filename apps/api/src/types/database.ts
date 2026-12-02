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

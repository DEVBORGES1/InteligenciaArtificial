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
  cover_display_path: string | null;
  cover_path: string | null;
  cover_position_x: number;
  cover_position_y: number;
  cover_preset: string | null;
  cover_thumb_path: string | null;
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

export type StudyMaterialRow = {
  content: NonNullable<Json>;
  created_at: string;
  id: string;
  notebook_id: string;
  source_ids: string[];
  title: string;
  type: string;
  user_id: string;
};

export type FlashcardRow = {
  back: string;
  created_at: string;
  difficulty: string;
  front: string;
  id: string;
  last_reviewed_at: string | null;
  notebook_id: string;
  review_count: number;
  source_references: NonNullable<Json>;
  updated_at: string;
  user_id: string;
};

export type QuizRow = {
  created_at: string;
  difficulty: string;
  id: string;
  notebook_id: string;
  question_count: number;
  title: string;
  user_id: string;
};

export type QuizQuestionRow = {
  correct_option: number;
  created_at: string;
  difficulty: string | null;
  explanation: string | null;
  id: string;
  options: NonNullable<Json>;
  position: number;
  quiz_id: string;
  source_references: NonNullable<Json>;
  statement: string;
  topic: string | null;
  user_id: string;
};

export type QuizAttemptRow = {
  id: string;
  percentage: number | null;
  quiz_id: string;
  score: number | null;
  started_at: string;
  status: string;
  submitted_at: string | null;
  total_questions: number;
  user_id: string;
};

export type QuizAnswerRow = {
  answered_at: string;
  attempt_id: string;
  id: string;
  is_correct: boolean;
  question_id: string;
  selected_option: number | null;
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
      study_materials: Table<
        StudyMaterialRow,
        Partial<StudyMaterialRow> &
          Pick<StudyMaterialRow, 'content' | 'notebook_id' | 'title' | 'type' | 'user_id'>,
        Partial<StudyMaterialRow>,
        [NotebookFk<'study_materials'>]
      >;
      flashcards: Table<
        FlashcardRow,
        Partial<FlashcardRow> & Pick<FlashcardRow, 'back' | 'front' | 'notebook_id' | 'user_id'>,
        Partial<FlashcardRow>,
        [NotebookFk<'flashcards'>]
      >;
      quizzes: Table<
        QuizRow,
        Partial<QuizRow> & Pick<QuizRow, 'notebook_id' | 'question_count' | 'title' | 'user_id'>,
        Partial<QuizRow>,
        [NotebookFk<'quizzes'>]
      >;
      quiz_questions: Table<
        QuizQuestionRow,
        Partial<QuizQuestionRow> &
          Pick<
            QuizQuestionRow,
            'correct_option' | 'options' | 'position' | 'quiz_id' | 'statement' | 'user_id'
          >,
        Partial<QuizQuestionRow>,
        [
          Rel<
            'quiz_questions_quiz_id_user_id_fkey',
            ['quiz_id', 'user_id'],
            'quizzes',
            ['id', 'user_id']
          >,
        ]
      >;
      quiz_attempts: Table<
        QuizAttemptRow,
        Partial<QuizAttemptRow> & Pick<QuizAttemptRow, 'quiz_id' | 'total_questions' | 'user_id'>,
        Partial<QuizAttemptRow>,
        [
          Rel<
            'quiz_attempts_quiz_id_user_id_fkey',
            ['quiz_id', 'user_id'],
            'quizzes',
            ['id', 'user_id']
          >,
        ]
      >;
      quiz_answers: Table<
        QuizAnswerRow,
        Partial<QuizAnswerRow> &
          Pick<QuizAnswerRow, 'attempt_id' | 'is_correct' | 'question_id' | 'user_id'>,
        Partial<QuizAnswerRow>,
        [
          Rel<
            'quiz_answers_attempt_id_user_id_fkey',
            ['attempt_id', 'user_id'],
            'quiz_attempts',
            ['id', 'user_id']
          >,
          Rel<
            'quiz_answers_question_id_user_id_fkey',
            ['question_id', 'user_id'],
            'quiz_questions',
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

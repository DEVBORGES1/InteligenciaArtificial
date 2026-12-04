# Modelo de dados — DOCSENSE AI

> **Status:** implementado nas migrations de `supabase/migrations/` (Sprint 2). A coluna `references` foi renomeada para `source_references` (palavra reservada no Postgres). `quiz_attempts` e `quiz_answers` são somente leitura para o usuário; a correção é gravada pela API com `service_role`.

## Convenções

- Chaves primárias `uuid` (`gen_random_uuid()`).
- `created_at` / `updated_at` `timestamptz` (trigger para `updated_at`).
- Toda tabela privada possui `user_id uuid not null references auth.users(id) on delete cascade` — mesmo as filhas — para que as políticas RLS sejam simples (`user_id = auth.uid()`) e os filtros de busca vetorial sejam diretos.
- Exclusões em cascata a partir de `notebooks`.
- Enums como `text` + `check` (mais fáceis de evoluir que tipos `enum`).

## Diagrama

```mermaid
erDiagram
  profiles ||--o{ notebooks : possui
  notebooks ||--o{ sources : contem
  sources ||--o{ document_chunks : fragmentada_em
  notebooks ||--o{ conversations : possui
  conversations ||--o{ messages : contem
  messages ||--o{ message_citations : cita
  document_chunks ||--o{ message_citations : referenciado_por
  notebooks ||--o{ study_materials : gera
  notebooks ||--o{ flashcards : gera
  notebooks ||--o{ quizzes : gera
  quizzes ||--o{ quiz_questions : contem
  quizzes ||--o{ quiz_attempts : recebe
  quiz_attempts ||--o{ quiz_answers : contem
  quiz_questions ||--o{ quiz_answers : respondida_em

  profiles {
    uuid id PK "= auth.users.id"
    text display_name
    text avatar_url
    timestamptz created_at
    timestamptz updated_at
  }
  notebooks {
    uuid id PK
    uuid user_id FK
    text title
    text description
    text cover_preset "capa predefinida ou null"
    text cover_path "original no Storage ou null"
    text cover_thumb_path
    text cover_display_path
    real cover_position_x "0-100"
    real cover_position_y "0-100"
    timestamptz last_activity_at
    timestamptz created_at
    timestamptz updated_at
  }
  sources {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    text title
    text type "pdf|docx|pptx|txt|md|url"
    text status "pending|processing|ready|failed"
    text storage_path "null para URL"
    text original_url "somente URL"
    text mime_type
    bigint size_bytes
    int page_count "páginas ou slides"
    jsonb metadata
    text error_message "sanitizada"
    timestamptz processed_at
    timestamptz created_at
    timestamptz updated_at
  }
  document_chunks {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    uuid source_id FK
    int chunk_index
    text content
    int token_count
    int page_number "PDF"
    int slide_number "PPTX"
    jsonb metadata "url, título, seção"
    vector embedding "dimensão = GEMINI_EMBEDDING_DIMENSIONS"
    timestamptz created_at
  }
  conversations {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    text title
    text mode "chat|teacher"
    timestamptz created_at
    timestamptz updated_at
  }
  messages {
    uuid id PK
    uuid user_id FK
    uuid conversation_id FK
    text role "user|assistant"
    text content
    uuid_array selected_source_ids
    jsonb metadata "modelo, tokens, latência"
    timestamptz created_at
  }
  message_citations {
    uuid id PK
    uuid user_id FK
    uuid message_id FK
    uuid chunk_id FK
    uuid source_id FK
    int citation_index
    text quote
    int page_number
    int slide_number
    real similarity
  }
  study_materials {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    text type "summary|topic_summary|study_guide|key_concepts|glossary|review"
    text title
    jsonb content "validado com Zod"
    uuid_array source_ids
    timestamptz created_at
  }
  flashcards {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    text front
    text back
    text difficulty "easy|medium|hard"
    jsonb source_references
    int review_count
    timestamptz last_reviewed_at
    timestamptz created_at
    timestamptz updated_at
  }
  quizzes {
    uuid id PK
    uuid user_id FK
    uuid notebook_id FK
    text title
    text difficulty "easy|medium|hard|mixed"
    int question_count
    timestamptz created_at
  }
  quiz_questions {
    uuid id PK
    uuid user_id FK
    uuid quiz_id FK
    int position
    text statement
    jsonb options "4 alternativas"
    int correct_option "nunca exposto antes do envio"
    text explanation
    text topic
    text difficulty
    jsonb source_references
  }
  quiz_attempts {
    uuid id PK
    uuid user_id FK
    uuid quiz_id FK
    text status "in_progress|submitted"
    int score
    int total_questions
    real percentage
    timestamptz started_at
    timestamptz submitted_at
  }
  quiz_answers {
    uuid id PK
    uuid user_id FK
    uuid attempt_id FK
    uuid question_id FK
    int selected_option
    boolean is_correct "calculado no backend"
    timestamptz answered_at
  }
```

## Índices previstos

| Tabela            | Índice                                                                                |
| ----------------- | ------------------------------------------------------------------------------------- |
| notebooks         | `(user_id, updated_at desc)`                                                          |
| sources           | `(notebook_id)`, `(user_id, status)`                                                  |
| document_chunks   | `(notebook_id)`, `(source_id, chunk_index)` único, HNSW `embedding vector_cosine_ops` |
| conversations     | `(notebook_id, updated_at desc)`                                                      |
| messages          | `(conversation_id, created_at)`                                                       |
| message_citations | `(message_id)`                                                                        |
| study_materials   | `(notebook_id, created_at desc)`                                                      |
| flashcards        | `(notebook_id)`                                                                       |
| quiz_questions    | `(quiz_id, position)` único                                                           |
| quiz_attempts     | `(user_id, submitted_at desc)`, `(quiz_id)`                                           |
| quiz_answers      | `(attempt_id, question_id)` único                                                     |

## Segurança

- RLS habilitado em **todas** as tabelas acima, com políticas `select/insert/update/delete` restritas a `user_id = auth.uid()`.
- `quiz_questions.correct_option` e `explanation`: o frontend nunca lê `quiz_questions` diretamente; a API serve as questões sem gabarito até a tentativa ser enviada.
- Storage: bucket privado `sources`, caminhos `{user_id}/{notebook_id}/{source_id}/{arquivo}`, políticas restringindo ao prefixo do próprio usuário.
- Capas: bucket **público** `notebook-covers` (5 MB, só JPEG, PNG e WEBP), caminhos `{user_id}/{notebook_id}/{upload_id}/{original.ext|thumb.webp|display.webp}`. Leitura pública por URL (o `upload_id` é aleatório e não é listável por terceiros); envio, listagem e exclusão só no prefixo do próprio usuário. O banco guarda apenas os caminhos, nunca a imagem. Restrições em `notebooks`: capa predefinida **ou** imagem (nunca as duas), versões reduzidas só com original, e todo caminho dentro de `{user_id}/{id}/`.

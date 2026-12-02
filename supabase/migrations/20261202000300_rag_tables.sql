-- DOCSENSE AI — fragmentos vetorizados, citações e busca semântica.
-- A dimensão do vetor DEVE ser igual a GEMINI_EMBEDDING_DIMENSIONS (768).

create table public.document_chunks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  source_id uuid not null,
  chunk_index integer not null check (chunk_index >= 0),
  content text not null,
  token_count integer check (token_count >= 0),
  page_number integer check (page_number >= 1),
  slide_number integer check (slide_number >= 1),
  metadata jsonb not null default '{}'::jsonb,
  embedding extensions.vector(768),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (source_id, chunk_index),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade,
  foreign key (source_id, user_id)
    references public.sources (id, user_id) on delete cascade
);

create index document_chunks_notebook_idx on public.document_chunks (notebook_id);
create index document_chunks_user_idx on public.document_chunks (user_id);
create index document_chunks_embedding_hnsw_idx
  on public.document_chunks
  using hnsw (embedding extensions.vector_cosine_ops);

-- Citações sobrevivem à exclusão da fonte: chunk_id/source_id viram null e o
-- trecho citado (quote) permanece no histórico da conversa.
create table public.message_citations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  message_id uuid not null,
  chunk_id uuid,
  source_id uuid,
  citation_index integer not null check (citation_index >= 1),
  quote text,
  page_number integer check (page_number >= 1),
  slide_number integer check (slide_number >= 1),
  similarity real,
  created_at timestamptz not null default now(),
  foreign key (message_id, user_id)
    references public.messages (id, user_id) on delete cascade,
  foreign key (chunk_id, user_id)
    references public.document_chunks (id, user_id) on delete set null (chunk_id),
  foreign key (source_id, user_id)
    references public.sources (id, user_id) on delete set null (source_id)
);

create index message_citations_message_idx on public.message_citations (message_id);
create index message_citations_user_idx on public.message_citations (user_id);
create index message_citations_chunk_idx on public.message_citations (chunk_id);
create index message_citations_source_idx on public.message_citations (source_id);

-- Busca semântica por caderno (e opcionalmente por fontes selecionadas).
-- SECURITY INVOKER: chamada com o token do usuário, o RLS limita aos dados dele.
-- iterative_scan evita que o filtro por caderno descarte resultados do HNSW.
create or replace function public.match_document_chunks(
  query_embedding extensions.vector(768),
  p_notebook_id uuid,
  p_source_ids uuid[] default null,
  match_count integer default 8,
  min_similarity double precision default 0
)
returns table (
  id uuid,
  source_id uuid,
  chunk_index integer,
  content text,
  page_number integer,
  slide_number integer,
  metadata jsonb,
  similarity double precision
)
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- Disponível a partir do pgvector 0.8; em versões antigas segue sem ele.
  begin
    perform set_config('hnsw.iterative_scan', 'relaxed_order', true);
  exception when others then
    null;
  end;

  return query
  select m.*
  from (
    select
      c.id,
      c.source_id,
      c.chunk_index,
      c.content,
      c.page_number,
      c.slide_number,
      c.metadata,
      1 - (c.embedding operator(extensions.<=>) query_embedding) as similarity
    from public.document_chunks c
    where c.notebook_id = p_notebook_id
      and c.embedding is not null
      and (p_source_ids is null or c.source_id = any (p_source_ids))
    order by c.embedding operator(extensions.<=>) query_embedding
    limit least(greatest(match_count, 1), 50)
  ) m
  where m.similarity >= min_similarity
  order by m.similarity desc;
end;
$$;

revoke execute on function public.match_document_chunks(
  extensions.vector, uuid, uuid[], integer, double precision
) from public, anon;
grant execute on function public.match_document_chunks(
  extensions.vector, uuid, uuid[], integer, double precision
) to authenticated, service_role;

-- DOCSENSE AI — busca semântica com filtro explícito por usuário.
--
-- O RLS já restringe document_chunks ao dono; o filtro explícito por
-- auth.uid() é defesa em profundidade e ajuda o planejador. Chamada com
-- service_role (sem auth.uid()) não retorna nada.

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
    where c.user_id = (select auth.uid())
      and c.notebook_id = p_notebook_id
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

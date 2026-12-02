-- DOCSENSE AI — Row Level Security e privilégios.
--
-- Regra geral: o papel authenticated só enxerga/altera linhas com
-- user_id = auth.uid(). O papel anon não acessa nenhuma tabela.
-- Exceções:
--   * profiles: id = auth.uid(); criado por trigger, sem insert/delete direto.
--   * quiz_questions: sem acesso de leitura às colunas correct_option e explanation.
--   * quiz_attempts / quiz_answers: somente leitura; a correção (escrita) é
--     feita pela API com service_role, sempre filtrando por user_id.

do $$
declare
  t text;
  all_tables text[] := array[
    'profiles', 'notebooks', 'sources', 'document_chunks', 'conversations',
    'messages', 'message_citations', 'study_materials', 'flashcards',
    'quizzes', 'quiz_questions', 'quiz_attempts', 'quiz_answers'
  ];
  owner_crud_tables text[] := array[
    'notebooks', 'sources', 'document_chunks', 'conversations', 'messages',
    'message_citations', 'study_materials', 'flashcards', 'quizzes', 'quiz_questions'
  ];
begin
  foreach t in array all_tables loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on table public.%I from anon', t);
    execute format('grant all on table public.%I to service_role', t);
  end loop;

  foreach t in array owner_crud_tables loop
    execute format(
      'grant select, insert, update, delete on table public.%I to authenticated', t);
    execute format(
      'create policy "%1$s_select_own" on public.%1$I for select to authenticated
         using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s_insert_own" on public.%1$I for insert to authenticated
         with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s_update_own" on public.%1$I for update to authenticated
         using (user_id = (select auth.uid()))
         with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s_delete_own" on public.%1$I for delete to authenticated
         using (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- profiles --------------------------------------------------------------------
revoke all on table public.profiles from authenticated;
grant select, update (display_name, avatar_url) on table public.profiles to authenticated;

create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = (select auth.uid()));

create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- quiz_questions: esconde o gabarito ---------------------------------------------
revoke select on table public.quiz_questions from authenticated;
grant select (
  id, user_id, quiz_id, position, statement, options, topic, difficulty,
  source_references, created_at
) on table public.quiz_questions to authenticated;

-- quiz_attempts / quiz_answers: somente leitura para o usuário ------------------
revoke all on table public.quiz_attempts from authenticated;
revoke all on table public.quiz_answers from authenticated;
grant select on table public.quiz_attempts to authenticated;
grant select on table public.quiz_answers to authenticated;

create policy "quiz_attempts_select_own" on public.quiz_attempts
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "quiz_answers_select_own" on public.quiz_answers
  for select to authenticated
  using (user_id = (select auth.uid()));

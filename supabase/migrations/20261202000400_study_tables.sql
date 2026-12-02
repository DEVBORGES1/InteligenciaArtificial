-- DOCSENSE AI — materiais de estudo, flashcards e quizzes.

create table public.study_materials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  type text not null check (
    type in ('summary', 'topic_summary', 'study_guide', 'key_concepts', 'glossary', 'review')
  ),
  title text not null check (char_length(title) between 1 and 300),
  content jsonb not null,
  source_ids uuid[] not null default '{}',
  created_at timestamptz not null default now(),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade
);

create index study_materials_notebook_created_idx
  on public.study_materials (notebook_id, created_at desc);
create index study_materials_user_idx on public.study_materials (user_id);

create table public.flashcards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  front text not null check (char_length(front) between 1 and 2000),
  back text not null check (char_length(back) between 1 and 4000),
  difficulty text not null default 'medium' check (difficulty in ('easy', 'medium', 'hard')),
  source_references jsonb not null default '[]'::jsonb,
  review_count integer not null default 0 check (review_count >= 0),
  last_reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade
);

create index flashcards_notebook_idx on public.flashcards (notebook_id);
create index flashcards_user_idx on public.flashcards (user_id);

create trigger flashcards_set_updated_at
before update on public.flashcards
for each row execute function public.set_updated_at();

create table public.quizzes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  title text not null check (char_length(title) between 1 and 300),
  difficulty text not null default 'mixed'
    check (difficulty in ('easy', 'medium', 'hard', 'mixed')),
  question_count integer not null check (question_count between 1 and 100),
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade
);

create index quizzes_notebook_idx on public.quizzes (notebook_id);
create index quizzes_user_idx on public.quizzes (user_id);

-- correct_option e explanation nunca são legíveis pelo papel authenticated
-- (ver migration de RLS): a API os lê com service_role ao corrigir a tentativa.
create table public.quiz_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quiz_id uuid not null,
  position integer not null check (position >= 1),
  statement text not null,
  options jsonb not null
    check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) = 4),
  correct_option integer not null check (correct_option between 0 and 3),
  explanation text,
  topic text,
  difficulty text check (difficulty in ('easy', 'medium', 'hard')),
  source_references jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  unique (quiz_id, position),
  foreign key (quiz_id, user_id)
    references public.quizzes (id, user_id) on delete cascade
);

create index quiz_questions_user_idx on public.quiz_questions (user_id);

create table public.quiz_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  quiz_id uuid not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'submitted')),
  score integer check (score >= 0),
  total_questions integer not null check (total_questions >= 1),
  percentage real check (percentage between 0 and 100),
  started_at timestamptz not null default now(),
  submitted_at timestamptz,
  unique (id, user_id),
  foreign key (quiz_id, user_id)
    references public.quizzes (id, user_id) on delete cascade,
  constraint quiz_attempts_submitted_consistency check (
    (status = 'in_progress' and submitted_at is null)
    or (status = 'submitted' and submitted_at is not null and score is not null)
  )
);

create index quiz_attempts_user_submitted_idx
  on public.quiz_attempts (user_id, submitted_at desc);
create index quiz_attempts_quiz_idx on public.quiz_attempts (quiz_id);

create table public.quiz_answers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  attempt_id uuid not null,
  question_id uuid not null,
  selected_option integer check (selected_option between 0 and 3),
  is_correct boolean not null,
  answered_at timestamptz not null default now(),
  unique (attempt_id, question_id),
  foreign key (attempt_id, user_id)
    references public.quiz_attempts (id, user_id) on delete cascade,
  foreign key (question_id, user_id)
    references public.quiz_questions (id, user_id) on delete cascade
);

create index quiz_answers_user_idx on public.quiz_answers (user_id);
create index quiz_answers_question_idx on public.quiz_answers (question_id);

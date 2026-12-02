-- DOCSENSE AI — perfis, cadernos, fontes, conversas e mensagens.
--
-- Convenção: toda tabela filha carrega user_id e referencia o pai por
-- (id, user_id). Assim o banco impede que um registro seja ligado a um pai de
-- outro usuário, mesmo que o RLS só compare user_id = auth.uid() na linha nova.

-- -----------------------------------------------------------------------------
-- profiles (1:1 com auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 120),
  avatar_url text check (char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando um usuário se cadastra.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name',
      split_part(new.email, '@', 1)
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- notebooks
-- -----------------------------------------------------------------------------
create table public.notebooks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  description text check (char_length(description) <= 2000),
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id)
);

create index notebooks_user_updated_idx on public.notebooks (user_id, updated_at desc);

create trigger notebooks_set_updated_at
before update on public.notebooks
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- sources
-- -----------------------------------------------------------------------------
create table public.sources (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  title text not null check (char_length(title) between 1 and 300),
  type text not null check (type in ('pdf', 'docx', 'pptx', 'txt', 'md', 'url')),
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'ready', 'failed')),
  storage_path text,
  original_url text check (char_length(original_url) <= 2048),
  mime_type text,
  size_bytes bigint check (size_bytes >= 0),
  page_count integer check (page_count >= 0),
  metadata jsonb not null default '{}'::jsonb,
  error_message text check (char_length(error_message) <= 1000),
  processed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade,
  constraint sources_url_requires_original_url
    check (type <> 'url' or original_url is not null)
);

create index sources_notebook_idx on public.sources (notebook_id);
create index sources_user_status_idx on public.sources (user_id, status);

create trigger sources_set_updated_at
before update on public.sources
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- conversations
-- -----------------------------------------------------------------------------
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  notebook_id uuid not null,
  title text check (char_length(title) <= 200),
  mode text not null default 'chat' check (mode in ('chat', 'teacher')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (notebook_id, user_id)
    references public.notebooks (id, user_id) on delete cascade
);

create index conversations_notebook_updated_idx
  on public.conversations (notebook_id, updated_at desc);
create index conversations_user_idx on public.conversations (user_id);

create trigger conversations_set_updated_at
before update on public.conversations
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- messages
-- -----------------------------------------------------------------------------
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  conversation_id uuid not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  selected_source_ids uuid[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique (id, user_id),
  foreign key (conversation_id, user_id)
    references public.conversations (id, user_id) on delete cascade
);

create index messages_conversation_created_idx
  on public.messages (conversation_id, created_at);
create index messages_user_idx on public.messages (user_id);

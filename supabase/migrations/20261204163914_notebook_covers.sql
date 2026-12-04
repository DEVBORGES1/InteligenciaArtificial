-- DOCSENSE AI — capas personalizadas de cadernos.
--
-- Uma capa é uma imagem enviada pelo usuário (arquivo do dispositivo ou
-- importada de uma URL) ou uma capa predefinida do DOCSENSE.
--
-- Imagens enviadas ficam no bucket `notebook-covers`, nunca no banco:
--   {user_id}/{notebook_id}/{upload_id}/original.{jpg|png|webp}  arquivo original, intacto
--   {user_id}/{notebook_id}/{upload_id}/thumb.webp               versão reduzida (cards)
--   {user_id}/{notebook_id}/{upload_id}/display.webp             versão para o banner
-- As versões reduzidas são opcionais: sem elas, a interface usa o original.
--
-- O enquadramento (object-position) é guardado em porcentagem, 0–100 em cada eixo;
-- a imagem original nunca é recortada.

alter table public.notebooks
  add column cover_preset text
    check (cover_preset ~ '^[a-z0-9-]{1,40}$'),
  add column cover_path text check (char_length(cover_path) <= 512),
  add column cover_thumb_path text check (char_length(cover_thumb_path) <= 512),
  add column cover_display_path text check (char_length(cover_display_path) <= 512),
  add column cover_position_x real not null default 50
    check (cover_position_x between 0 and 100),
  add column cover_position_y real not null default 50
    check (cover_position_y between 0 and 100),
  -- Uma capa é OU predefinida OU imagem enviada.
  add constraint notebooks_cover_single_kind
    check (cover_preset is null or cover_path is null),
  -- Versões reduzidas só existem junto com o original.
  add constraint notebooks_cover_variants_need_original
    check (cover_path is not null or (cover_thumb_path is null and cover_display_path is null)),
  -- Os arquivos da capa precisam estar na pasta do dono do caderno.
  add constraint notebooks_cover_paths_in_owner_folder
    check (
      (cover_path is null or cover_path like user_id::text || '/' || id::text || '/%')
      and (cover_thumb_path is null or cover_thumb_path like user_id::text || '/' || id::text || '/%')
      and (cover_display_path is null or cover_display_path like user_id::text || '/' || id::text || '/%')
    );

-- -----------------------------------------------------------------------------
-- Bucket público de capas.
--
-- Público para que as imagens sejam servidas pela CDN com cache longo e
-- carregadas por <img> sem token. Os caminhos contêm identificadores aleatórios
-- (não são adivinháveis nem listáveis por terceiros), e a escrita continua
-- restrita à pasta do próprio usuário. Documentos de estudo continuam no bucket
-- privado `sources`.
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'notebook-covers',
  'notebook-covers',
  true,
  5242880, -- 5 MB (COVER_MAX_UPLOAD_MB)
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

-- Leitura autenticada (download pela API para validar o conteúdo e listagem da
-- pasta para limpeza): só a pasta do próprio usuário. A leitura pública pela URL
-- pública não passa por estas políticas.
create policy "covers_bucket_select_own" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'notebook-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "covers_bucket_insert_own" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'notebook-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "covers_bucket_delete_own" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'notebook-covers'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

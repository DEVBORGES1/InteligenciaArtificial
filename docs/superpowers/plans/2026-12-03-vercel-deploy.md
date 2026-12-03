# Deploy na Vercel — Plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar web e API do DOCSENSE AI na Vercel com uploads de até 20 MB e processamento de fontes funcionando em serverless.

**Architecture:** Dois projetos Vercel (`docsense-api` em `apps/api`, `docsense-web` em `apps/web`). O navegador envia arquivos direto ao Storage do Supabase; a API valida e processa em segundo plano com `waitUntil`. Localmente (`npm run dev`) tudo continua igual.

**Tech Stack:** Express 5, `@vercel/functions`, supabase-js, React 19/Vite, Vitest/Supertest.

**Spec:** `docs/superpowers/specs/2026-12-03-vercel-deploy-design.md`

## Global Constraints

- Limite de upload: `MAX_UPLOAD_SIZE_MB` (20 MB); caminho no Storage: `{user_id}/{notebook_id}/{source_id}/file.{ext}` (`sourceStoragePath`).
- Função da API: `maxDuration: 300`, região `pdx1`.
- Prazo de interrupção de fonte: 6 min (`360_000` ms).
- Erros no envelope `{ error: { code, message } }`, mensagens em português.
- Nenhum segredo em `VITE_*`; nenhum caminho de Storage aceito do cliente.
- Commits em Conventional Commits, em inglês, sem coautoria de IA; `npm run check` passando antes de cada commit.

## Review Focus

1. `complete` chamado para um `sourceId` cujo objeto não existe (upload interrompido) → 400 claro, nenhuma linha em `sources`.
2. Arquivo com extensão `.pdf` mas conteúdo de outro tipo enviado direto ao Storage → 400 e o objeto é apagado.
3. `complete` chamado duas vezes para o mesmo `sourceId` → a segunda não cria fonte duplicada (erro do banco por PK vira 409, não 500).
4. Nome de arquivo com caminho/caracteres estranhos (`../x.pdf`, acentos) → o caminho no Storage continua o calculado pelo servidor; o título preserva o nome original.
5. `waitUntil` chamado fora da Vercel (local/testes) → nada muda e nenhum erro.

---

### Task 1: Entrypoint da Vercel e configuração da função

**Files:**

- Rename: `apps/api/src/app.ts` → `apps/api/src/create-app.ts` (atualizar imports em `src/` e `tests/`)
- Rename: `apps/api/src/server.ts` → `apps/api/src/dev-server.ts`
- Create: `apps/api/src/index.ts`
- Create: `apps/api/vercel.json`
- Modify: `apps/api/package.json` (`main`, `dev`, `start`)
- Test: `apps/api/tests/app.test.ts`

**Interfaces:**

- Produces: `src/index.ts` com `export default createApp()` — único arquivo com nome reconhecido pela Vercel (`src/app.ts` e `src/server.ts` deixam de existir, evitando ambiguidade na detecção).

- [ ] **Step 1:** Em `tests/app.test.ts`, adicionar `it('exports the app as the default export of src/index.ts')`: `const { default: app } = await import('../src/index.js')`; `await request(app).get('/api/v1/health')` → `status 200`.
- [ ] **Step 2:** `npm test -w @docsense/api -- app.test` → FAIL (módulo inexistente).
- [ ] **Step 3:** Renomear os arquivos (`git mv`), criar `src/index.ts`, atualizar imports; `package.json`: `"main": "dist/dev-server.js"`, `"dev": "tsx watch src/dev-server.ts"`, `"start": "node dist/dev-server.js"`.
- [ ] **Step 4:** Criar `apps/api/vercel.json`: `{ "$schema": "https://openapi.vercel.sh/vercel.json", "regions": ["pdx1"], "functions": { "src/index.ts": { "maxDuration": 300 } } }`.
- [ ] **Step 5:** `npm run check` → tudo passa.
- [ ] **Step 6:** Commit `chore: add vercel entrypoint and function config to the api`.

### Task 2: Processamento em segundo plano na Vercel

**Files:**

- Modify: `apps/api/package.json` (dependência `@vercel/functions`)
- Create: `apps/api/src/utils/background.ts`
- Modify: `apps/api/src/services/sources/processing-queue.ts`
- Modify: `apps/api/src/services/sources/sources.service.ts` (`INTERRUPTED_AFTER_MS`)
- Test: `apps/api/tests/processing-queue.test.ts`, `apps/api/tests/sources.test.ts`

**Interfaces:**

- Produces: `keepAlive(promise: Promise<unknown>): void` em `utils/background.ts` — chama `waitUntil(promise)` só quando `process.env.VERCEL` está definido; caso contrário, não faz nada.
- `ProcessingQueue` chama `keepAlive` com a promessa de cada job iniciado em `drain()`.

- [ ] **Step 1:** Testes:
  - `processing-queue.test.ts` › `it('keeps the function alive while a job runs')`: com `vi.mock('../src/utils/background.js', () => ({ keepAlive: vi.fn() }))`, enfileirar um job → `keepAlive` chamado 1 vez com uma `Promise`.
  - Novo `tests/background.test.ts` › `it('calls waitUntil only on Vercel')`: com `vi.mock('@vercel/functions', () => ({ waitUntil: vi.fn() }))`, sem `VERCEL` → `waitUntil` não chamado; com `vi.stubEnv('VERCEL', '1')` → chamado com a promessa.
  - `sources.test.ts` › `it('does not mark a source processed elsewhere as interrupted before 6 minutes')`: fonte `processing` com `updatedAt` de 5 min atrás, `isTracked` falso → `GET /sources/:id` não chama `repo.update`; com 7 min → chama com `status: 'failed'`.
- [ ] **Step 2:** `npm test -w @docsense/api` → os três falham.
- [ ] **Step 3:** `npm i @vercel/functions -w @docsense/api`; implementar `keepAlive`; chamar em `drain()`; `INTERRUPTED_AFTER_MS = 6 * 60_000` e ajustar o comentário (prazo maior que a duração máxima da função).
- [ ] **Step 4:** `npm run check` → passa.
- [ ] **Step 5:** Commit `feat: keep source processing alive on vercel functions`.

### Task 3: Rotas de envio direto ao Storage

**Files:**

- Modify: `apps/api/src/services/sources/sources.service.ts`
- Modify: `apps/api/src/services/sources/storage.ts`
- Modify: `apps/api/src/utils/file-type.ts`
- Modify: `apps/api/src/controllers/sources.controller.ts`
- Modify: `apps/api/src/validators/` (arquivo de validação de fontes existente)
- Modify: `apps/api/src/routes/notebooks.routes.ts`
- Modify: `docs/API.md`
- Test: `apps/api/tests/sources.test.ts`, `apps/api/tests/file-type.test.ts`

**Interfaces:**

- Produces (HTTP):
  - `POST /api/v1/notebooks/:id/sources/uploads` body `{ fileName: string (1–255), size: int > 0 }` → `201 { data: { sourceId: string, path: string } }`. Erros: 404 caderno, 415 extensão, 413 tamanho.
  - `POST /api/v1/notebooks/:id/sources/uploads/:sourceId/complete` body `{ fileName: string (1–255) }` → `201 { data: SourceDto }`. Erros: 404 caderno, 415 extensão, 400 objeto ausente/vazio/assinatura (objeto apagado na assinatura), 409 fonte já existe.
  - Ambas com `sourceCreationLimiter`; `:sourceId` validado como UUID.
- Produces (código):
  - `extensionKind(filename: string): { kind: SourceKind; extension: string }` em `file-type.ts` (lança o mesmo 415 de `detectFileType`; `detectFileType` passa a usá-la).
  - `sourceStorage.downloadIfExists(db, path): Promise<Buffer | null>` (`null` quando o objeto não existe).
  - `sourcesService.createUpload(ctx, notebookId, { fileName, size })` e `sourcesService.completeUpload(ctx, notebookId, sourceId, { fileName })`; `addFile` e `completeUpload` compartilham um helper interno que cria a linha em `sources`, toca o caderno e enfileira.
  - O MIME declarado em `completeUpload` é `''` (genérico): a assinatura do conteúdo decide.

- [ ] **Step 1:** Testes em `sources.test.ts` (mock de storage ganha `downloadIfExists`):
  - `createUpload` válido → 201, `path === \`user-1/${NB}/${data.sourceId}/file.pdf\``, `sourceId` é UUID.
  - `fileName: 'x.exe'` → 415; `size: 21 * 1024 * 1024` → 413; caderno inexistente → 404.
  - `fileName: '../../outro/aula.pdf'` → `path` ainda começa com `user-1/${NB}/`.
  - `complete` com PDF válido (`%PDF-1.7` no buffer) → 201, `repo.create` com `storage_path` calculado, `title: 'aula.pdf'`, `queue.enqueue` chamado.
  - `complete` com `downloadIfExists` → `null` → 400 e `repo.create` não chamado.
  - `complete` com `.pdf` contendo `'texto'` → 400 e `removeQuietly` chamado com o caminho calculado.
  - `complete` com `repo.create` rejeitando com o erro de conflito que `toDbAppError` mapeia para 409 → 409.
  - `complete` com `sourceId: 'abc'` → 400.
- [ ] **Step 2:** Rodar → falham.
- [ ] **Step 3:** Implementar conforme as interfaces. Conferir em `toDbAppError` se violação de PK (`23505`) já vira 409; se não, mapear.
- [ ] **Step 4:** Documentar as duas rotas em `docs/API.md` (e que a rota multipart aceita ~4 MB na Vercel).
- [ ] **Step 5:** `npm run check` → passa.
- [ ] **Step 6:** Commit `feat: add direct-to-storage upload routes to the api`.

### Task 4: Envio pelo navegador

**Files:**

- Modify: `apps/web/src/lib/supabase.ts`
- Modify: `apps/web/src/services/sources.ts`
- Modify: `apps/web/src/test/setup.ts`, `apps/web/src/test/fake-api.ts`
- Test: `apps/web/src/sources.test.tsx`

**Interfaces:**

- Consumes: as rotas da Task 3.
- Produces: `uploadSourceFile(path: string, file: File): Promise<void>` em `lib/supabase.ts` — `supabase.storage.from('sources').upload(path, file, { contentType: file.type || undefined, upsert: false })`; sem cliente ou com erro, lança `Error('Não foi possível enviar o arquivo.')`.
- `sourcesApi.upload(notebookId, file)` mantém a assinatura: `POST .../uploads` → `uploadSourceFile` → `POST .../complete`. Os chamadores (`use-sources.ts`, `add-material-dialog.tsx`) não mudam.

- [ ] **Step 1:** `setup.ts`: o mock de `@/lib/supabase` ganha `uploadSourceFile: vi.fn(async () => undefined)`. `fake-api.ts`: tratar `POST /notebooks/:id/sources/uploads` (guarda `{ fileName, size }` por `sourceId`) e `.../uploads/:sourceId/complete` (cria a fonte como o handler multipart faz hoje).
- [ ] **Step 2:** Teste `it('sends the file straight to storage before registering it')` em `sources.test.tsx`: após `user.upload(...)` de `aula.pdf`, `uploadSourceFile` chamado com `` `user-1/nb-1/${id}/file.pdf` `` (o caminho devolvido pelo fake) e o arquivo; a fonte aparece na lista. Os testes de upload existentes continuam passando.
- [ ] **Step 3:** Teste `it('shows an error when the storage upload fails')`: `uploadSourceFile` rejeita → mensagem "Não foi possível enviar o arquivo." no estado do arquivo; `complete` não é chamado.
- [ ] **Step 4:** Rodar → falham; implementar; `npm run check` → passa.
- [ ] **Step 5:** Commit `feat: upload source files straight to supabase storage`.

### Task 5: Publicação e verificação de ponta a ponta

**Files:**

- Modify: `docs/DEVELOPMENT.md`, `docs/PROXIMOS-PASSOS.md`, `README.md`, `.env.example` (comentário de `VITE_API_URL` absoluto em produção)

- [ ] **Step 1:** Push de `feat/vercel-deploy`, PR para `main`; aguardar CI verde; merge do PR #5 e depois deste (autorizado pelo usuário).
- [ ] **Step 2:** Pela Vercel: conferir os projetos `docsense-api` (raiz `apps/api`) e `docsense-web` (raiz `apps/web`); variáveis não secretas: `CORS_ORIGINS=<url do web>` na API, `VITE_API_URL=<url da api>/api/v1` no web; segredos ficam com o usuário. Redeploy de produção.
- [ ] **Step 3:** Supabase → Authentication → URL Configuration: `Site URL` = URL do web; Redirect URLs com a URL do web e `http://localhost:5173/**` (via painel, pelo usuário, se o MCP não permitir).
- [ ] **Step 4:** Verificar: `GET <api>/api/v1/health` → 200 com integrações configuradas; logs de build sem erro (atenção a `pdfjs-dist`).
- [ ] **Step 5:** Ponta a ponta na URL pública (Chromium, 1440 px e 375 px): criar conta, enviar PDF de ~10 MB → "Pronta", busca, tutor, resumo, flashcards, simulado; sem rolagem horizontal e sem erros no console. Conferir logs da função.
- [ ] **Step 6:** Atualizar a documentação com as URLs, o fluxo de upload e os limites (rate limit por instância, órfãos no Storage); commit `docs: document vercel deploy`.

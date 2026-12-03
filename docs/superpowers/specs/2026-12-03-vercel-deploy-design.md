# Design — Deploy do DOCSENSE AI na Vercel (Sprint 10, parte 1)

## Intenção

O DOCSENSE AI será apresentado como trabalho em sala de aula. O objetivo é ter o app **no ar em uma URL pública**, para que a demonstração não dependa do notebook de quem apresenta e funcione sem sustos: enviar material, processar, conversar com o tutor, gerar materiais e simulados.

## Objetivos

- Frontend (`apps/web`) e API (`apps/api`) publicados na Vercel, ligados ao Supabase JVProject e ao Gemini.
- Envio de arquivos de **até 20 MB** continua funcionando (mesmo limite de hoje).
- Processamento de fontes (extração, chunks, embeddings) funciona no modelo serverless.
- `npm run dev` local continua funcionando igual.

## Não objetivos

- Fila durável (Redis, QStash, Supabase Queues): o processamento segue em memória por instância.
- Streaming de respostas, domínio próprio, múltiplas regiões.
- Rate limit compartilhado entre instâncias.

## Anti-objetivos (falharia mesmo "funcionando")

- Upload falhar na apresentação por causa de tamanho.
- Fontes em processamento marcadas como "Falhou" por engano.
- Qualquer segredo (`GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`) em variável `VITE_*` ou no Git.
- Afrouxar as defesas existentes: RLS, conferência de assinatura do arquivo, SSRF, gabarito no backend.

## Restrições

- Funções da Vercel recusam corpo de requisição acima de **4,5 MB**; hoje o arquivo passa pela API (`multer`, até 20 MB).
- Plano Hobby: duração máxima de função **300 s** (Fluid compute). `waitUntil` compartilha esse limite.
- Cada requisição pode cair numa instância diferente; o estado em memória (fila, `isTracked`, rate limits) é por instância.
- O processamento usa o access token do usuário (expira em ~1 h), suficiente dentro de 300 s.
- O Storage já permite ao usuário autenticado gravar em `sources/{user_id}/...` (políticas da migration `20261202000600_storage`); o bucket limita 20 MB e os MIME aceitos.
- Supabase JVProject fica em `us-west-2`: a função deve rodar em `pdx1` (Oregon).
- Acesso à conta Vercel e os valores secretos dependem do usuário.

## Abordagens consideradas

| Abordagem                                                         | Prós                                                                                 | Contras                                                                                                     |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **A. Dois projetos Vercel + envio direto ao Storage (escolhida)** | Formato documentado pela Vercel para Express; deploys e logs separados; mantém 20 MB | Rota nova e mudança no envio do frontend                                                                    |
| B. Um projeto só (web + API em `/api`)                            | Sem CORS, `VITE_API_URL` relativo                                                    | Empacotar a API de outra pasta do monorepo é configuração fora do padrão; o limite de 4,5 MB continua igual |
| C. Igual à A, uploads até 4 MB                                    | Mais rápido de fazer                                                                 | PDFs e slides de aula costumam passar de 4 MB — risco direto na demonstração                                |

Escolha do usuário: **A**.

## Design

### 1. API como função da Vercel

- Projeto Vercel `docsense-api`, raiz `apps/api`, preset Express. A Vercel detecta o entrypoint e exige `export default app`. Hoje `src/app.ts` exporta `createApp()` e `src/server.ts` chama `listen`; o entrypoint detectado precisa exportar a instância por padrão sem chamar `listen` (ex.: `src/index.ts` com `export default createApp()`), e `server.ts` continua sendo o do `npm run dev`.
- `apps/api/vercel.json`: `maxDuration: 300` para o entrypoint e região `pdx1`.
- `dotenv` aponta para o `.env` da raiz; na Vercel o arquivo não existe e as variáveis vêm do projeto (o `dotenv` já ignora arquivo ausente).

### 2. Processamento em segundo plano

- A fila (`ProcessingQueue`) registra a promessa de cada job com `waitUntil` de `@vercel/functions` quando roda na Vercel (`process.env.VERCEL`), para que a instância não seja suspensa ao enviar a resposta. Localmente nada muda.
- O prazo para considerar uma fonte "interrompida" (`INTERRUPTED_AFTER_MS`, hoje 60 s) passa para **6 min** — maior que a duração máxima da função — para que uma instância não marque como "Falhou" uma fonte que outra ainda processa. Localmente, um reinício no meio do processamento passa a aparecer como "Falhou" depois de 6 min em vez de 1 min.
- O 409 de "já está sendo processada" no reprocessar continua valendo só dentro da mesma instância (aceito).

### 3. Envio direto ao Storage (uploads até 20 MB)

Fluxo novo, usado pelo frontend:

1. `POST /notebooks/:id/sources/uploads` com `{ fileName, size }` → a API confere o caderno, a extensão permitida e o tamanho (≤ `MAX_UPLOAD_SIZE_MB`), gera o `sourceId` e devolve `{ sourceId, path }` com `path = {user_id}/{notebook_id}/{source_id}/file.{ext}`. Erro de tipo/tamanho aparece **antes** de enviar 20 MB.
2. O navegador envia o arquivo para `sources/{path}` com o supabase-js da sessão do usuário (as políticas do Storage restringem à pasta dele; o bucket limita tamanho e MIME).
3. `POST /notebooks/:id/sources/uploads/:sourceId/complete` com `{ fileName }` → a API recalcula o caminho esperado (nunca aceita caminho vindo do cliente), baixa o objeto com o token do usuário, roda `detectFileType` (extensão + MIME + **assinatura do conteúdo**), cria a linha em `sources` e enfileira. Se o arquivo não existir → 400; se a assinatura não bater → apaga o objeto e responde 400.

- As duas rotas usam o `sourceCreationLimiter`.
- `addFile` é refatorado para compartilhar a validação e a criação da fonte entre o fluxo antigo (multipart) e o novo.
- A rota multipart atual continua existindo (testes e uso local), mas o frontend passa a usar só o fluxo novo. Na Vercel ela só aceita arquivos até ~4 MB — documentado.
- Arquivo enviado sem o passo 3 (aba fechada no meio) vira objeto órfão no Storage: aceito para o projeto, documentado.

### 4. Frontend

- Projeto Vercel `docsense-web`, raiz `apps/web`, preset Vite; `apps/web/vercel.json` já faz o rewrite de SPA.
- `VITE_API_URL=https://<docsense-api>.vercel.app/api/v1` (absoluto); a API recebe `CORS_ORIGINS` com a URL do web.
- `source-uploader`/`add-material-dialog` usam o fluxo da seção 3, mantendo os estados por arquivo que existem hoje.

### 5. Configuração

- **API (Vercel):** `SUPABASE_URL`, `SUPABASE_ANON_KEY` (ou reaproveitar a publishable), `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, `CORS_ORIGINS`, `NODE_ENV=production` e os modelos do Gemini, se diferentes do padrão. Segredos preenchidos pelo usuário no painel.
- **Web (Vercel):** `VITE_API_URL`, `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- **Supabase → Authentication → URL Configuration:** `Site URL` = URL de produção do web; Redirect URLs com a URL de produção e `http://localhost:5173/**`.
- Os projetos são criados a partir do repositório GitHub; a branch de produção é a `main`, então os PRs (#5 e o deste trabalho) precisam estar mergeados para a URL de produção refletir tudo.

### 6. Verificação

- Testes automatizados: rotas novas de upload (sucesso, extensão inválida, tamanho, objeto ausente, assinatura falsa apaga o objeto, caminho sempre calculado no servidor), fila chamando `waitUntil` só na Vercel, novo prazo de interrupção, fluxo de envio no web. `npm run check` passando.
- Ponta a ponta na URL publicada: criar conta, enviar um PDF de ~10 MB, ver "Pronta", buscar, tutor, gerar material, flashcards e simulado; conferir os logs da função; sem rolagem horizontal a 375 px.

## Deixado para quem implementa

- Nome exato do arquivo de entrypoint e como garantir que a Vercel escolha o certo (`src/app.ts` também existe).
- Ajustes de empacotamento que aparecerem no build da Vercel (ex.: `pdfjs-dist` em ambiente serverless).
- Formato exato das respostas de erro novas, seguindo o envelope `{ error: { code, message } }` existente.

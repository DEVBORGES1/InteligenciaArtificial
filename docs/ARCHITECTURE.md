# Arquitetura — DOCSENSE AI

## 1. Visão geral

Monólito modular em **monorepo** (npm workspaces) com dois apps e o Supabase como plataforma de dados.

```mermaid
flowchart LR
  subgraph Browser
    WEB[apps/web<br/>React + Vite]
  end
  subgraph Server
    API[apps/api<br/>Express /api/v1]
    JOBS[Pipeline de processamento<br/>in-process + p-limit]
  end
  subgraph Supabase
    AUTH[Auth]
    PG[(PostgreSQL<br/>+ pgvector)]
    ST[(Storage privado)]
  end
  GEM[Google Gemini API]

  WEB -- login / sessão --> AUTH
  WEB -- REST + JWT --> API
  API -- valida JWT --> AUTH
  API --> PG
  API --> ST
  API --> JOBS
  JOBS --> ST
  JOBS --> PG
  JOBS -- embeddings --> GEM
  API -- geração / embeddings --> GEM
```

O navegador **nunca** fala com o Gemini nem usa a chave `service_role`. Toda operação de dados passa pela API.

## 2. Backend (`apps/api`)

```
src/
  server.ts        bootstrap HTTP + shutdown gracioso
  app.ts           createApp(): middlewares, rotas, handlers de erro (testável sem porta)
  config/          env (Zod), logger (Pino)
  routes/          roteadores Express por recurso, montados em /api/v1
  controllers/     recebem a requisição, validam entrada, chamam serviços, respondem
  services/        regras de negócio (ai, rag, documents, notebooks, quizzes, flashcards, analytics)
  repositories/    acesso a dados (Supabase)
  processors/      extratores por formato (pdf, docx, pptx, txt, md, url)
  prompts/         prompts do sistema em arquivos independentes
  jobs/            pipeline assíncrono de processamento de fontes
  validators/      schemas Zod de entrada
  middlewares/     auth, erros, 404, upload
  utils/           AppError e utilitários
```

**Regra de camadas:** `routes → controllers → services → repositories/processors/ai`. Controllers não contêm regra de negócio, prompts ou processamento de documentos.

### Padrões transversais

| Aspecto        | Implementação                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------- |
| Configuração   | `config/env.ts` valida variáveis com Zod na inicialização; mensagens de erro não exibem valores             |
| Erros          | `AppError` (operacional) + `errorHandler` central; envelope `{ error: { code, message, details? } }`        |
| Respostas      | Sucesso em `{ data }`                                                                                       |
| Logs           | Pino em JSON; logs de requisição só com id, método, path (sem query) e status; redação de headers sensíveis |
| Segurança HTTP | Helmet, CORS com allowlist, limite de body JSON (1 MB), rate limit global                                   |
| Express 5      | Rejeições de handlers `async` são propagadas automaticamente ao `errorHandler`                              |

## 3. Frontend (`apps/web`)

```
src/
  components/{layout,dashboard,notebooks,sources,chat,study,flashcards,quizzes,analytics}
  pages/ hooks/ contexts/ services/ types/ lib/ assets/
```

- `services/api.ts`: cliente HTTP único que interpreta o envelope `{ data } / { error }` e lança `ApiError`.
- `lib/env.ts`: apenas configuração pública (`VITE_*`).
- Tailwind CSS 4 com tokens da identidade visual em `index.css` (`@theme`).
- Alias `@/` → `src/`.

## 4. Autenticação e autorização (planejado — Sprint 2)

1. O frontend autentica com **Supabase Auth** (chave pública anon/publishable) e obtém o access token (JWT).
2. Cada chamada à API envia `Authorization: Bearer <token>`.
3. O middleware `requireAuth` valida o token junto ao Supabase e injeta `req.user`.
4. **Defesa em profundidade:**
   - Operações sobre dados do usuário usam um cliente Supabase **com o token do usuário**, de modo que o **RLS** é aplicado pelo próprio banco.
   - Os serviços também verificam a propriedade do recurso (ex.: o caderno pertence a `req.user.id`) antes de agir — nunca confiam apenas em IDs vindos do cliente.
   - A `service_role` fica restrita a tarefas privilegiadas do backend (pipeline de processamento, limpeza de Storage), sempre com filtro explícito por `user_id`.

## 5. Pipeline de documentos (planejado — Sprint 3)

`upload → validação (extensão, MIME, tamanho) → Storage → registro "pending" → fila in-process (p-limit) → extração com metadados (página/slide/URL) → normalização → chunking (~700–1000 tokens, overlap 100–150) → embeddings → document_chunks → "ready"` (ou `"failed"` com erro sanitizado, permitindo reprocessamento).

Decisão para o MVP: fila **em memória** com concorrência limitada. O estado fica persistido em `sources.status`; na reinicialização do servidor, fontes presas em `processing` são reenfileiradas. Uma fila externa (ex.: Redis/BullMQ) é evolução possível, não necessária para o MVP.

## 6. RAG (planejado — Sprints 4 e 5)

Busca vetorial em função SQL (`match_document_chunks`) com filtros obrigatórios por `user_id` e `notebook_id`, filtro opcional por fontes selecionadas, similaridade mínima e limite configuráveis. O contexto montado inclui identificadores de trecho; o modelo devolve citações em JSON validado com Zod, e somente citações que apontam para trechos efetivamente recuperados são persistidas.

## 7. Decisões técnicas registradas

| #   | Decisão                                                           | Motivo                                                                                                     |
| --- | ----------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| 1   | npm workspaces, sem Turborepo/Nx                                  | Menor complexidade para dois apps; npm já disponível                                                       |
| 2   | TypeScript **6.0** (não 7.x)                                      | `typescript-eslint` 8.x suporta TS `< 6.1`; evita lint quebrado                                            |
| 3   | `.env` único na raiz                                              | Uma fonte de configuração; Vite só expõe `VITE_*`                                                          |
| 4   | Express 5                                                         | Propagação nativa de erros assíncronos                                                                     |
| 5   | Vitest + Supertest                                                | Rápido, ESM nativo, testa `createApp()` sem abrir porta                                                    |
| 6   | Pino                                                              | Logs estruturados com redação de campos sensíveis                                                          |
| 7   | Modelos Gemini via env (`gemini-3.8-flash`, `gemini-embedding-2`) | IDs estáveis atuais na documentação oficial; trocáveis sem alterar código                                  |
| 8   | Embeddings com **768** dimensões                                  | Recomendado pelo modelo; cabe no limite de 2000 dimensões do índice HNSW do pgvector; validado no `env.ts` |
| 9   | Fila de processamento in-process                                  | Suficiente para o MVP; estado persistido no banco                                                          |

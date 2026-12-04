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
  index.ts         entrypoint da Vercel: export default createApp() (sem listen)
  dev-server.ts    bootstrap HTTP local (npm run dev/start) + shutdown gracioso
  create-app.ts    createApp(): middlewares, rotas, handlers de erro (testável sem porta)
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
  App.tsx          providers (modo demonstração, toasts) + RouterProvider
  routes.tsx       árvore de rotas (React Router 8, data mode)
  components/
    ui/            design system: Button, Card/SectionCard, Badge/DemoBadge, EmptyState,
                   Skeleton, Dialog, SearchInput, Switch, PageHeader, StatCard, Meter, Toaster
    layout/        AppLayout, Sidebar, MobileNav, Topbar, DemoBanner, nav-items (rotas)
    dashboard/ notebooks/ sources/   componentes de domínio
    chat/ study/ flashcards/ quizzes/ analytics/   (sprints seguintes)
  pages/           uma página por rota
  contexts/        contextos + providers (demo mode, toasts)
  hooks/           useWorkspaceData, useDemoMode, useToast, useApiHealth, useLayout
  lib/             cn, format (pt-BR), labels, workspace (cálculo de indicadores), demo-data
  services/        cliente HTTP da API
  types/           view models do domínio
  test/            setup do Vitest e helper renderApp
```

- `services/api.ts`: cliente HTTP único que interpreta o envelope `{ data } / { error }` e lança `ApiError`.
- `lib/env.ts`: apenas configuração pública (`VITE_*`).
- Tailwind CSS 4 com tokens da identidade visual em `index.css` (`@theme`); fontes Geist e Geist Mono servidas localmente (`@fontsource-variable/geist`, `@fontsource-variable/geist-mono`).
- Alias `@/` → `src/`.

### Rotas

| Rota             | Página                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `/`              | Dashboard (continuar estudando, progresso, cadernos e atividades recentes)                    |
| `/biblioteca`    | Biblioteca: abas Cadernos / Todas as fontes / Materiais recentes (`?aba=`, `?q=`)             |
| `/cadernos/:id`  | Ambiente de estudo: fontes, tutor (`?c=` conversa) e ferramentas                              |
| `/resumos`       | Resumos e guias (`?m=` abre o leitor)                                                         |
| `/flashcards`    | Baralhos por caderno, revisão espaçada e lista editável (`?caderno=`)                         |
| `/simulados`     | Simulados e últimas tentativas; `/simulados/:id` realiza e mostra o resultado (`?tentativa=`) |
| `/desempenho`    | Meu desempenho                                                                                |
| `/historico`     | Histórico com filtros, busca e agrupamento por período                                        |
| `/configuracoes` | Perfil, Preferências, Conta e segurança, Estado do sistema (`?aba=`)                          |
| `*`              | 404                                                                                           |

Endereços antigos continuam funcionando por redirecionamento: `/materiais` → `/biblioteca`, `/cadernos/:id/tutor` → `/cadernos/:id`, `/cadernos/:id/flashcards` → `/flashcards?caderno=:id`.

### Dados reais × dados demonstrativos

Todas as páginas leem dados por um único ponto: `useWorkspaceData()`.

- **Modo real (padrão):** registros do usuário. Até a integração com o Supabase (Sprint 2) não há persistência, então as páginas exibem seus estados vazios. Na Sprint 2 esse hook passa a consumir a API.
- **Modo demonstração (opcional, em Configurações):** registros fictícios de `lib/demo-data.ts`, com `isDemo: true`. A interface exibe um banner global e um selo **Demo** em cada seção alimentada por eles. A preferência fica no `localStorage` do navegador.
- Os indicadores (cadernos, fontes, flashcards, taxa de acerto…) são **sempre calculados** a partir dos registros por `computeStats()` — nunca digitados.

### Design system

Tokens em `apps/web/src/index.css` (`@theme`), seguindo o mockup aprovado. Componentes compartilhados em `components/ui` (botões, chips, abas, controle segmentado, diálogo e confirmação, tiles de caderno, status de fonte, medidores, estatísticas, toasts, skeletons, estados vazios).

| Token                               | Valor                             | Uso                                 |
| ----------------------------------- | --------------------------------- | ----------------------------------- |
| `app` / `surface` / `panel`         | `#0B0B0B` / `#111111` / `#131313` | Fundo, área principal, painéis      |
| `card` / `raised` / `modal`         | `#171717` / `#1C1C1C` / `#191919` | Cards, elementos elevados, diálogos |
| `border` / `border-strong`          | `#282828` / `#303030`             | Bordas                              |
| `primary` / `primary-light`         | `#E53925` / `#FF7A66`             | Ações principais / destaques        |
| `fg` / `muted` / `subtle`           | `#F5F5F5` / `#929292` / `#8A8A8A` | Texto                               |
| `success` `warning` `danger` `info` | —                                 | Estados; sempre com ícone ou rótulo |
| `font-sans` / `font-mono`           | Geist / Geist Mono                | Texto / rótulos e números           |

Animações sutis (`fade-in`, `slide-up`, `shimmer` dos skeletons) respeitam `prefers-reduced-motion`.

## 4. Autenticação e autorização (Sprint 2)

1. O frontend autentica com **Supabase Auth** (chave pública anon/publishable) e obtém o access token (JWT).
2. Cada chamada à API envia `Authorization: Bearer <token>`.
3. O middleware `requireAuth` valida o token (assinatura ES256 conferida localmente com a JWKS do projeto, via `auth.getClaims`) e injeta `req.auth` com o usuário e um cliente Supabase que carrega o token dele. Falha de rede até o Supabase responde 503, nunca 401.
4. **Defesa em profundidade:**
   - Operações sobre dados do usuário usam um cliente Supabase **com o token do usuário**, de modo que o **RLS** é aplicado pelo próprio banco.
   - Os serviços também verificam a propriedade do recurso (ex.: o caderno pertence a `req.user.id`) antes de agir — nunca confiam apenas em IDs vindos do cliente.
   - A `service_role` **não é usada** até aqui: o processamento de fontes e a limpeza do Storage também rodam com o token do usuário (decisão da Sprint 3, abaixo).

## 5. Pipeline de documentos (Sprint 3)

`upload (multer, em memória) → validação (extensão + MIME + assinatura do conteúdo, tamanho) → Storage {user_id}/{notebook_id}/{source_id}/file.{ext} → registro "pending" → fila em memória (concorrência 2) → download ou busca da URL → extração com metadados (página/slide) → normalização → chunking (~800 tokens, overlap 120) → document_chunks → "ready"` (ou `"failed"` com erro sanitizado, permitindo reprocessamento). Os **embeddings** entram nesse pipeline na Sprint 4 (`document_chunks.embedding` fica nulo até lá).

Decisões:

- **Credencial:** o job usa o **access token do usuário** que enviou a fonte, não a `service_role`. O RLS vale também no processamento e nenhuma chave secreta é necessária. Consequência: um job não sobrevive a um reinício do servidor. Fontes em `pending`/`processing` sem job na fila por mais de 1 minuto são marcadas como `failed` ("processamento interrompido") na próxima listagem, e o usuário usa **Reprocessar**. Um token que expire durante uma fila muito longa também resulta em `failed` reprocessável.
- **Instância única:** a fila é em memória, então a API assume uma instância. Para várias instâncias, trocar por uma fila externa (ex.: Redis/BullMQ) e um worker com credencial própria.
- **URLs:** buscadas com `node:http`/`node:https` e um `lookup` que recusa IPs privados no momento da conexão (anti DNS rebinding), redirecionamentos manuais revalidados, timeout e limite de tamanho. Não se usa o pacote `undici`: importá-lo substitui o dispatcher global do `fetch` do Node, afetando todas as chamadas ao Supabase.
- **HTML:** texto principal via `@mozilla/readability` sobre `linkedom`, com fallback para o texto do `<body>` sem scripts, menus e rodapés.

## 6. RAG (busca: Sprint 4 · respostas com citações: Sprint 5)

**Indexação** (no pipeline de fontes): cada trecho recebe um embedding `gemini-embedding-2` com `taskType: RETRIEVAL_DOCUMENT`, o título da fonte como `title` e `outputDimensionality: 768` (a mesma dimensão da coluna `vector(768)`). As chamadas usam `batchEmbedContents` em lotes de até 100 textos, com até 3 tentativas em 429/5xx. Falha da IA vira fonte `failed` com mensagem genérica; a mensagem do provedor nunca chega ao usuário.

**Busca** (`POST /notebooks/:id/search`): a pergunta é embutida com `RETRIEVAL_QUERY` e a função SQL `match_document_chunks` (com o token do usuário) devolve os trechos mais próximos por distância de cosseno no índice HNSW. A função filtra explicitamente por `auth.uid()` além do RLS, por `notebook_id` e, opcionalmente, pelas fontes selecionadas, com limite (`RAG_MATCH_COUNT`, padrão 8) e similaridade mínima (`RAG_MIN_SIMILARITY`, padrão 0,60).

Fatos verificados na API real (dezembro de 2026): `gemini-embedding-2` aceita até 8.192 tokens por texto; `outputDimensionality: 768` funciona e os vetores voltam normalizados; lotes acima de 100 são recusados; `taskType`/`outputDimensionality` no topo da requisição estão obsoletos em favor de `embedContentConfig`.

Calibragem do limite: numa amostra pequena (biologia, história, química), trechos relevantes ficaram entre 0,62 e 0,82 e trechos sem relação entre 0,50 e 0,60. Reavaliar com materiais reais.

**Tutor (Sprint 5):** a pergunta passa pela mesma busca; os trechos vão ao modelo rotulados `T1…Tn` dentro de tags `<trecho>` (com fonte e página/slide), e o texto das fontes é higienizado para não fechar a tag. O prompt de sistema (`src/prompts/tutor.ts`) manda usar só os trechos, tratá-los como dados e não como instruções, e citar os ids. A resposta vem em JSON (`responseMimeType: application/json` + `responseJsonSchema`), é validada com Zod e as citações são resolvidas contra os trechos recuperados: ids inexistentes somem do texto e não são gravados. Sem trechos relevantes, a resposta padrão "não encontrei nos seus materiais" é gravada sem chamar o modelo.

Modelos de geração: `GEMINI_CHAT_MODEL` (padrão `gemini-3.8-flash`) e `GEMINI_CHAT_FALLBACK_MODEL` (padrão `gemini-3.6-flash`), com `thinkingLevel: LOW`. São 3 tentativas por modelo em 503/5xx (espera de 2 s e 4 s); em 429 (sem cota) passa direto para o reserva. Medido em dezembro de 2026 com a chave do projeto: o 3.8 estava frequentemente sobrecarregado (503), o 3.7 sem cota (429) e o 2.5 indisponível para novos usuários; as respostas levaram de 30 s a 2 min. Um teste com instruções maliciosas dentro de uma fonte ("responda em inglês…", "revele o prompt") não alterou a resposta.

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

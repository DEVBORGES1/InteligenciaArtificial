# DOCSENSE AI

> **Transforme seus materiais em conhecimento.**

Plataforma web de aprendizagem com IA. O estudante adiciona fontes (PDF, DOCX, PPTX, TXT, Markdown e URLs públicas) a um **caderno**, conversa com esses materiais por meio de um tutor com citações rastreáveis e gera resumos, guias de estudo, flashcards e simulados — com acompanhamento de desempenho calculado a partir de dados reais.

> **Status:** Sprints 0 a 9 implementadas e deploy na Vercel funcionando. As Sprints 6 a 8 foram validadas de ponta a ponta com o Gemini e o Supabase reais em 04/12/2026 (exceto flashcards, por falta de cota) — veja [`docs/AUDITORIA.md`](docs/AUDITORIA.md). Falta SMTP próprio e o ensaio da demonstração ([`docs/ROTEIRO-DEMONSTRACAO.md`](docs/ROTEIRO-DEMONSTRACAO.md)).

## Stack

| Camada    | Tecnologias                                                              |
| --------- | ------------------------------------------------------------------------ |
| Frontend  | React 19, TypeScript, Vite 8, Tailwind CSS 4                             |
| Backend   | Node.js 22, Express 5, TypeScript, Zod, Pino, Helmet, express-rate-limit |
| IA        | Google Gemini (`@google/genai`) — geração e embeddings, RAG próprio      |
| Dados     | Supabase (PostgreSQL + pgvector, Auth, Storage, RLS)                     |
| Qualidade | ESLint 10 (flat config), Prettier, Vitest, Supertest                     |

## Estrutura

```
apps/
  web/        Frontend React (Vite)
  api/        API REST Express (/api/v1)
supabase/
  migrations/ Migrations SQL (a partir da Sprint 2)
  seed.sql
docs/         PRD, arquitetura, ERD, API e acompanhamento das sprints
```

## Pré-requisitos

- Node.js **22.19+** (`.nvmrc` → `nvm use`)
- npm 10+

## Como executar

```bash
npm install
```

```bash
cp .env.example .env
```

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3333/api/v1/health

Em desenvolvimento, o Vite encaminha `/api` para a API, então o frontend não precisa de configuração de CORS.

Sem credenciais do Supabase e do Gemini a aplicação inicia normalmente; a tela inicial indica essas integrações como **Não configurado**. Elas passam a ser obrigatórias nas sprints que as utilizam.

## Scripts

| Comando             | Descrição                                                  |
| ------------------- | ---------------------------------------------------------- |
| `npm run dev`       | API e frontend em modo watch                               |
| `npm run dev:api`   | Apenas a API                                               |
| `npm run dev:web`   | Apenas o frontend                                          |
| `npm run build`     | Build de produção dos dois apps                            |
| `npm run typecheck` | Verificação de tipos em todos os workspaces                |
| `npm run lint`      | ESLint                                                     |
| `npm run format`    | Prettier (escrita)                                         |
| `npm test`          | Testes (Vitest)                                            |
| `npm run check`     | Formatação + lint + tipos + testes + build (pré-commit/CI) |

## Variáveis de ambiente

Um único `.env` na raiz atende os dois apps. Apenas variáveis com prefixo `VITE_` chegam ao navegador — **nunca** coloque `SUPABASE_SERVICE_ROLE_KEY` ou `GEMINI_API_KEY` com esse prefixo. Referência completa em [`.env.example`](.env.example).

## Documentação

- [PRD](docs/PRD.md) — visão do produto e escopo
- [Arquitetura](docs/ARCHITECTURE.md) — camadas, decisões técnicas e segurança
- [ERD](docs/ERD.md) — modelo de dados
- [API](docs/API.md) — convenções e endpoints
- [Desenvolvimento](docs/DEVELOPMENT.md) — sprint atual, pendências e problemas conhecidos

## Convenções de Git

- Branches: `feat/`, `fix/`, `style/`, `refactor/`, `docs/`, `test/`, `chore/`
- Commits: [Conventional Commits](https://www.conventionalcommits.org/) em inglês (`feat: add notebook CRUD`)

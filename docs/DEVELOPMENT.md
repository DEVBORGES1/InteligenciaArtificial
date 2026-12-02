# Acompanhamento de desenvolvimento — DOCSENSE AI

## Sprint atual

**Sprint 1 — Design system e dashboard: CONCLUÍDO** (branch `feat/sprint-1-design-system`, aguardando revisão). Sprint 2 depende de credenciais do Supabase.

## Roadmap

| Sprint | Tema                        | Meta            | Status    |
| ------ | --------------------------- | --------------- | --------- |
| 0      | Planejamento e preparação   | A               | CONCLUÍDO |
| 1      | Design system e dashboard   | A               | CONCLUÍDO |
| 2      | Supabase e autenticação     | A               | PENDENTE  |
| 3      | Gerenciamento de documentos | A               | PENDENTE  |
| 4      | Motor RAG                   | A               | PENDENTE  |
| 5      | Tutor de IA                 | A               | PENDENTE  |
| 6      | Materiais de aprendizagem   | A (parcial) / B | PENDENTE  |
| 7      | Simulados inteligentes      | A (parcial) / B | PENDENTE  |
| 8      | Desempenho e personalização | B               | PENDENTE  |
| 9      | Testes e segurança          | B               | PENDENTE  |
| 10     | Finalização e apresentação  | B               | PENDENTE  |

## Concluído

### Sprint 0

- Monorepo com npm workspaces (`apps/web`, `apps/api`) e estrutura de pastas da especificação
- TypeScript strict compartilhado (`tsconfig.base.json`)
- ESLint 10 (flat config, typescript-eslint, regras React Hooks/Refresh no web) + Prettier
- `.env.example` único na raiz; validação de ambiente com Zod no backend
- API Express 5: `createApp()`, Helmet, CORS com allowlist, rate limit global, limite de JSON, logs Pino enxutos com redação, handler de erros central, 404 padronizado, shutdown gracioso
- `GET /api/v1/health` com estado das integrações (sem expor valores)
- Web Vite 8 + React 19 + Tailwind 4 com tokens da paleta; proxy `/api` → API; cliente HTTP `services/api.ts`
- Tela de bootstrap que consulta a API real e mostra o estado das integrações
- Testes Vitest/Supertest da API (10)
- Documentação: README, PRD, ARCHITECTURE, ERD (proposta), API, DEVELOPMENT

### Sprint 1

- React Router 7 com `AppShell` (sidebar fixa no desktop, menu recolhível no mobile) e rotas: dashboard, materiais, flashcards, simulados, desempenho, histórico, configurações, 404
- Componentes reutilizáveis em `components/ui`: Button, Card, Skeleton, EmptyState, Toast (provider + `useToast`), DemoBadge
- Dashboard com **dados demonstrativos** (`lib/demo-data.ts`), sempre sinalizados com `DemoBadge`; "Novo caderno" apenas avisa que depende da Sprint 2
- Páginas sem backend mostram estado vazio honesto; Configurações exibe o estado real das integrações via `/health`
- Testes de frontend (Vitest + Testing Library + jsdom): 5 testes de rotas e navegação
- `.gitattributes` com `eol=lf` (checkout no Windows gerava CRLF e quebrava `format:check`)

### Trabalho antecipado das Sprints 3/4 (sem banco)

Branch `feat/document-processing`. Funções puras, testadas, ainda **não ligadas a rotas** (dependem de Supabase/Storage):

- `processors/`: extração de PDF (por página), DOCX, PPTX (por slide), TXT/MD; erros sanitizados via `AppError`
- `services/documents/chunker.ts`: chunking com overlap (~800 tokens, 120 de overlap), sem misturar páginas/slides
- `utils/url-guard.ts`: proteção SSRF (apenas http/https, sem credenciais, bloqueia IPs privados/loopback/link-local e DNS que resolve para eles)
- Pendente: busca/leitura de URL (fetch com limite de tamanho, timeout e revalidação de redirects), extração de HTML

## Pendente (próximas sprints)

- Sprint 2 em diante: ver tabela do roadmap
- CI (GitHub Actions executando `npm run check`) — sugerido, ainda não configurado

## Problemas conhecidos

- **TypeScript fixado em 6.0.x:** `typescript-eslint` 8.74 aceita TS `< 6.1`. Atualizar para TS 7 só quando houver suporte.
- **Integrações sem credenciais:** Supabase e Gemini não configurados neste ambiente; obrigatórios a partir das Sprints 2 e 4.
- **Autor dos commits:** no ambiente de desenvolvimento em nuvem, o Git está configurado com um autor genérico. Ajustar `git config user.name/user.email` antes de publicar, se necessário.

## Próximas tarefas

1. Revisar e aprovar a Sprint 1
2. Fornecer projeto Supabase (URL, chaves) para iniciar a Sprint 2
3. Trabalho possível sem banco: processadores de documentos e chunking (Sprint 3/4), com testes unitários

## Como executar

```bash
nvm use            # Node 22
npm install
cp .env.example .env
npm run dev        # API :3333 e web :5173
```

Validação completa (formatação, lint, tipos, testes e build):

```bash
npm run check
```

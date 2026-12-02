# Acompanhamento de desenvolvimento — DOCSENSE AI

## Sprint atual

**Sprint 1 — Design system e dashboard: CONCLUÍDO** (aguardando aprovação para iniciar a Sprint 2)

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

- Design system: tokens de cor/raio/animação, fonte Inter local, componentes em `components/ui`
- Layout: sidebar fixa (desktop), drawer com Esc/overlay (mobile), topbar com pesquisa global e "Adicionar material", link "Pular para o conteúdo"
- React Router 8 com 7 páginas + 404 e item ativo destacado (`aria-current`)
- Dashboard: boas-vindas, indicadores, cadernos recentes, atividades recentes, atalhos para tutor e ferramentas
- Páginas Meus materiais (filtro por `?q=`), Flashcards, Simulados, Desempenho (lista de assuntos para revisar), Histórico, Configurações (modo demonstração + estado real da API)
- Estados vazios em todas as páginas; skeleton no estado do sistema; toasts de sucesso/erro/info
- Modo demonstração opcional e sinalizado (banner + selos "Demo"); desligado por padrão
- Diálogo "Adicionar material" com o envio desabilitado e sinalizado "Em breve" (sem simular upload)
- Testes de frontend: 32 (Vitest + Testing Library) e verificação no Chromium em 1440px e 375px

### Trabalho antecipado das Sprints 3/4 (sem banco)

Funções puras, testadas, ainda **não ligadas a rotas**:

- `processors/`: extração de PDF (por página), DOCX, PPTX (por slide), TXT/MD; erros sanitizados via `AppError`
- `services/documents/chunker.ts`: chunking com overlap (~800 tokens, 120 de overlap), sem misturar páginas/slides
- `utils/url-guard.ts`: proteção SSRF (apenas http/https, sem credenciais, bloqueia IPs privados/loopback/link-local e DNS que resolve para eles)
- Pendente: busca/leitura de URL (fetch com limite de tamanho, timeout e revalidação de redirects), extração de HTML

### Banco de dados (início da Sprint 2)

- Migrations em `supabase/migrations/`: tabelas do ERD, pgvector (768 dimensões, HNSW), `match_document_chunks`, RLS em todas as tabelas e bucket privado `sources`
- Aplicadas no projeto Supabase **JVProject**; isolamento entre usuários, gabarito oculto e busca vetorial verificados no banco real
- `.gitattributes` com `eol=lf` (checkout no Windows gerava CRLF e quebrava `format:check`)

## Pendente (próximas sprints)

- Sprint 2: Supabase (projeto, migrations, pgvector, RLS, Storage), login/cadastro/logout, CRUD de cadernos e `useWorkspaceData` consumindo a API
- Botões "Novo caderno" e "Adicionar material" passam a funcionar nas Sprints 2 e 3
- Gráfico de evolução de desempenho (Recharts) — Sprint 8, quando houver histórico de tentativas
- Página de detalhe do caderno (fontes + tutor) — Sprints 3 e 5
- CI (GitHub Actions executando `npm run check`) — sugerido, ainda não configurado

## Problemas conhecidos

- **TypeScript fixado em 6.0.x:** `typescript-eslint` 8.74 aceita TS `< 6.1`. Atualizar para TS 7 só quando houver suporte.
- **Integrações sem credenciais:** Supabase e Gemini não configurados neste ambiente; obrigatórios a partir das Sprints 2 e 4.
- **Hospedagem do frontend:** por ser SPA com rotas no cliente, o servidor de produção precisa redirecionar rotas desconhecidas para `index.html` (configurar na Sprint 10).
- **Autor dos commits:** no ambiente de desenvolvimento em nuvem, o Git está configurado com um autor genérico. Ajustar `git config user.name/user.email` antes de publicar, se necessário.

## Próximas tarefas

1. Aprovação da Sprint 1
2. Sprint 2 — Supabase e autenticação (requer um projeto Supabase)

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

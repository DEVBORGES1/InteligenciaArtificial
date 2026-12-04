# Auditoria — redesign "DocSense Redesign" (dezembro/2026)

Comparação entre o mockup aprovado (artifact `DocSense Redesign`, exportado do Claude Design em 04/12/2026) e o código da branch `main` (commit `b6e6aa4`). Serve de base para a branch `feat/redesign-study-platform`.

Legenda: **OK** = existe e funciona · **PARCIAL** = existe, mas falta parte do comportamento do mockup · **NÃO EXISTE** = precisa ser criado.

## 1. Estado do projeto antes do redesign

| Área              | Situação                                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Stack             | React 19 + Vite 8 + Tailwind 4 (web) · Express 5 + Zod (API) · Supabase (Postgres + pgvector, Auth, Storage, RLS) · Gemini (`@google/genai`) |
| Qualidade         | `npm run check` (Prettier, ESLint, `tsc -b`, Vitest, build). Linha de base: **223 testes na API e 102 no web, todos passando**               |
| Banco (JVProject) | 11 tabelas com RLS por `user_id`; FKs compostas `(id, user_id)` impedem ligar registros a pais de outro usuário                              |
| Autenticação      | Supabase Auth (PKCE), token validado na API (`requireAuth`) e repassado ao Postgres (RLS como barreira final)                                |
| Gemini            | Só no backend; chave nunca chega ao navegador; modelo principal + reserva, prazo total de 150 s, rate limit por usuário                      |
| RAG               | Chunking por página/slide, embeddings 768d, busca HNSW por caderno e por fontes selecionadas; amostra de cobertura para resumos              |
| Processamento     | PDF, DOCX, PPTX, TXT, MD e URL (com proteção SSRF); fila com status `pending → processing → ready/failed` e reprocessamento                  |
| Vídeos            | **Não suportado** (nenhum tipo de fonte de vídeo)                                                                                            |

## 2. Telas do mockup × projeto

| Tela do mockup                                                           | Rota atual                                 | Situação                                                                                                    |
| ------------------------------------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Shell: sidebar com seções, árvore de cadernos, contadores, recolhível    | `AppLayout` (sidebar fixa simples)         | PARCIAL — sem seções, árvore, contadores nem modo recolhido; topbar sem breadcrumbs nem ⌘K                  |
| Mobile: header com menu/título/busca/+ e barra inferior de 5 itens       | drawer + topbar                            | PARCIAL — sem barra inferior                                                                                |
| Dashboard: "Continuar estudando", progresso, cadernos, atividades        | `/`                                        | PARCIAL — indicadores e listas existem; faltam "continuar estudando", retomadas e assuntos fracos           |
| Biblioteca: abas Cadernos / Todas as fontes / Materiais recentes         | `/materiais` (só cadernos)                 | PARCIAL — faltam abas, filtro por tipo, ordenação, grade/lista, fontes de todos os cadernos e materiais     |
| Ambiente de estudo (3 colunas: fontes, tutor, ferramentas)               | `/cadernos/:id` + `/cadernos/:id/tutor`    | PARCIAL — funcionalidades espalhadas em duas páginas; sem painel de ferramentas nem abas mobile             |
| Resumos e guias (lista com filtros + leitor com referências)             | dentro do caderno                          | NÃO EXISTE como página global                                                                               |
| Flashcards (baralhos, estudo com virada 3D e atalhos, lista)             | `/flashcards` + `/cadernos/:id/flashcards` | PARCIAL — sem animação de virada, atalhos, progresso por baralho nem pendências                             |
| Simulados (lista + últimas tentativas, realizar, resultado)              | `/simulados` + `/simulados/:id`            | PARCIAL — faltam "últimas tentativas", navegação por questão, anel de resultado e comparação com a anterior |
| Meu desempenho (indicadores, evolução, por caderno, assuntos, recomend.) | `/desempenho`                              | PARCIAL — falta desempenho por caderno e indicador de evolução                                              |
| Histórico (agrupado por período, filtros com contagem, busca)            | `/historico`                               | PARCIAL — lista simples, sem filtros, busca, agrupamento ou navegação                                       |
| Configurações (Perfil, Preferências, Conta e segurança, Sistema)         | `/configuracoes`                           | PARCIAL — tudo em uma tela, sem abas; sem redefinição de senha a partir da conta                            |
| Modais (adicionar material, caderno, excluir, gerar, editar cartão)      | diálogos nativos                           | PARCIAL — existem, com outro visual; faltam "gerar flashcards/simulado" em modal e "editar cartão"          |
| Toasts, skeletons, estados vazios                                        | `Toaster`, `Skeleton`, `EmptyState`        | OK (restilizar)                                                                                             |

## 3. Funcionalidades × backend

| Funcionalidade                                     | Situação   | O que falta                                                                                     |
| -------------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------- |
| CRUD de cadernos                                   | OK         | —                                                                                               |
| Fontes: arquivo, URL, status, erro, reprocessar    | OK         | —                                                                                               |
| Listar fontes de **todos** os cadernos             | NÃO EXISTE | `GET /sources`                                                                                  |
| Listar materiais de **todos** os cadernos          | NÃO EXISTE | `GET /materials`                                                                                |
| Tutor: chat/professor, citações, histórico, filtro | OK         | sugestões de perguntas reais (derivadas dos dados do caderno)                                   |
| Resumos/guias/conceitos/glossário/revisão          | OK         | página global e leitor                                                                          |
| Flashcards: gerar, editar, excluir, revisar        | OK         | **pendências** (cartões a revisar) — calculadas da última autoavaliação, sem migration          |
| Simulados: gerar, corrigir no servidor, histórico  | OK         | —                                                                                               |
| Dashboard/atividades                               | PARCIAL    | atividades sem `notebookId`/alvo (não navegáveis), sem "caderno criado"; desempenho por caderno |
| Vídeos                                             | NÃO EXISTE | fonte do tipo vídeo (YouTube) — avaliado na Sprint 8                                            |

## 4. Elementos do mockup que **não** serão reproduzidos literalmente

- **Dados fictícios fixos** do mockup (Marina Costa, cadernos de exemplo, 60% de acerto): substituídos por dados reais do usuário. O modo demonstração existente continua opcional e sinalizado.
- **Respostas "enlatadas" do tutor e gerações com `setTimeout`**: no produto, tudo chama a API real.
- **"Protótipo: apenas um simulado interativo"**: todos os simulados são interativos.
- O selo "Novo" em materiais aparece só para itens criados nas últimas 24 h.

## 5. Plano técnico (resumo)

1. **Design system**: tokens do mockup (`#0B0B0B`, `#111111`, `#171717`, `#E53925`, Geist/Geist Mono), componentes compartilhados (botões, chips, tiles de caderno, status de fonte, modal, segmented control, barras de progresso).
2. **Shell**: sidebar com seções e árvore de cadernos, contadores reais, modo recolhido (< 1100 px), breadcrumbs, busca com ⌘K, header e barra inferior no mobile.
3. **API (aditiva, sem migration destrutiva)**: `GET /sources`, `GET /materials`, dashboard com `notebookId`/alvo das atividades, desempenho por caderno, tentativas recentes e cartões pendentes.
4. **Páginas**: reescrita no novo layout preservando os fluxos e testes existentes; ambiente de estudo unificando caderno + tutor + ferramentas.
5. **Qualidade**: testes atualizados/novos, `npm run check`, verificação visual em 1440/1024/768/390 px.

## 6. Resultado da implementação (branch `feat/redesign-study-platform`)

| Tela / recurso                         | Situação após o redesign                                                                                                      |
| -------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Shell, mobile e navegação              | Sidebar com seções, árvore de cadernos e contadores reais, modo recolhido, breadcrumbs, busca com Ctrl/⌘ K, barra inferior    |
| Dashboard                              | Continuar estudando (conversa, simulado e material mais recentes), progresso, assuntos com menor acerto, cadernos, atividades |
| Biblioteca                             | Abas com contagem, filtro por tipo, ordenação, grade/lista, fontes e materiais de todos os cadernos                           |
| Ambiente de estudo                     | 3 colunas (≥ 1280 px), 2 colunas + painel de ferramentas sobreposto (768–1279 px), abas Fontes/Tutor/Ferramentas no celular   |
| Resumos e guias, Flashcards, Simulados | Páginas novas/reescritas no layout do mockup, com dados reais da API                                                          |
| Desempenho, Histórico, Configurações   | Reescritas; indicadores calculados a partir das tentativas; nenhum número fixo                                                |
| Vídeos (YouTube/Vimeo)                 | **Não suportado.** A API recusa links de vídeo com mensagem clara em vez de indexar o texto da página (só menus)              |

Verificação: `npm run check` (230 testes na API, 113 no web), capturas em 1440/1024/768/390 px sem rolagem horizontal nem erros no console.

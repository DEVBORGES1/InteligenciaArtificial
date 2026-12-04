# Acompanhamento de desenvolvimento — DOCSENSE AI

## Sprint atual

**Sprints 6 a 9 implementadas, Sprint 10 parcial** (branch `feat/security-and-ci`, aguardando revisão). Código e testes automatizados prontos; **falta a validação de ponta a ponta com o Gemini e o Supabase reais** (ver [RELATORIO.md](RELATORIO.md)). Guia do que fazer agora: **[PROXIMOS-PASSOS.md](PROXIMOS-PASSOS.md)**.

## Redesign da plataforma de estudo (dezembro/2026)

Branch `feat/redesign-study-platform`, a partir do mockup aprovado. Auditoria e resultado em [AUDITORIA-REDESIGN.md](AUDITORIA-REDESIGN.md).

- API (aditiva, sem migration): `GET /sources`, `GET /materials`, agenda de revisão dos flashcards (`nextReviewAt`), dashboard com alvos navegáveis, desempenho por caderno e pendências por baralho; links de vídeo recusados com mensagem clara.
- Web: novo design system (Geist, tokens do mockup) aplicado a todas as páginas; caderno virou ambiente de estudo (fontes + tutor + ferramentas); novas páginas Biblioteca e Resumos e guias; flashcards com virada 3D e atalhos; simulados com uma questão por vez e comparação com a tentativa anterior; configurações em abas com redefinição de senha.
- Qualidade: `npm run check` verde; verificação visual em 1440/1024/768/390 px.

## Roadmap

| Sprint | Tema                        | Meta            | Status                                                        |
| ------ | --------------------------- | --------------- | ------------------------------------------------------------- |
| 0      | Planejamento e preparação   | A               | CONCLUÍDO                                                     |
| 1      | Design system e dashboard   | A               | CONCLUÍDO                                                     |
| 2      | Supabase e autenticação     | A               | CONCLUÍDO                                                     |
| 3      | Gerenciamento de documentos | A               | CONCLUÍDO                                                     |
| 4      | Motor RAG                   | A               | CONCLUÍDO                                                     |
| 5      | Tutor de IA                 | A               | CONCLUÍDO                                                     |
| 6      | Materiais de aprendizagem   | A (parcial) / B | CÓDIGO PRONTO (falta teste real)                              |
| 7      | Simulados inteligentes      | A (parcial) / B | CÓDIGO PRONTO (falta teste real)                              |
| 8      | Desempenho e personalização | B               | CÓDIGO PRONTO (falta teste real)                              |
| 9      | Testes e segurança          | B               | CONCLUÍDO (CI, prazo de IA, auditoria)                        |
| 10     | Finalização e apresentação  | B               | PARCIAL (deploy do frontend; falta SMTP, demo e apresentação) |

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

### Sprint 2

Banco:

- Migrations em `supabase/migrations/`: tabelas do ERD, pgvector (768 dimensões, HNSW), `match_document_chunks`, RLS em todas as tabelas e bucket privado `sources`
- Aplicadas no projeto Supabase **JVProject**; isolamento entre usuários, gabarito oculto e busca vetorial verificados no banco real
- `.gitattributes` com `eol=lf` (checkout no Windows gerava CRLF e quebrava `format:check`)

API:

- `requireAuth`: valida o access token do Supabase (ES256 via JWKS, `auth.getClaims`); falha de rede vira 503, nunca 401
- Cliente Supabase **com o token do usuário** em cada requisição: o RLS do banco é a barreira final
- CRUD `/notebooks` com Zod (`strictObject`: o cliente não escolhe `user_id`), erros do PostgREST mapeados para respostas seguras
- Testes: auth (token ausente, esquema inválido, Supabase fora, token não-authenticated) e CRUD com repositório simulado — 70 testes na API

Web:

- Supabase Auth (PKCE) com e-mail e senha: entrar, criar conta (com confirmação por e-mail), esqueci a senha, redefinir senha, sair
- Rotas protegidas (`RequireAuth`/`PublicOnly`), retorno à página de origem após o login, tela de configuração quando faltam as variáveis
- `apiRequest` envia o token; um 401 da API encerra a sessão local
- Cadernos reais: criar, editar e excluir (com confirmação), estados de carregamento e erro com "Tentar novamente"; indicadores e atividades do dashboard derivados dos dados reais
- Sidebar e Configurações mostram o usuário e permitem sair
- Testes: 55 no web (fluxos de auth com sessão simulada e CRUD com API em memória)

Verificação de ponta a ponta no JVProject (API + navegador, usuários de teste removidos depois): login, senha errada, criar/renomear/excluir caderno, sessão mantida ao recarregar, logout; usuário B recebe 404 nos cadernos de A; tokens adulterados (assinatura, `sub`, `alg: none`) recusados.

### Sprint 3

API:

- Upload de PDF, DOCX, PPTX, TXT e Markdown (`multer`, até 20 MB): extensão, MIME e **assinatura do conteúdo** precisam concordar; arquivo salvo em `{user_id}/{notebook_id}/{source_id}/file.{ext}` no bucket privado
- Importação de páginas da web: proteção SSRF completa (validação, `lookup` que recusa IP privado na conexão, redirects revalidados, timeout, 5 MB, só texto) e extração do conteúdo principal (Readability + linkedom)
- Fila em memória (concorrência 2) com o **token do usuário**: extração com página/slide, chunking e gravação em `document_chunks`; erros viram `failed` com mensagem segura; jobs perdidos num reinício viram `failed` reprocessável
- Rotas de fontes: listar, enviar, importar URL, detalhe, renomear, excluir (remove também o arquivo) e reprocessar; excluir um caderno remove os arquivos dele do Storage
- Limite de 40 fontes novas por usuário a cada 10 minutos
- Testes: 113 na API (tipos de arquivo, HTML, busca de URL com servidor local inclusive DNS rebinding, fila, processador e rotas)

Web:

- Página do caderno (`/cadernos/:id`): fontes com tipo, status, páginas/slides, trechos e erro; renomear, excluir e reprocessar; atualização automática enquanto há processamento
- Envio por arrastar e soltar ou seleção (vários arquivos, um por vez, com estado de cada um) e importação de URL
- "Adicionar material" funcional: escolhe o caderno e envia; atalho para abrir o caderno
- Cards de caderno levam à página do caderno; excluir um caderno pela própria página volta para Meus materiais
- Correção: grades sem coluna base estouravam a largura no celular com títulos longos (todas as páginas medidas a 375 px sem rolagem horizontal)
- Testes: 65 no web

Verificação de ponta a ponta no JVProject (API e navegador, usuários de teste removidos depois): PDF de 2 páginas e PPTX de 2 slides processados com página/slide em cada trecho; DOCX e TXT processados; PDF falso recusado; URL de metadados da nuvem recusada; usuário B recebe 404 em tudo do usuário A; reinício no meio do processamento vira `failed` e o reprocessamento funciona; exclusões não deixam arquivos no Storage.

### Sprint 4

- Embeddings `gemini-embedding-2` (768 dimensões, `RETRIEVAL_DOCUMENT` com título da fonte) gerados no processamento, em lotes de 100 com novas tentativas; erros da IA viram `failed` com mensagem genérica
- Modelos e parâmetros conferidos na API real: lista de modelos da chave, esquema REST oficial (`$discovery`) e chamadas de teste (768 dimensões, vetores normalizados, lote máximo de 100)
- `POST /notebooks/:id/search`: pergunta embutida com `RETRIEVAL_QUERY`, busca HNSW por cosseno com filtro por usuário (RLS + `auth.uid()` explícito na função), caderno e fontes selecionadas; limite de 60 buscas por 5 minutos
- Migration `20261202183046_match_chunks_user_filter`: filtro explícito por usuário em `match_document_chunks`
- Fontes informam `embeddedCount`; as processadas antes da Sprint 4 aparecem com aviso para reprocessar
- Web: painel "Buscar nos materiais" na página do caderno, com filtro por fontes, trecho, fonte, página/slide e similaridade
- Testes: 132 na API e 71 no web
- Verificação de ponta a ponta no JVProject com o Gemini real: perguntas de biologia, história e química encontram a fonte certa em primeiro lugar (0,71–0,82); pergunta sem relação não retorna nada; filtro por fonte respeitado; usuário B recebe 404 no caderno de A; fonte sem vetores avisa e volta à busca após reprocessar

### Sprint 5

API:

- Conversas por caderno nos modos **chat** (direto) e **professor** (passo a passo, terminando com "Pergunta para você:"), com histórico (últimas 10 mensagens)
- `POST /conversations/:id/messages`: busca os trechos (com filtro de fontes), pede ao Gemini uma resposta JSON citada, valida com Zod e guarda só citações de trechos recuperados (marcadores renumerados, inválidos removidos); sem trecho relevante responde "não encontrei" sem chamar o modelo
- Pergunta e resposta gravadas apenas após resposta válida; falha da IA não deixa mensagem órfã
- Prompt com defesa contra injeção: trechos rotulados como dados, tags higienizadas
- Modelo principal `gemini-3.8-flash` com reserva `gemini-3.6-flash` (3 tentativas por modelo em 503; 429 pula para o reserva); mensagens do provedor nunca chegam ao usuário
- Limite de 30 perguntas por usuário a cada 5 minutos
- Testes: 157 na API (citações, cliente do Gemini, rotas do tutor)

Web:

- Página do tutor (`/cadernos/:id/tutor`, botão "Abrir tutor" no caderno): lista de conversas com escolha do modo, conversa com citações expansíveis (marcadores clicáveis mostram o trecho e a página/slide), aviso quando os materiais não cobrem a pergunta, filtro de fontes, Enter envia
- Respostas renderizadas como elementos React (negrito, listas, código), nunca como HTML vindo da IA
- Correção: os marcadores de citação dentro de `<sup>` tinham altura zero (o Tailwind zera o `line-height` do `sup`) e não eram clicáveis; agora são botões com tamanho próprio
- Correção: listas numeradas separadas por linha em branco recomeçavam em 1; agora mantêm a numeração
- Testes: 81 no web (inclui garantia de que HTML vindo da IA não é renderizado)

Verificação de ponta a ponta no JVProject com o Gemini real: respostas corretas e citadas nos dois modos; histórico funcionando; fonte com instruções maliciosas não alterou a resposta; pergunta sem relação respondida em 1 s sem chamar o modelo; usuário B recebe 404 nas conversas de A; com o Gemini sobrecarregado (503 nos dois modelos) a API devolveu erro claro sem gravar nada. Latência observada: 30 s a quase 3 min por resposta (sobrecarga do provedor). No navegador (1440 px e 375 px): citações clicáveis, sem rolagem horizontal e sem erros no console.

### Sprint 6 — Materiais de aprendizagem

- `loadCoverage`: amostra distribuída dos trechos de **todas** as fontes prontas (até ~36 mil caracteres, 400 trechos lidos por fonte), para resumos que cobrem o caderno inteiro e não só o que "parece" com uma pergunta
- Tipos: resumo geral, por tópico (busca semântica), guia de estudos, conceitos-chave, glossário e revisão final; saída em JSON validada com Zod; marcadores `[T#]` do modelo viram referências `[n]` verificadas (trecho realmente enviado) e material sem nenhuma referência verificável não é salvo
- Flashcards: gerar (3–30, tópico opcional), listar, editar, excluir, revisar (autoavaliação fácil/médio/difícil e contagem); cartão sem trecho de origem ou repetido é descartado
- Itens malformados do modelo são descartados um a um (não derrubam o lote)
- Web: seção "Materiais de estudo" no caderno (gerar, ler com fonte clicável, excluir), página `/cadernos/:id/flashcards` (gerar, listar/editar/excluir, modo estudo com virar cartão) e `/flashcards` listando os cadernos

### Sprint 7 — Simulados

- Geração de 3–30 questões (dificuldade fácil/médio/difícil/misto, tópico opcional); questão só entra com 4 alternativas distintas, gabarito 0–3 e trecho de origem; alternativas embaralhadas no servidor (CSPRNG) e gabarito remapeado
- **Correção no backend** (`gradeAttempt`): o gabarito vem do banco com `service_role` (filtrando por `user_id`, depois de confirmar a posse pelo token do usuário); o cliente não envia nota; em branco conta como erro; questão alheia ou repetida → 400
- A leitura do simulado nunca devolve gabarito; o resultado (gabarito + explicação + fonte) só existe depois do envio; histórico de tentativas reabre o resultado
- Web: `/simulados` (gerar + lista com tentativas e melhor nota) e `/simulados/:id` (responder, resultado com certo/errado, explicações, tentativas anteriores, excluir)

### Sprint 8 — Desempenho

- `GET /dashboard`: decks de flashcards, acerto por assunto, evolução das notas, feed de atividades e simulados — tudo derivado dos registros do usuário
- Web: dashboard, histórico, desempenho e simulados usam dados reais; gráfico de evolução em SVG (sem biblioteca extra, com lista para leitores de tela); recomendações calculadas (assuntos < 70% com ao menos 2 respostas)

### Sprint 9 — Testes e segurança

- GitHub Actions (`.github/workflows/ci.yml`): `npm run check` e `npm audit --audit-level=high` em cada PR
- Prazo total de 150 s por chamada ao Gemini (antes podia segurar a requisição por mais de 9 min)
- Rate limit de gerações (15 por 10 min por usuário)
- Auditoria do código e do banco: tipos conferidos contra o JVProject (colunas e permissões por coluna de `quiz_questions`), `npm audit` sem vulnerabilidades
- Migration `20261203115033_lock_quiz_questions` (aplicada no JVProject): `authenticated` perde o UPDATE em `quiz_questions`; questões ficam imutáveis e o dono não consegue alterar o próprio gabarito
- Testes: 202 na API e 98 no web

### Sprint 10 (parcial)

- `apps/web/vercel.json`: rewrite de SPA para `index.html`, cabeçalhos de segurança e cache longo para `/assets`
- Divisão de código por página e chunks separados de `react` e `supabase`

### Capas personalizadas para cadernos

- Migration `20261204163914_notebook_covers.sql`: colunas de capa em `notebooks` (predefinida ou caminhos no Storage, posição X/Y), restrições de consistência e de pasta do dono, bucket público `notebook-covers` (5 MB, JPEG/PNG/WEBP) e políticas de Storage restritas ao prefixo do usuário. Aplicada no JVProject como migration registrada (bucket, colunas, restrições e políticas conferidos no banco).
- API: envio direto em três passos, capa predefinida, posição, remoção e importação de URL (`/covers/import`, com proteção SSRF). Conteúdo conferido por assinatura e dimensões (`utils/image-type.ts`); arquivos antigos e de envios com falha são apagados (`services/notebooks/cover.service.ts`). Excluir o caderno apaga a pasta de capas dele.
- Web: capa nos cards da biblioteca (com placeholder quando não há), banner no caderno, diálogo "Alterar capa" (galeria, envio, link, remover com confirmação), ajuste de enquadramento por arraste, setas ou controles deslizantes, capa já na criação do caderno. Versões reduzidas WEBP geradas no navegador; atualização otimista com reversão em caso de erro.
- Verificado no navegador (desktop, tablet e celular) com API e Storage simulados; falta a verificação com Supabase real depois de aplicar a migration.

## Pendente (próximas sprints)

- Resposta em streaming no tutor (hoje a resposta chega inteira; com o Gemini lento a espera é longa)
- Importação de URL testada só com servidor local (o ambiente em nuvem não tem DNS externo): testar com páginas reais
- Calibrar `RAG_MIN_SIMILARITY` com materiais reais (amostra atual é pequena)
- PDFs escaneados (sem texto) não são suportados: exigiriam OCR
- Fila em memória assume uma única instância da API (ver ARCHITECTURE §5)
- Avatar do perfil (o nome já é editável em Configurações)
- Validar flashcards com o Gemini real (o resto das Sprints 6 a 8 foi validado em 04/12/2026; ver AUDITORIA.md)
- Gerações (resumo, flashcards, simulado) seguram a requisição até ~2,5 min; mover para fila/streaming se isso incomodar
- Sprint 10: SMTP próprio e ensaio da apresentação (deploy e roteiro de demonstração já existem)
- Capas: validar envio, troca e remoção no navegador com o Supabase real; ao excluir a conta, os arquivos de capa (como os de fontes) ficam no Storage

## Problemas conhecidos

- **TypeScript fixado em 6.0.x:** `typescript-eslint` 8.74 aceita TS `< 6.1`. Atualizar para TS 7 só quando houver suporte.
- **Integrações:** Supabase (JVProject) e Gemini configurados.
- **Gemini instável:** em dezembro de 2026 o `gemini-3.8-flash` respondia 503 (sobrecarga) com frequência e o `gemini-3.7-flash` estava sem cota para a chave do projeto; o tutor usa o `gemini-3.6-flash` como reserva. Respostas de 30 s a 2 min.
- **Histórico de migrations:** as 6 primeiras foram aplicadas pelo SQL Editor e não aparecem no histórico do Supabase; a partir de `20261202183046` elas são aplicadas como migrations registradas, com o mesmo nome de arquivo.
- **Node 22.19+:** exigido pelas dependências atuais (`engines` no `package.json`).
- **E-mails do Supabase:** o SMTP padrão do Supabase tem limite baixo de envios por hora (confirmação e redefinição de senha). Para uso real, configurar um SMTP próprio no painel.
- **Bundle do frontend:** páginas divididas por rota; o chunk `react` (react-dom + router) tem ~520 kB (161 kB gzip) e o `supabase` ~220 kB.
- **Hospedagem do frontend:** por ser SPA com rotas no cliente, o servidor de produção precisa redirecionar rotas desconhecidas para `index.html` (já há `apps/web/vercel.json`; para outro host, replicar o rewrite).
- **Autor dos commits:** no ambiente de desenvolvimento em nuvem, o Git está configurado com um autor genérico. Ajustar `git config user.name/user.email` antes de publicar, se necessário.

## Próximas tarefas

Passo a passo completo em **[PROXIMOS-PASSOS.md](PROXIMOS-PASSOS.md)**. Resumo:

1. Preencher o `.env` (Supabase, Gemini e `SUPABASE_SERVICE_ROLE_KEY`) e revogar a chave do Gemini colada no chat
2. Abrir o PR `feat/security-and-ci` → `main` (contém as Sprints 6 a 9)
3. Rodar o roteiro manual de validação das Sprints 6 a 8 e corrigir o que aparecer
4. Sprint 10: SMTP próprio, deploy, dados de demonstração e apresentação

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

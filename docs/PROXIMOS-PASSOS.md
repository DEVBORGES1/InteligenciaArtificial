# Próximos passos — guia para continuar

Estado em 03/12/2026: Sprints 0 a 9 implementadas e Sprint 10 parcial. A branch mais recente é **`feat/security-and-ci`**, que contém todas as anteriores (`feat/study-materials` → `feat/quizzes` → `feat/performance` → `feat/security-and-ci`, a partir da `main`). O que foi feito na madrugada de 03/12 está em [RELATORIO.md](RELATORIO.md).

> **Importante:** as Sprints 6, 7 e 8 foram escritas e testadas com **mocks** (202 testes na API e 98 no web passam), porque o `.env` da máquina onde foram feitas estava sem credenciais. Nunca rodaram contra o Gemini e o Supabase reais. Faça o passo 4 antes de considerar essas sprints prontas.

## 1. Preparar a máquina

```bash
git fetch origin && git checkout feat/security-and-ci && git pull
npm install
```

Node 22.19+ (`node -v`). Commits sem coautoria de IA: confira `git config user.name` / `user.email`.

## 2. Configurar o `.env`

`cp .env.example .env` (o `.env` nunca vai para o Git) e preencha:

| Variável                    | Valor                                                                                                                                                 |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| `SUPABASE_URL`              | `https://jplkljqsuwoobkkozwzt.supabase.co`                                                                                                            |
| `VITE_SUPABASE_URL`         | o mesmo valor                                                                                                                                         |
| `VITE_SUPABASE_ANON_KEY`    | chave **publishable** (Supabase → Project Settings → API Keys)                                                                                        |
| `SUPABASE_SERVICE_ROLE_KEY` | chave **secret** do mesmo painel. **Nova obrigação da Sprint 7**: sem ela, enviar um simulado responde 503. Só no backend, nunca com prefixo `VITE_`. |
| `GEMINI_API_KEY`            | chave **nova** de https://aistudio.google.com/apikey (revogue a que foi colada no chat)                                                               |

## 3. Segurança pendente (fazer primeiro)

1. Revogar a chave do Gemini colada no chat e usar outra só no `.env`.
2. Apagar os usuários de teste `e2e-a@docsense.test` e `e2e-b@docsense.test` (Supabase → Authentication → Users) e conferir o bucket `sources`.
3. Supabase → Authentication → URL Configuration: `Site URL` = `http://localhost:5173` e `http://localhost:5173/**` em Redirect URLs.
4. ~~Impedir que o usuário altere o gabarito do próprio simulado~~ — feito na migration `20261203115033_lock_quiz_questions` (aplicada no JVProject).

## 4. Validar as Sprints 6 a 8 de ponta a ponta (a parte mais importante)

`npm run dev` (API :3333, web :5173). Com 1 caderno e 1 PDF já "Pronta" (as fontes antigas sem índice precisam de **Reprocessar**):

1. **Materiais:** no caderno, painel **Ferramentas** → gerar _Resumo geral_, _Glossário_ e _Resumo por tópico_ (com um tópico que exista no PDF e outro que não exista). Conferir: texto em português, marcadores `[n]` clicáveis mostrando o trecho certo, tópico inexistente dá mensagem clara. Gerações levam de ~20 s a 2,5 min.
2. **Flashcards:** `/flashcards` → **Gerar flashcards** (ou pelo painel Ferramentas do caderno) → gerar 10; estudar (virar com Espaço, avaliar com 1/2/3); na **Lista**, ver origem (fonte e página), editar e excluir. Conferir que não há cartões repetidos ou sem sentido.
3. **Simulado:** `/simulados` → **Criar simulado** com 5 questões; abrir; responder; enviar. Conferir: nota correta, gabarito e explicação só aparecem depois do envio, a posição da alternativa correta varia, o histórico reabre o resultado. No DevTools, a resposta de `GET /quizzes/:id` **não** pode conter `correct`/`explanation`.
4. **Isolamento:** com um segundo usuário, `GET /quizzes/:id` e `GET /attempts/:id` de outro devem dar 404.
5. **Desempenho:** depois de 2 simulados, `/desempenho` mostra o gráfico de evolução, os assuntos e as recomendações; `/historico` e o dashboard mostram as atividades.
6. **Erros:** com `GEMINI_API_KEY` vazia, as gerações devem responder 503 com mensagem amigável (nada de stack ou texto do provedor).

Se algo falhar, os pontos mais prováveis são: (a) a qualidade/formato do JSON do modelo (`apps/api/src/prompts/study.ts` e `quiz.ts`), (b) o embed `quizzes(...quiz_attempts...)`/`quiz_answers(quiz_questions(...))` do PostgREST (`quizzes.repository.ts`, `analytics.repository.ts`), (c) o orçamento de caracteres da cobertura (`COVERAGE_CHAR_BUDGET`).

## 5. Organizar o GitHub

1. Abrir **um** PR `feat/security-and-ci` → `main` (inclui as Sprints 6 a 9; o CI do GitHub Actions roda `npm run check`).
2. Depois do merge: apagar as branches antigas (`feat/study-materials`, `feat/quizzes`, `feat/performance`, `feat/security-and-ci` e as anteriores já contidas na `main`).
3. Novas sprints: `git checkout main && git pull && git checkout -b feat/<nome>`; commits no padrão Conventional Commits.

## 6. Roadmap restante

| Item                      | O que fazer                                                                                                                                                                                                                   |
| ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Validação das Sprints 6–8 | Passo 4 deste guia.                                                                                                                                                                                                           |
| Sprint 10 — SMTP          | Configurar SMTP próprio no Supabase (o padrão limita e-mails por hora).                                                                                                                                                       |
| Sprint 10 — Deploy        | Frontend: `apps/web` na Vercel (já há `vercel.json` com rewrite de SPA); defina `VITE_API_URL` apontando para a API. API: hospedar o Express (Node 22) com as variáveis do `.env` e `CORS_ORIGINS` com o domínio do frontend. |
| Sprint 10 — Demonstração  | Roteiro do PRD §8: criar caderno → PDF → perguntar ao tutor → resumo → flashcards/simulado. Preparar 2–3 materiais bons e ensaiar.                                                                                            |
| Gerações lentas           | Se os ~2,5 min incomodarem: transformar a geração em job assíncrono (status `pending → ready`) ou streaming.                                                                                                                  |
| Melhorias opcionais       | Perfil editável, repetição espaçada nos flashcards, filtro de fontes na geração (a API já aceita `sourceIds`), exportar resumo/simulado em PDF.                                                                               |

## 7. Pontos de atenção

- **Gemini instável:** `gemini-3.8-flash` respondeu 503 com frequência; há reserva `gemini-3.6-flash`. Cada chamada tem prazo total de 150 s.
- **Similaridade mínima da busca:** `RAG_MIN_SIMILARITY=0.6` foi calibrado com poucos textos; ajuste com materiais reais.
- **Migrations:** novas migrations vão em `supabase/migrations/` com o mesmo nome da versão aplicada. Esta madrugada **não** foi aplicada nenhuma migration no banco.
- **Fila de processamento em memória:** uma única instância da API.

# Próximos passos — como continuar em casa

Estado em 02/12/2026: Sprints 0 a 5 implementadas. A branch mais recente é **`feat/ai-tutor`**, que contém todas as anteriores (`feat/rag-engine` → `feat/document-management` → `main`).

## 1. Preparar a máquina

1. Node.js **22.19 ou mais novo** (`node -v`). Com nvm: `nvm install 22 && nvm use`.
2. Baixar a branch mais recente:

   ```bash
   git clone https://github.com/DEVBORGES1/InteligenciaArtificial.git
   cd InteligenciaArtificial
   git checkout feat/ai-tutor
   npm install
   ```

   Se já tiver o repositório: `git fetch origin && git checkout feat/ai-tutor && git pull && npm install`.

3. Conferir o autor dos commits nesta máquina (sem coautoria de IA):

   ```bash
   git config user.name "João Vitor"
   git config user.email "170222043+DEVBORGES1@users.noreply.github.com"
   ```

## 2. Configurar o `.env`

Copie o exemplo e preencha. O arquivo `.env` **nunca** vai para o Git (já está no `.gitignore`).

```bash
cp .env.example .env
```

| Variável                 | Valor                                                                       |
| ------------------------ | --------------------------------------------------------------------------- |
| `SUPABASE_URL`           | `https://jplkljqsuwoobkkozwzt.supabase.co`                                  |
| `VITE_SUPABASE_URL`      | o mesmo valor acima                                                         |
| `VITE_SUPABASE_ANON_KEY` | chave **publishable** do JVProject (Supabase → Project Settings → API Keys) |
| `GEMINI_API_KEY`         | uma chave **nova** do https://aistudio.google.com/apikey (ver item 3)       |

As demais variáveis podem ficar com os valores do exemplo. `SUPABASE_SERVICE_ROLE_KEY` não é usada.

## 3. Tarefas de segurança pendentes (fazer primeiro)

1. **Revogar a chave do Gemini que foi colada no chat** em https://aistudio.google.com/apikey e gerar outra só para o seu `.env`.
2. **Apagar os usuários de teste** `e2e-a@docsense.test` e `e2e-b@docsense.test` no Supabase (Authentication → Users), ou no SQL Editor:

   ```sql
   delete from auth.users where email in ('e2e-a@docsense.test', 'e2e-b@docsense.test');
   ```

   Os cadernos, fontes, conversas e arquivos deles são apagados em cascata, mas confira o bucket `sources` no Storage.

3. **Supabase → Authentication → URL Configuration:** `Site URL` = `http://localhost:5173` e, em Redirect URLs, `http://localhost:5173/**`. Sem isso os links de confirmação de cadastro e de redefinição de senha não voltam para o app.

## 4. Rodar e testar

```bash
npm run dev      # API em http://localhost:3333 e web em http://localhost:5173
npm run check    # formatação, lint, tipos, testes (API e web) e build — rode antes de cada commit
```

Roteiro manual rápido:

1. Criar conta (o Supabase envia o e-mail de confirmação; o SMTP padrão tem limite baixo por hora).
2. Criar um caderno e enviar um PDF, DOCX, PPTX, TXT ou Markdown; aguardar "Pronta".
3. **Importar uma página da web** pelo link — isso não pôde ser testado de ponta a ponta no ambiente em nuvem (sem DNS externo); vale testar em casa com um artigo qualquer.
4. Usar "Buscar nos materiais" e depois "Abrir tutor" (modos Chat e Professor). As respostas do tutor podem levar de 30 s a 2 min quando o Gemini está sobrecarregado.
5. Fontes enviadas antes da Sprint 4 aparecem com "Sem índice de busca": clicar em Reprocessar.

## 5. Organizar o GitHub

1. Abrir **um** Pull Request de `feat/ai-tutor` para `main` (ele já inclui as Sprints 4 e 5): https://github.com/DEVBORGES1/InteligenciaArtificial/compare/main...feat/ai-tutor
2. Depois do merge, em **Settings → General → Default branch**, trocar para `main`.
3. Apagar as branches antigas já contidas na `main`: `chore/project-setup`, `feat/supabase-schema`, `feat/auth-and-notebooks`, `feat/dashboard-design-system`, `feat/document-management`, `feat/rag-engine` e, após o merge, `feat/ai-tutor`.
4. Novas sprints: criar a branch a partir da `main` atualizada (`git checkout main && git pull && git checkout -b feat/<nome>`), commits no padrão Conventional Commits.

## 6. O que vem depois (roadmap)

| Sprint | Tema                       | Ponto de partida no código                                                                                                                                        |
| ------ | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 6      | Materiais de aprendizagem  | Resumos, guias e flashcards gerados com `generateJson` (`services/ai/gemini-chat.ts`) sobre `retrieveChunks`; tabelas `study_materials` e `flashcards` já existem |
| 7      | Simulados                  | Tabelas `quizzes`, `quiz_questions` (gabarito oculto ao usuário), `quiz_attempts`, `quiz_answers` (gravadas pela API); correção sempre no backend                 |
| 8      | Desempenho                 | Indicadores a partir das tentativas; `GET /dashboard` agregado; gráfico de evolução                                                                               |
| 9      | Testes e segurança         | CI com GitHub Actions rodando `npm run check`; revisão de segurança; testes de carga leves                                                                        |
| 10     | Finalização e apresentação | Deploy (SPA redirecionando rotas para `index.html`), SMTP próprio no Supabase, dados de demonstração                                                              |

## 7. Pontos de atenção

- **Gemini instável:** `gemini-3.8-flash` respondeu 503 (sobrecarga) com frequência; o tutor cai para `gemini-3.6-flash`. Se a sua chave tiver cota em outros modelos, ajuste `GEMINI_CHAT_MODEL` / `GEMINI_CHAT_FALLBACK_MODEL`. Para listar os modelos da sua chave: `curl -H "x-goog-api-key: $GEMINI_API_KEY" https://generativelanguage.googleapis.com/v1beta/models`.
- **Similaridade mínima da busca:** `RAG_MIN_SIMILARITY=0.6` foi calibrado com poucos textos; ajuste com materiais reais se a busca trouxer pouco ou muito.
- **Migrations:** as 6 primeiras foram aplicadas pelo SQL Editor; a partir de `20261202183046` elas aparecem no histórico do Supabase. Novas migrations: arquivo em `supabase/migrations/` com o mesmo nome da versão aplicada.
- **Fila de processamento em memória:** uma única instância da API; se o servidor reiniciar no meio, a fonte fica "Falhou" e basta reprocessar.

# Auditoria do código — 04/12/2026

Escopo: API (`apps/api`), frontend (`apps/web`), migrations e banco (JVProject), deploy na Vercel. Método: leitura dirigida das áreas de risco, `npm run check`, `npm audit`, avisos do Supabase (segurança e performance), testes reais contra Gemini e Supabase e consulta ao estado do deploy.

## Resultado em uma linha

Base sólida: isolamento por RLS confirmado em produção, gabarito nunca vai ao cliente, sem dependências vulneráveis. Dois defeitos reais encontrados e **corrigidos**; o que sobra são melhorias e limites do plano gratuito do Gemini.

## Validação ponta a ponta (Gemini e Supabase reais)

Rodada com dois usuários descartáveis (apagados ao final).

| Verificação                                                             | Resultado                                                                                  |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Upload `.md` → processamento → busca semântica                          | OK (fonte `ready`, 1 trecho com embedding, busca retorna o trecho)                         |
| Tutor: pergunta no material                                             | OK, resposta em português com marcadores `[n]`                                             |
| Tutor: pergunta fora do material                                        | OK, "Não encontrei nos seus materiais…", sem citações, `answeredFromSources` falso         |
| Resumo geral (16 s), glossário (30 s), resumo por tópico (23 s)         | OK, texto em português com referências                                                     |
| Simulado de 5 questões (20 s)                                           | OK                                                                                         |
| `GET /quizzes/:id` não vaza `correct`/`explanation`                     | OK (campos: id, position, statement, options, topic, difficulty, references)               |
| Envio do simulado: nota calculada no servidor                           | OK (1/5 = 20%), gabarito e explicação só na resposta do envio                              |
| Isolamento: usuário B em quiz, tentativa, caderno, fonte, conversa de A | 404 em todos; `POST` de simulado no caderno de A também 404                                |
| Dashboard                                                               | OK (assuntos com acertos/erros, evolução da nota)                                          |
| Flashcards                                                              | **Validado** com o Gemini real: 7 cartões únicos, com origem; revisar, editar e excluir OK |
| Erro de cota (429)                                                      | OK: 503 com mensagem amigável, sem texto do provedor                                       |

**Limite importante:** a chave do Gemini está no plano gratuito, com **20 requisições por dia por modelo** (`generate_content_free_tier_requests`, limite 20/dia). O modelo principal e o de reserva (`gemini-3.6-flash`) esgotaram na rodada de testes. Em uso real (ou na apresentação) isso estoura rápido: cada resumo, simulado, flashcards ou pergunta do tutor consome uma requisição. Antes da demonstração, use uma chave com faturamento ativo.

## Defeitos corrigidos

1. **SSRF por IPv6 (alta).** `isPrivateAddress` só reconhecia IPv4 mapeado na forma pontuada. O parser de URL do Node reescreve `http://[::ffff:169.254.169.254]/` como `::ffff:a9fe:a9fe`, que passava na validação e na checagem de conexão, permitindo importar URL apontando para loopback, rede privada ou metadados de nuvem. Agora o IPv6 é expandido e o IPv4 embutido (mapeado, NAT64, 6to4 e compatível) é checado; endereço IPv6 que não pode ser lido é recusado. Testes novos em `apps/api/tests/url-guard.test.ts`.
2. **Resumo por tópico inexistente era salvo (média).** Com poucos trechos no caderno, o filtro de similaridade (0,5) deixava passar trechos de outro assunto e o modelo escrevia "o tópico não está nos materiais", que era salvo como material com citação (e levava até 111 s). O esquema da IA ganhou `topicCovered`; `false` devolve o mesmo 400 claro dos simulados ("Não encontrei … conteúdo sobre esse tópico") e nada é salvo. Teste novo em `apps/api/tests/study.test.ts`.

Também corrigido: `apps/web/index.html` falhava no `prettier --check` (o CI do GitHub quebraria).

## O que está bem

- **Acesso a dados:** o cliente do Supabase age com o token do usuário (RLS); `service_role` só na correção de simulados, sempre com filtro por `user_id`. Caminhos de Storage são recalculados no servidor (nunca vêm do cliente); o bucket impõe 20 MB e tipos permitidos.
- **Gabarito:** `quiz_questions` sem permissão de leitura/UPDATE das colunas sensíveis para `authenticated`; correção no backend; questões imutáveis.
- **Erros:** formato único, sem stack nem texto do provedor; chave do Gemini enviada em cabeçalho (nunca na URL); logs sem corpo, cabeçalho nem query.
- **Entrada:** Zod em todas as rotas, `extra fields` rejeitados, JSON limitado a 1 MB, assinatura do arquivo conferida contra a extensão.
- **Limites:** rate limit global (por IP) e por usuário em busca, tutor e geração; teto de 150 s por chamada ao Gemini.
- **Frontend:** nenhum `dangerouslySetInnerHTML`/`eval`; token só na sessão do Supabase; texto do modelo renderizado como texto (há teste com `<img onerror>`).
- **Dependências:** `npm audit` sem vulnerabilidades. **CI:** `npm run check` + `npm audit`. **Produção:** deploys `READY`, sem erros de runtime nas últimas 24 h, CORS restrito ao domínio do frontend, `GET /api/v1/health` com Supabase e Gemini configurados.

## Recomendações (não aplicadas)

| Prioridade | Item                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Alta       | **Chave Gemini com faturamento** (ou aceitar o limite de 20 req/dia) antes de apresentar. Considere também `GEMINI_CHAT_FALLBACK_MODEL` em outro projeto/chave, pois a cota é por projeto.                                                                                                                                                                                                                                                                                                            |
| Alta       | **Revogar a chave do Gemini colada no chat** e apagar os usuários `e2e-a`/`e2e-b` de teste antigos (passo 3 do PROXIMOS-PASSOS; não foi feito por ser seu).                                                                                                                                                                                                                                                                                                                                           |
| Média      | **CSP no frontend** (`apps/web/vercel.json`). Hoje há `nosniff`, `X-Frame-Options` e `Referrer-Policy`, mas não `Content-Security-Policy` nem `Permissions-Policy`. Proposta: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' https://*.supabase.co <URL da API>; frame-ancestors 'none'; base-uri 'self'`. Não aplicada: precisa de teste no navegador em um deploy de preview (que a Vercel protege com login). |
| Média      | **SMTP próprio** no Supabase e **proteção contra senhas vazadas** (aviso `auth_leaked_password_protection`; Auth → Providers → Email; exige plano Pro).                                                                                                                                                                                                                                                                                                                                               |
| Média      | **Índices de FK compostas** (15 avisos de performance, `(notebook_id, user_id)` etc.). Sem efeito perceptível hoje; vale criar antes de ter muitos dados (exclusão em cascata de cadernos).                                                                                                                                                                                                                                                                                                           |
| Baixa      | Geração assíncrona (`pending → ready`): as gerações seguram a requisição por até 2,5 min. Exige migration e mudança no cliente; não implementada.                                                                                                                                                                                                                                                                                                                                                     |
| Baixa      | Fila de processamento em memória por instância; na Vercel cada requisição mantém a função viva (`waitUntil`, limite de 300 s). Fontes grandes podem estourar e são marcadas `failed` após 6 min (há "Reprocessar").                                                                                                                                                                                                                                                                                   |
| Baixa      | Sem cota por usuário de cadernos/fontes totais; só há limite de 40 fontes novas a cada 10 min.                                                                                                                                                                                                                                                                                                                                                                                                        |
| Baixa      | Faltam testes ponta a ponta no navegador (Playwright); a cobertura atual é de unidade e integração com mocks.                                                                                                                                                                                                                                                                                                                                                                                         |

## Pendências desta rodada

- **Flashcards** foram validados depois que a cota renovou: geração (7 cartões, todos com frente única e origem), revisão, edição, exclusão, simulado por tópico e desempenho.
- **SMTP, revogação de chave e limpeza de usuários antigos:** dependem de credenciais ou decisões suas.

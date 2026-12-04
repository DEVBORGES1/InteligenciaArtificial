# API REST — DOCSENSE AI

Base: `/api/v1` · Formato: JSON · Autenticação: `Authorization: Bearer <supabase access token>` (todas as rotas exceto `/health`)

## Convenções

### Sucesso

```json
{ "data": { ... } }
```

### Erro

```json
{ "error": { "code": "VALIDATION_ERROR", "message": "Dados inválidos.", "details": [ ... ] } }
```

| HTTP | `code`                   | Quando                                          |
| ---- | ------------------------ | ----------------------------------------------- |
| 400  | `BAD_REQUEST`            | JSON malformado ou requisição inválida          |
| 400  | `VALIDATION_ERROR`       | Falha de validação Zod (`details` por campo)    |
| 401  | `UNAUTHORIZED`           | Token ausente/inválido                          |
| 403  | `FORBIDDEN`              | Recurso de outro usuário                        |
| 404  | `NOT_FOUND`              | Rota ou recurso inexistente                     |
| 413  | `PAYLOAD_TOO_LARGE`      | Corpo/arquivo acima do limite                   |
| 415  | `UNSUPPORTED_MEDIA_TYPE` | Formato de arquivo não suportado                |
| 429  | `RATE_LIMITED`           | Limite de requisições excedido                  |
| 503  | `SERVICE_UNAVAILABLE`    | Integração externa indisponível/não configurada |
| 500  | `INTERNAL_ERROR`         | Erro inesperado (detalhes só nos logs)          |

Mensagens de erro são seguras para exibição; stack traces nunca são retornados.

Cabeçalhos de rate limit seguem o draft IETF (`RateLimit`, `RateLimit-Policy`).

## Endpoints

Legenda de status: **✅ implementado** · **⏳ planejado** (sprint indicada)

### Sistema

| Método | Rota      | Status | Descrição                                                                   |
| ------ | --------- | ------ | --------------------------------------------------------------------------- |
| GET    | `/health` | ✅ S0  | Saúde da API e quais integrações estão configuradas (booleans, sem valores) |

Exemplo:

```json
{
  "data": {
    "status": "ok",
    "service": "docsense-api",
    "environment": "development",
    "uptimeSeconds": 12,
    "timestamp": "2026-12-01T12:39:08.157Z",
    "integrations": { "supabase": false, "gemini": false }
  }
}
```

### Cadernos

| Método | Rota             | Status | Descrição                                   |
| ------ | ---------------- | ------ | ------------------------------------------- |
| GET    | `/notebooks`     | ✅ S2  | Cadernos do usuário, mais recentes primeiro |
| POST   | `/notebooks`     | ✅ S2  | Cria (`title` 1–200, `description` ≤ 2000)  |
| GET    | `/notebooks/:id` | ✅ S2  | Detalhe                                     |
| PATCH  | `/notebooks/:id` | ✅ S2  | Atualiza `title` e/ou `description`         |
| DELETE | `/notebooks/:id` | ✅ S2  | Exclui o caderno e tudo dele (204)          |

Regras:

- Campos desconhecidos (ex.: `user_id`) são rejeitados com `VALIDATION_ERROR`; o dono é sempre o usuário do token.
- `description` vazia vira `null`. IDs inválidos respondem 400 sem consultar o banco.
- Caderno inexistente **ou de outro usuário** responde 404 (o RLS impede a leitura; a API não revela se existe).

Exemplo de caderno:

```json
{
  "data": {
    "id": "4d953157-8333-4da1-9997-645df39c8597",
    "title": "Biologia celular",
    "description": "Mitose e meiose",
    "sourceCount": 0,
    "sourceTypes": [],
    "cover": null,
    "lastActivityAt": "2026-12-02T14:30:05.401Z",
    "createdAt": "2026-12-02T14:30:05.401Z",
    "updatedAt": "2026-12-02T14:30:05.401Z"
  }
}
```

### Capas de cadernos

Cada caderno tem uma capa opcional: uma imagem enviada pelo usuário ou uma capa predefinida do DOCSENSE.

| Método | Rota                                              | Descrição                                                                                                                   |
| ------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| POST   | `/notebooks/:id/cover/uploads`                    | Envio direto, passo 1: `{ "contentType": "image/png", "size": 482133 }` → caminhos reservados (201)                         |
| POST   | `/notebooks/:id/cover/uploads/:uploadId/complete` | Envio direto, passo 3: `{ "extension": "png", "positionX": 50, "positionY": 30 }` → caderno com a nova capa                 |
| PUT    | `/notebooks/:id/cover`                            | Capa predefinida: `{ "preset": "aurora", "positionX": 50, "positionY": 50 }` → caderno                                      |
| PATCH  | `/notebooks/:id/cover`                            | Só o enquadramento: `{ "positionX": 20, "positionY": 65 }` → caderno (409 se o caderno não tem capa)                        |
| DELETE | `/notebooks/:id/cover`                            | Remove a capa e apaga os arquivos → caderno                                                                                 |
| POST   | `/covers/import`                                  | `{ "url": "https://…/foto.jpg" }` → bytes da imagem (`image/jpeg`, `image/png` ou `image/webp`), para seguir o envio direto |

Formato de `cover` no caderno (ou `null`):

```json
{ "type": "image", "url": "https://<projeto>.supabase.co/storage/v1/object/public/notebook-covers/<user>/<caderno>/<upload>/original.jpg", "thumbUrl": "…/thumb.webp", "displayUrl": "…/display.webp", "positionX": 50, "positionY": 30 }
{ "type": "preset", "preset": "aurora", "positionX": 50, "positionY": 50 }
```

Regras:

- **Envio direto** (a Vercel recusa corpos acima de 4,5 MB): (1) `POST …/cover/uploads` aceita só `image/jpeg`, `image/png` e `image/webp` (415) até `COVER_MAX_UPLOAD_MB` (413, padrão 5 MB) e reserva `{user_id}/{notebook_id}/{uploadId}/original.{ext}`, `thumb.webp` e `display.webp` no bucket `notebook-covers`; (2) o navegador envia o original e, se conseguir gerá-las, as versões reduzidas (720 px e 1920 px de largura, WEBP); (3) `…/complete` recalcula os caminhos (nunca os recebe do cliente), baixa o original e confere o **conteúdo real** (assinatura e dimensões; a extensão não é confiável). SVG, GIF, arquivos falsos, imagens menores que 200 × 80 px ou maiores que 16 384 px por lado ou 50 MP são recusados (400 ou 415) e os arquivos do envio são apagados. Uma versão reduzida inválida é descartada e o original é usado no lugar dela.
- Depois de salvar uma capa nova (envio ou predefinida) ou remover a capa, a API apaga as pastas de envio antigas do caderno: não sobram arquivos órfãos. Se o banco falhar, os arquivos novos são apagados e a capa anterior continua.
- `positionX` e `positionY` são porcentagens de `object-position` (0–100, padrão 50). A imagem original nunca é recortada.
- Predefinidas: `brasa`, `grafite`, `aurora`, `duna`, `oceano`, `floresta`, `malha`, `nebulosa` (imagens em `apps/web/public/covers`).
- `/covers/import` busca a URL com a mesma proteção contra SSRF da importação de páginas, até 4 MB, e confere o conteúdo antes de devolvê-lo. Não grava nada: o navegador segue o envio direto com esses bytes.
- Trocas de capa têm limite de 30 a cada 10 minutos por usuário (429).
- Caderno inexistente ou de outro usuário responde 404, como nas outras rotas de caderno.

### Fontes

| Método | Rota                                                | Status | Descrição                                                                                                      |
| ------ | --------------------------------------------------- | ------ | -------------------------------------------------------------------------------------------------------------- |
| GET    | `/notebooks/:id/sources`                            | ✅ S3  | Fontes do caderno, mais recentes primeiro                                                                      |
| POST   | `/notebooks/:id/sources`                            | ✅ S3  | Upload `multipart/form-data`, um arquivo no campo `file` (201)                                                 |
| POST   | `/notebooks/:id/sources/url`                        | ✅ S3  | Importa uma página: `{ "url": "https://…", "title"?: "…" }`                                                    |
| POST   | `/notebooks/:id/sources/uploads`                    | ✅ S10 | Envio direto, passo 1: `{ "fileName": "aula.pdf", "size": 1048576 }` → `{ sourceId, path, contentType }` (201) |
| POST   | `/notebooks/:id/sources/uploads/:sourceId/complete` | ✅ S10 | Envio direto, passo 3: `{ "fileName": "aula.pdf" }` → fonte criada (201)                                       |
| GET    | `/sources/:id`                                      | ✅ S3  | Detalhe                                                                                                        |
| PATCH  | `/sources/:id`                                      | ✅ S3  | Renomeia: `{ "title": "…" }`                                                                                   |
| DELETE | `/sources/:id`                                      | ✅ S3  | Exclui a fonte, seus trechos e o arquivo no Storage (204)                                                      |
| POST   | `/sources/:id/reprocess`                            | ✅ S3  | Reprocessa (202); 409 se já estiver em processamento                                                           |

Regras:

- Formatos: PDF, DOCX, PPTX, TXT e Markdown (`.md`/`.markdown`), até `MAX_UPLOAD_SIZE_MB` (20 MB). Extensão, MIME declarado e assinatura do conteúdo precisam concordar: formato não suportado → 415; conteúdo que não bate com a extensão → 400; tamanho → 413.
- URLs: apenas `http`/`https` públicas. Endereços privados, loopback e link-local são recusados na validação **e** na conexão (proteção contra DNS rebinding); cada redirecionamento é revalidado (máx. 5); timeout de 15 s; páginas até 5 MB; só conteúdo textual (HTML, texto, Markdown).
- O processamento é assíncrono: `pending → processing → ready` ou `failed` com `errorMessage` seguro para exibição. O cliente consulta a lista até não haver fontes em andamento.
- Limite de 40 fontes novas por usuário a cada 10 minutos (429), contado também nas rotas de envio direto.
- **Envio direto ao Storage** (usado pelo frontend; necessário na Vercel, que recusa corpos acima de 4,5 MB): (1) `POST …/uploads` valida extensão (415) e tamanho (413) e reserva o caminho `{user_id}/{notebook_id}/{source_id}/file.{ext}`; (2) o navegador envia o arquivo para esse caminho no bucket `sources` com a sessão do usuário, usando o `contentType` devolvido (o bucket só aceita os tipos canônicos, e o navegador pode não informar nenhum, como `.md` no Windows); (3) `POST …/uploads/:sourceId/complete` recalcula o caminho (nunca o recebe do cliente), baixa o objeto e confere a assinatura do conteúdo. Objeto ausente → 400; conteúdo que não bate com a extensão → 400 e o objeto é apagado; fonte já registrada → 409.
- O upload `multipart` continua disponível, mas na Vercel só aceita arquivos de até ~4 MB.
- Um envio abandonado entre os passos 2 e 3 deixa o arquivo no Storage sem fonte associada (aceito no MVP).

Exemplo de fonte:

```json
{
  "data": {
    "id": "6e2c96c2-0e65-4c79-a16b-44d22618b772",
    "notebookId": "af171343-0661-4757-9319-7ecc21e8bcb5",
    "title": "Mitose.pdf",
    "type": "pdf",
    "status": "ready",
    "originalUrl": null,
    "mimeType": "application/pdf",
    "sizeBytes": 944,
    "pageCount": 2,
    "chunkCount": 2,
    "embeddedCount": 2,
    "errorMessage": null,
    "processedAt": "2026-12-02T14:57:10.112Z",
    "createdAt": "2026-12-02T14:57:08.903Z",
    "updatedAt": "2026-12-02T14:57:10.115Z"
  }
}
```

### Busca semântica

| Método | Rota                    | Status | Descrição                                   |
| ------ | ----------------------- | ------ | ------------------------------------------- |
| POST   | `/notebooks/:id/search` | ✅ S4  | Trechos mais relevantes do caderno (com IA) |

Corpo: `{ "query": "…" (2–1000), "sourceIds"?: [uuid…] (só fontes do caderno), "limit"?: 1–20 }`. Resultados com similaridade abaixo de `RAG_MIN_SIMILARITY` não são devolvidos. Fontes sem embeddings (processadas antes da Sprint 4) não aparecem até serem reprocessadas; `embeddedCount < chunkCount` na fonte indica isso. Limite de 60 buscas por usuário a cada 5 minutos. Sem `GEMINI_API_KEY`, responde 503.

```json
{
  "data": {
    "query": "quais são as fases da mitose?",
    "results": [
      {
        "chunkId": "…",
        "sourceId": "…",
        "sourceTitle": "Mitose.pdf",
        "sourceType": "pdf",
        "chunkIndex": 0,
        "content": "Pagina 1: a mitose divide a celula em duas celulas filhas.",
        "pageNumber": 1,
        "slideNumber": null,
        "similarity": 0.682
      }
    ]
  }
}
```

### Conversas

| Método | Rota                           | Status | Descrição                                                   |
| ------ | ------------------------------ | ------ | ----------------------------------------------------------- |
| GET    | `/notebooks/:id/conversations` | ✅ S5  | Conversas do caderno, mais recentes primeiro                |
| POST   | `/notebooks/:id/conversations` | ✅ S5  | Cria: `{ "mode": "chat" \| "teacher" }` (201)               |
| GET    | `/conversations/:id/messages`  | ✅ S5  | Histórico com as citações de cada resposta                  |
| POST   | `/conversations/:id/messages`  | ✅ S5  | Pergunta: `{ "content": "…", "sourceIds"?: [uuid…] }` (201) |
| PATCH  | `/conversations/:id`           | ✅ S5  | Renomeia: `{ "title": "…" }`                                |
| DELETE | `/conversations/:id`           | ✅ S5  | Exclui a conversa e as mensagens (204)                      |

Regras do tutor:

- A resposta usa **só** os trechos recuperados do caderno (busca da Sprint 4, com o filtro de fontes opcional). Sem trecho relevante, o tutor responde que os materiais não cobrem o assunto, **sem chamar o modelo**, e `answeredFromSources` vem `false`.
- O modelo devolve JSON (`answer`, `citations`, `answeredFromSources`) validado com Zod. Marcadores `[T3]` viram `[1]`, `[2]`… na ordem em que aparecem; marcadores que não apontam para trechos recuperados são removidos.
- Pergunta e resposta só são gravadas depois de uma resposta válida: se a IA falhar (503), nada é salvo e a pergunta pode ser reenviada.
- A primeira pergunta vira o título da conversa. As últimas 10 mensagens vão como histórico; os trechos vão só com a pergunta nova.
- Limite de 30 perguntas por usuário a cada 5 minutos. As respostas podem levar mais de um minuto quando o Gemini está sobrecarregado.

`POST /conversations/:id/messages` responde `{ "data": { "conversation": {…}, "question": {…}, "answer": {…} } }`, e cada resposta tem:

```json
{
  "id": "…",
  "role": "assistant",
  "content": "Na metáfase, os cromossomos se alinham no plano equatorial da célula [1].",
  "answeredFromSources": true,
  "citations": [
    {
      "index": 1,
      "chunkId": "…",
      "sourceId": "…",
      "sourceTitle": "biologia.md",
      "quote": "A mitose é o processo…",
      "pageNumber": null,
      "slideNumber": null
    }
  ],
  "createdAt": "2026-12-02T19:30:00.000Z"
}
```

### Materiais de estudo

| Método | Rota                       | Status | Descrição                                                                                                                                   |
| ------ | -------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- |
| GET    | `/notebooks/:id/materials` | ✅ S6  | Materiais do caderno, mais recentes primeiro                                                                                                |
| POST   | `/notebooks/:id/materials` | ✅ S6  | Gera (201): `{ "type": "summary" \| "topic_summary" \| "study_guide" \| "key_concepts" \| "glossary" \| "review", "topic"?, "sourceIds"? }` |
| GET    | `/materials/:id`           | ✅ S6  | Detalhe                                                                                                                                     |
| DELETE | `/materials/:id`           | ✅ S6  | Exclui (204)                                                                                                                                |

Regras:

- `topic` é obrigatório em `topic_summary` (busca semântica pelo tópico); os demais tipos usam uma **amostra distribuída** dos trechos de todo o caderno (ou das `sourceIds` escolhidas, que devem estar `ready`).
- O conteúdo é `{ sections: [{ heading, text, references: [n] }], references: [{ index, sourceId, sourceTitle, pageNumber, slideNumber, quote }] }`. Os marcadores `[n]` do texto só existem se apontarem para um trecho realmente enviado ao modelo; um material sem nenhuma referência verificável não é salvo (503).
- Limite compartilhado de gerações: 15 por usuário a cada 10 minutos (429).

### Flashcards

| Método | Rota                                 | Status | Descrição                                                             |
| ------ | ------------------------------------ | ------ | --------------------------------------------------------------------- |
| POST   | `/notebooks/:id/flashcards/generate` | ✅ S6  | `{ "count"?: 3–30 (10), "topic"?, "sourceIds"? }` (201, lista criada) |
| GET    | `/notebooks/:id/flashcards`          | ✅ S6  | Cartões do caderno                                                    |
| PATCH  | `/flashcards/:id`                    | ✅ S6  | Edita `front`, `back` e/ou `difficulty`                               |
| POST   | `/flashcards/:id/review`             | ✅ S6  | Registra uma revisão; `{ "rating"?: "easy" \| "medium" \| "hard" }`   |
| DELETE | `/flashcards/:id`                    | ✅ S6  | Exclui (204)                                                          |

Cartões que o modelo não consegue ancorar em um trecho enviado, ou repetidos, são descartados; cada cartão guarda a origem (fonte e página/slide).

### Simulados

| Método | Rota                     | Status | Descrição                                                                                               |
| ------ | ------------------------ | ------ | ------------------------------------------------------------------------------------------------------- |
| POST   | `/notebooks/:id/quizzes` | ✅ S7  | Gera (201): `{ "count"?: 3–30 (10), "difficulty"?: easy\|medium\|hard\|mixed, "topic"?, "sourceIds"? }` |
| GET    | `/quizzes`               | ✅ S7  | Simulados do usuário com `attemptCount` e `bestScore` (0–100)                                           |
| GET    | `/quizzes/:id`           | ✅ S7  | `{ quiz, questions }` **sem gabarito**                                                                  |
| DELETE | `/quizzes/:id`           | ✅ S7  | Exclui (204)                                                                                            |
| POST   | `/quizzes/:id/attempts`  | ✅ S7  | Envia `{ "answers": [{ "questionId", "selectedOption": 0–3 \| null }] }`; **corrige no backend** (201)  |
| GET    | `/quizzes/:id/attempts`  | ✅ S7  | Tentativas enviadas                                                                                     |
| GET    | `/attempts/:id`          | ✅ S7  | Resultado com gabarito e explicações (só existe depois do envio)                                        |

Regras:

- Questões inválidas (menos/mais de 4 alternativas, alternativas repetidas, gabarito fora de 0–3, sem trecho de origem) são descartadas; a ordem das alternativas é embaralhada no servidor.
- Gabarito (`correct_option`) e explicação não são legíveis pelo papel `authenticated` (permissão por coluna), e as questões não podem ser alteradas por ele (sem UPDATE em `quiz_questions`). A API os lê com `service_role`, **sempre filtrando por `user_id`** e depois de confirmar com o token do usuário que o simulado é dele. Tentativas e respostas só são gravadas pela API.
- O cliente nunca envia nota: campos extras (ex.: `score`) são rejeitados. Questão em branco conta como erro; questão de outro simulado ou repetida → 400.
- Requer `SUPABASE_SERVICE_ROLE_KEY` no servidor (sem ela, o envio responde 503).

### Dashboard e desempenho

| Método | Rota         | Status | Descrição                                                                                                 |
| ------ | ------------ | ------ | --------------------------------------------------------------------------------------------------------- |
| GET    | `/dashboard` | ✅ S8  | `{ flashcardDecks, topics, evolution, activities, quizzes }` calculados a partir dos registros do usuário |

- `topics`: acertos por assunto (campo `topic` da questão) e caderno; `evolution`: nota de cada simulado enviado em ordem cronológica (até 30); `activities`: feed recente (fontes, materiais, conversas, flashcards, simulados).
- Os indicadores do frontend (simulados feitos, questões respondidas, taxa de acerto, recomendações) são derivados desses dados; nada é digitado à mão.

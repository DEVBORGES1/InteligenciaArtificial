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

### Dashboard

| Método | Rota         | Status                                                                       |
| ------ | ------------ | ---------------------------------------------------------------------------- |
| GET    | `/dashboard` | ⏳ S8 (por ora os indicadores são calculados no frontend a partir dos dados) |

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
    "lastActivityAt": "2026-12-02T14:30:05.401Z",
    "createdAt": "2026-12-02T14:30:05.401Z",
    "updatedAt": "2026-12-02T14:30:05.401Z"
  }
}
```

### Fontes

| Método | Rota                         | Status            |
| ------ | ---------------------------- | ----------------- |
| GET    | `/notebooks/:id/sources`     | ⏳ S3             |
| POST   | `/notebooks/:id/sources`     | ⏳ S3 (multipart) |
| POST   | `/notebooks/:id/sources/url` | ⏳ S3             |
| GET    | `/sources/:id`               | ⏳ S3             |
| PATCH  | `/sources/:id`               | ⏳ S3             |
| DELETE | `/sources/:id`               | ⏳ S3             |
| POST   | `/sources/:id/reprocess`     | ⏳ S3             |

### Conversas

| Método | Rota                           | Status |
| ------ | ------------------------------ | ------ |
| GET    | `/notebooks/:id/conversations` | ⏳ S5  |
| POST   | `/notebooks/:id/conversations` | ⏳ S5  |
| GET    | `/conversations/:id/messages`  | ⏳ S5  |
| POST   | `/conversations/:id/messages`  | ⏳ S5  |
| DELETE | `/conversations/:id`           | ⏳ S5  |

### Materiais de estudo

| Método | Rota                          | Status |
| ------ | ----------------------------- | ------ |
| POST   | `/notebooks/:id/summaries`    | ⏳ S6  |
| POST   | `/notebooks/:id/study-guides` | ⏳ S6  |

### Flashcards

| Método | Rota                                 | Status |
| ------ | ------------------------------------ | ------ |
| POST   | `/notebooks/:id/flashcards/generate` | ⏳ S6  |
| GET    | `/notebooks/:id/flashcards`          | ⏳ S6  |
| PATCH  | `/flashcards/:id`                    | ⏳ S6  |
| DELETE | `/flashcards/:id`                    | ⏳ S6  |

### Simulados

| Método | Rota                              | Status                      |
| ------ | --------------------------------- | --------------------------- |
| POST   | `/notebooks/:id/quizzes/generate` | ⏳ S7                       |
| GET    | `/notebooks/:id/quizzes`          | ⏳ S7                       |
| GET    | `/quizzes/:id`                    | ⏳ S7 (sem gabarito)        |
| POST   | `/quizzes/:id/attempts`           | ⏳ S7                       |
| POST   | `/attempts/:id/submit`            | ⏳ S7 (correção no backend) |
| GET    | `/attempts/:id/result`            | ⏳ S7                       |

### Desempenho

| Método | Rota                         | Status |
| ------ | ---------------------------- | ------ |
| GET    | `/analytics/overview`        | ⏳ S8  |
| GET    | `/analytics/notebooks/:id`   | ⏳ S8  |
| GET    | `/analytics/recommendations` | ⏳ S8  |

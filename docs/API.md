# API REST — DOCSENSE AI

Base: `/api/v1` · Formato: JSON · Autenticação (a partir da Sprint 2): `Authorization: Bearer <supabase access token>`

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

| Método | Rota         | Status |
| ------ | ------------ | ------ |
| GET    | `/dashboard` | ⏳ S2  |

### Cadernos

| Método | Rota             | Status |
| ------ | ---------------- | ------ |
| GET    | `/notebooks`     | ⏳ S2  |
| POST   | `/notebooks`     | ⏳ S2  |
| GET    | `/notebooks/:id` | ⏳ S2  |
| PATCH  | `/notebooks/:id` | ⏳ S2  |
| DELETE | `/notebooks/:id` | ⏳ S2  |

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

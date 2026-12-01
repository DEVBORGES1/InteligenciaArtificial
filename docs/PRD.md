# PRD — DOCSENSE AI

## 1. Visão

**DOCSENSE AI** é uma plataforma web de aprendizagem que transforma materiais de estudo em conhecimento utilizável. Inspirada em conceitos de ferramentas de "caderno com IA", ela permite que o estudante aprenda, pratique e avalie sua compreensão a partir das **próprias fontes**.

**Slogan:** Transforme seus materiais em conhecimento.

## 2. Público-alvo

- Estudantes universitários e de cursos técnicos
- Candidatos a concursos
- Autodidatas
- Professores

## 3. Problema

Estudantes acumulam PDFs, slides e links, mas têm dificuldade para extrair, revisar e testar o conhecimento contido neles. Ferramentas de IA genéricas respondem sem se basear nos materiais do aluno e inventam referências.

## 4. Proposta de valor

1. Conversar com os próprios materiais, com **citações verificáveis** (página, slide ou URL).
2. Receber explicações didáticas (chat livre) ou ensino progressivo (modo professor).
3. Gerar resumos, guias de estudo, flashcards e simulados fundamentados nas fontes.
4. Acompanhar desempenho com métricas calculadas a partir de tentativas reais.

## 5. Decisões de produto (fixas)

| Característica    | Decisão                                      |
| ----------------- | -------------------------------------------- |
| Aplicação         | Web                                          |
| Organização       | Dashboard centralizado, conteúdo em cadernos |
| Fontes            | PDF, DOCX, PPTX, TXT, Markdown e URLs        |
| Tutor             | Chat livre + modo professor                  |
| IA                | Google Gemini                                |
| Banco             | Supabase PostgreSQL + pgvector               |
| Armazenamento     | Supabase Storage (privado)                   |
| Autenticação      | Supabase Auth                                |
| Arquitetura       | Monólito modular, API REST, TypeScript       |
| RAG               | Implementação própria                        |
| Identidade visual | Dark futurista, preto e vermelho             |

## 6. Funcionalidades

| #   | Funcionalidade           | Resumo                                                                                     | Sprint |
| --- | ------------------------ | ------------------------------------------------------------------------------------------ | ------ |
| 1   | Cadernos                 | CRUD, contagem de fontes, atividade recente                                                | 2      |
| 2   | Fontes                   | Upload/URL, status `pending → processing → ready / failed`, renomear, excluir, reprocessar | 3      |
| 3   | Processamento documental | Extração com metadados de origem, chunking, embeddings                                     | 3–4    |
| 4   | Motor RAG                | Busca vetorial filtrada por usuário, caderno e fontes selecionadas                         | 4      |
| 5   | Tutor                    | Chat livre e modo professor, histórico, citações validadas                                 | 5      |
| 6   | Resumos e guias          | Resumo geral/por tópico, guia de estudos, termos, revisão final                            | 6      |
| 7   | Flashcards               | Geração, frente/verso, dificuldade, revisão, edição e exclusão                             | 6      |
| 8   | Simulados                | Múltipla escolha, dificuldade, correção no backend, gabarito pós-envio, histórico          | 7      |
| 9   | Desempenho               | Taxa de acerto, médias, assuntos com mais erros, recomendações                             | 8      |

## 7. Fora do escopo do MVP

- OCR de documentos escaneados
- Aplicativo mobile nativo
- Colaboração/compartilhamento de cadernos entre usuários
- Pagamentos e planos

## 8. Metas de entrega

**Meta A — MVP acadêmico** (primeira entrega): Sprints 0–5 e partes essenciais das Sprints 6 e 7.

Fluxo de demonstração que deve ser estável:

1. Criar ou acessar um caderno
2. Adicionar um PDF
3. Aguardar o processamento
4. Perguntar ao tutor
5. Ver a resposta com referência
6. Gerar um resumo
7. Criar flashcards ou um pequeno simulado

**Meta B — evolução:** Sprints 6–10 completas.

## 9. Requisitos não funcionais

- Isolamento total de dados entre usuários (RLS + validação de propriedade no backend)
- Nenhuma chave secreta no frontend
- Saídas do modelo validadas com Zod; nenhuma citação ou métrica inventada
- Proteção contra SSRF na importação de URLs e contra prompt injection vindo dos documentos
- Rate limiting e limites de upload
- Interface responsiva, dark mode por padrão, feedback de carregamento e erros

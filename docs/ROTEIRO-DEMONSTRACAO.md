# Roteiro de demonstração — DOCSENSE AI

Duração alvo: 8 a 10 minutos. Fluxo da Meta A do [PRD](PRD.md) §8, mais simulado e desempenho.

## Antes de começar (30 min antes)

1. Abra o app em produção (ou `npm run dev` em `http://localhost:5173`) e confira que `GET /api/v1/health` mostra `supabase: true` e `gemini: true`.
2. Crie a conta de demonstração e entre. Confirme o e-mail antes.
3. **Prepare o caderno com antecedência**, porque o Gemini é lento e instável:
   - Crie o caderno "Biologia celular".
   - Envie 1 PDF bom (5 a 20 páginas, texto selecionável, não escaneado) e espere o status **Pronta**.
   - Gere antes o _Resumo geral_ (leva ~2 min) e o _Glossário_, para a demonstração só abri-los.
4. Escolha uma pergunta que a resposta esteja claramente no PDF, e teste-a uma vez.
5. Deixe uma segunda aba com um PDF novo, pronto para enviar ao vivo.

## Roteiro

| #   | Tempo | O que fazer                                                                                                             | O que dizer                                                                                           |
| --- | ----- | ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| 1   | 1 min | Entrar e mostrar o dashboard                                                                                            | "Cada usuário só vê os próprios dados: isolamento por RLS no banco e validação no backend."           |
| 2   | 1 min | Abrir o caderno e enviar o PDF novo. Mostrar o status mudar de _pendente_ para _processando_ e _Pronta_                 | "O arquivo vai direto ao Storage e é dividido em trechos com embeddings, para busca por significado." |
| 3   | 2 min | Ir ao Tutor. Fazer a pergunta preparada. Clicar em um marcador `[n]` da resposta                                        | "A resposta usa só o conteúdo dos documentos e cita o trecho e a página de onde veio."                |
| 4   | 1 min | Fazer uma pergunta que **não** está no PDF                                                                              | "Se os materiais não sustentam a resposta, o tutor diz isso em vez de inventar."                      |
| 5   | 1 min | Abrir _Resumo geral_ e _Glossário_ já gerados. Clicar em uma referência                                                 | "Cada afirmação tem referência numerada para o trecho original."                                      |
| 6   | 1 min | Abrir _Flashcards_, mostrar a origem (fonte e página), virar um cartão e avaliar                                        | "Os cartões saem do material e guardam de onde vieram."                                               |
| 7   | 2 min | Gerar um simulado de 5 questões **antes da reunião** e abri-lo. Responder, enviar e mostrar nota, gabarito e explicação | "Gabarito e explicação só chegam depois do envio. Nem a API entrega antes."                           |
| 8   | 1 min | Abrir _Desempenho_: evolução, assuntos fracos e recomendações                                                           | "As recomendações vêm das notas por assunto, não do modelo."                                          |

## Se algo falhar ao vivo

- **503 "A IA está indisponível":** é o Gemini sobrecarregado. Espere 1 minuto e tente de novo, ou abra o material já gerado. Não repita mais de 2 vezes.
- **Geração demora mais de 2 min:** diga que o prazo por chamada é de 150 s e passe ao próximo passo; volte depois.
- **Fonte em _Falhou_:** use _Reprocessar_. Se o PDF for escaneado, troque por outro com texto.
- **Resposta sem referência:** reformule a pergunta usando termos do próprio PDF.

## Perguntas prováveis

- _Como evita que o modelo invente?_ Só usa trechos recuperados; saídas validadas com Zod; citação sem trecho real é descartada.
- _E se o documento tiver instruções maliciosas?_ Trechos são tratados como dados, não como ordens.
- _Importar URL é seguro?_ Endereços privados e loopback são recusados, inclusive após redirecionamentos.
- _Dados de um usuário vazam para outro?_ Não: RLS no banco, 404 para recurso alheio. Foi testado com dois usuários.
- _Próximos passos?_ SMTP próprio, geração assíncrona para materiais longos, repetição espaçada nos flashcards.

-- Questões de simulado são imutáveis depois de geradas: o usuário não pode
-- alterar o gabarito, a explicação nem as alternativas das próprias questões.
-- A API só insere (token do usuário) e lê o gabarito com service_role.
revoke update on table public.quiz_questions from authenticated;

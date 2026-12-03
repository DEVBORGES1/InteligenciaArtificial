import { AppError } from '../../utils/app-error.js';

export interface AnswerKeyEntry {
  id: string;
  correctOption: number;
}

export interface GradedAnswer {
  questionId: string;
  selectedOption: number | null;
  isCorrect: boolean;
}

export interface Grade {
  score: number;
  total: number;
  /** 0–100, one decimal. */
  percentage: number;
  answers: GradedAnswer[];
}

/**
 * Grades an attempt against the answer key. The key comes from the database,
 * never from the client. Unanswered questions count as wrong; answers for
 * questions outside the quiz or sent twice are rejected.
 */
export function gradeAttempt(
  key: AnswerKeyEntry[],
  submitted: { questionId: string; selectedOption: number | null }[],
): Grade {
  const correctById = new Map(key.map((entry) => [entry.id, entry.correctOption]));
  const given = new Map<string, number | null>();
  for (const answer of submitted) {
    if (!correctById.has(answer.questionId)) {
      throw AppError.badRequest('Resposta para uma questão que não pertence a este simulado.');
    }
    if (given.has(answer.questionId)) {
      throw AppError.badRequest('Questão respondida mais de uma vez.');
    }
    given.set(answer.questionId, answer.selectedOption);
  }

  const answers = key.map((entry): GradedAnswer => {
    const selectedOption = given.get(entry.id) ?? null;
    return {
      questionId: entry.id,
      selectedOption,
      isCorrect: selectedOption !== null && selectedOption === entry.correctOption,
    };
  });
  const score = answers.filter((answer) => answer.isCorrect).length;
  const total = key.length;
  return {
    score,
    total,
    percentage: total === 0 ? 0 : Math.round((score / total) * 1000) / 10,
    answers,
  };
}

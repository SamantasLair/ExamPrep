import { isAnswerCorrect } from './scoring';
import type { Question } from './types';

export type DiscriminationStatus = 'excellent' | 'good' | 'marginal' | 'poor';
export type DifficultyStatus = 'too_easy' | 'too_hard' | 'ideal';

export interface CttItemResult {
  question_id: string;
  p_score: number;
  d_score: number;
  d_status: DiscriminationStatus;
  correct_count: number;
  total_count: number;
}

export function getDiscriminationStatus(d: number): DiscriminationStatus {
  if (d >= 0.4) return 'excellent';
  if (d >= 0.3) return 'good';
  if (d >= 0.2) return 'marginal';
  return 'poor';
}

export function getDifficultyStatus(p: number): DifficultyStatus {
  if (p < 0.3) return 'too_hard';
  if (p > 0.8) return 'too_easy';
  return 'ideal';
}

export interface AttemptLike {
  score?: number;
  responses?: Record<string, string>;
  status?: string;
  test_id?: string;
}

export interface QuestionLike {
  id: string | number;
  correctAnswer: string;
  type?: 'MCQ' | 'ESSAY' | 'MULTI' | 'MATCHING' | 'FILL_BLANK';
  body?: unknown[];
}

/**
 * Calculates Classical Test Theory (CTT) Item Difficulty (p) and Item Discrimination (D).
 *
 * 1. Difficulty: p = correct / N_reached
 *    where N_reached is count of attempts reaching qId (a.responses && a.responses[qId] !== undefined).
 * 2. Item Discrimination: D = p_upper - p_lower
 *    - Sort finished attempts by total score descending.
 *    - Split top 27% (N_U = max(1, round(N * 0.27))) and bottom 27% (N_L).
 *    - Calculate p_U = correct_U / N_U and p_L = correct_L / N_L for attempts reaching qId.
 *    - D = Number((p_U - p_L).toFixed(2)).
 *    - d_status: D >= 0.4 => 'excellent', D >= 0.3 => 'good', D >= 0.2 => 'marginal', else 'poor'.
 */
export function calculateClassicalItemStats(
  questions: QuestionLike[],
  finishedAttempts: AttemptLike[]
): CttItemResult[] {
  if (finishedAttempts.length === 0) {
    return [];
  }

  const sortedAttempts = [...finishedAttempts].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  const N = sortedAttempts.length;
  const nU = Math.max(1, Math.round(N * 0.27));
  const nL = nU;

  const upperAttempts = sortedAttempts.slice(0, nU);
  const lowerAttempts = sortedAttempts.slice(Math.max(0, N - nL));

  return questions.map((q) => {
    const qId = String(q.id);
    const reachedAttempts = finishedAttempts.filter(
      (a) => a.responses && a.responses[qId] !== undefined
    );
    const nReached = reachedAttempts.length;
    const correct = reachedAttempts.filter(
      (a) => a.responses && isAnswerCorrect(q as unknown as Question, a.responses[qId])
    ).length;
    const pScore = nReached > 0 ? Number((correct / nReached).toFixed(2)) : 0;

    const correctU = upperAttempts.filter(
      (a) => a.responses && isAnswerCorrect(q as unknown as Question, a.responses[qId])
    ).length;
    const correctL = lowerAttempts.filter(
      (a) => a.responses && isAnswerCorrect(q as unknown as Question, a.responses[qId])
    ).length;

    const pU = correctU / nU;
    const pL = correctL / nL;
    const dScore = Number((pU - pL).toFixed(2));
    const dStatus = getDiscriminationStatus(dScore);

    return {
      question_id: qId,
      p_score: pScore,
      d_score: dScore,
      d_status: dStatus,
      correct_count: correct,
      total_count: nReached
    };
  });
}

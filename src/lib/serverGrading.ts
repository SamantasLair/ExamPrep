import 'server-only';

import { parseMarkdown } from '@/lib/parser';
import { calculateExamScore, isAnswerCorrect } from '@/lib/scoring';
import type { Question } from '@/lib/types';

export interface ServerGradableTest {
  raw_markdown?: string | null;
  passing_grade?: number | string | null;
  enable_tip_penalty?: boolean | null;
  penalty_theory_config?: string | null;
  penalty_practice_config?: string | null;
}

export interface GradeExamSubmissionInput {
  test: ServerGradableTest;
  answers?: Record<string | number, unknown> | null;
  tipsUsed?: Record<string | number, number[]> | null;
}

export interface QuestionGradeBreakdown {
  questionId: string;
  isCorrect: boolean;
  isBlank: boolean;
}

export interface GradeExamSubmissionResult {
  score: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  totalQuestions: number;
  kkm: number;
  passed: boolean;
  breakdown: QuestionGradeBreakdown[];
}

function isAnswerBlank(userAnswer: unknown): boolean {
  if (userAnswer === undefined || userAnswer === null) return true;
  if (typeof userAnswer === 'string') return userAnswer.trim() === '';
  if (Array.isArray(userAnswer)) return userAnswer.length === 0;
  if (typeof userAnswer === 'object') return Object.keys(userAnswer).length === 0;
  return false;
}

/**
 * Authoritatively grades an exam submission on the server by parsing the test's
 * canonical Markdown and delegating scoring to `calculateExamScore` and `isAnswerCorrect`.
 */
export function gradeExamSubmission({
  test,
  answers,
  tipsUsed,
}: GradeExamSubmissionInput): GradeExamSubmissionResult {
  const normalizedAnswers = answers ?? {};
  const questions: Question[] = parseMarkdown(test.raw_markdown ?? '');

  const score = calculateExamScore(questions, normalizedAnswers, {
    enableTipPenalty: Boolean(test.enable_tip_penalty),
    tipsUsed: tipsUsed ?? undefined,
    penaltyTheoryConfig: test.penalty_theory_config ?? undefined,
    penaltyPracticeConfig: test.penalty_practice_config ?? undefined,
  });

  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  const breakdown: QuestionGradeBreakdown[] = questions.map((question) => {
    const userAnswer = normalizedAnswers[question.id];
    const isBlank = isAnswerBlank(userAnswer);
    const isCorrect = !isBlank && isAnswerCorrect(question, userAnswer);

    if (isBlank) {
      blankCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }

    return {
      questionId: String(question.id),
      isCorrect,
      isBlank,
    };
  });

  const parsedKkm = Number(test.passing_grade ?? 70);
  const kkm = Number.isFinite(parsedKkm) ? parsedKkm : 70;
  const passed = score >= kkm;

  return {
    score,
    correctCount,
    wrongCount,
    blankCount,
    totalQuestions: questions.length,
    kkm,
    passed,
    breakdown,
  };
}

import type { Question } from './types';
import { getPenaltyForTip } from './parser';

/**
 * Evaluates whether a given user answer matches the question's expected answer.
 * Supports MCQ, MULTI, FILL_BLANK, MATCHING, and ESSAY.
 */
export function isAnswerCorrect(question: Question, userAnswer: unknown): boolean {
  if (userAnswer === undefined || userAnswer === null) return false;
  if (question.correctAnswer === undefined || question.correctAnswer === null) return false;

  switch (question.type) {
    case 'MCQ': {
      return String(userAnswer).trim().toUpperCase() === String(question.correctAnswer).trim().toUpperCase();
    }
    case 'MULTI': {
      const userArr = Array.isArray(userAnswer)
        ? userAnswer
        : typeof userAnswer === 'string'
        ? userAnswer.split(',').map(s => s.trim())
        : [userAnswer];
      const correctArr = Array.isArray(question.correctAnswer)
        ? question.correctAnswer
        : typeof question.correctAnswer === 'string'
        ? question.correctAnswer.split(',').map(s => s.trim())
        : [question.correctAnswer];
      const norm = (arr: unknown[]) =>
        arr
          .map(x => String(x ?? '').trim().toUpperCase())
          .filter(Boolean)
          .sort()
          .join(',');
      return norm(userArr) === norm(correctArr);
    }
    case 'FILL_BLANK': {
      const userStr = String(userAnswer).trim().toUpperCase();
      if (Array.isArray(question.correctAnswer)) {
        return (question.correctAnswer as unknown[]).some(ans => String(ans).trim().toUpperCase() === userStr);
      }
      return userStr === String(question.correctAnswer).trim().toUpperCase();
    }
    case 'MATCHING': {
      if (typeof userAnswer === 'object' && typeof question.correctAnswer === 'object' && userAnswer !== null && question.correctAnswer !== null) {
        const isArrA = Array.isArray(userAnswer);
        const isArrB = Array.isArray(question.correctAnswer);
        if (isArrA !== isArrB) return false;
        if (isArrA && isArrB) {
          const normA = [...(userAnswer as unknown[])].map(x => JSON.stringify(x)).sort().join(';');
          const normB = [...(question.correctAnswer as unknown[])].map(x => JSON.stringify(x)).sort().join(';');
          return normA === normB;
        }
        const userObj = userAnswer as Record<string, unknown>;
        const correctObj = question.correctAnswer as unknown as Record<string, unknown>;
        const keysA = Object.keys(userObj).sort();
        const keysB = Object.keys(correctObj).sort();
        if (keysA.length !== keysB.length) return false;
        return keysA.every(k => k in correctObj && String(userObj[k]).trim().toUpperCase() === String(correctObj[k]).trim().toUpperCase());
      }
      return String(userAnswer).trim().toUpperCase() === String(question.correctAnswer).trim().toUpperCase();
    }
    case 'ESSAY': {
      if (!question.correctAnswer || !String(question.correctAnswer).trim()) return false;
      return String(userAnswer).trim().toUpperCase() === String(question.correctAnswer).trim().toUpperCase();
    }
    default: {
      return String(userAnswer).trim().toUpperCase() === String(question.correctAnswer).trim().toUpperCase();
    }
  }
}

export interface ScoreOptions {
  enableTipPenalty?: boolean;
  tipsUsed?: Record<string | number, number[]>;
  penaltyTheoryConfig?: string;
  penaltyPracticeConfig?: string;
}

/**
 * Calculates total percentage score (0-100) across all scorable questions.
 * Integrates tip penalty deduction cleanly if enabled.
 */
export function calculateExamScore(
  questions: Question[],
  answers: Record<string | number, unknown>,
  options?: ScoreOptions
): number {
  const scorable = questions.filter(q => q.correctAnswer !== undefined && q.correctAnswer !== null && q.correctAnswer !== '');
  if (scorable.length === 0) return 0;

  let totalPoints = 0;
  const { enableTipPenalty, tipsUsed, penaltyTheoryConfig, penaltyPracticeConfig } = options || {};

  for (const q of scorable) {
    const userAns = answers[q.id];
    if (isAnswerCorrect(q, userAns)) {
      let qPoints = 1;
      const qTips = tipsUsed ? tipsUsed[q.id] : undefined;
      if (enableTipPenalty && qTips && qTips.length > 0 && q.tips) {
        let qPenalty = 0;
        qTips.forEach(idx => {
          const tip = q.tips?.[idx];
          if (tip) {
            const sameTypeTips = q.tips!.filter(t => t.type === tip.type);
            const myTypeIndex = sameTypeTips.indexOf(tip) + 1;
            qPenalty += getPenaltyForTip(
              tip.type === 'THEORY' ? penaltyTheoryConfig || '' : penaltyPracticeConfig || '',
              myTypeIndex
            );
          }
        });
        qPoints = Math.max(0, (100 - qPenalty) / 100);
      }
      totalPoints += qPoints;
    }
  }

  return Math.round((totalPoints / scorable.length) * 100);
}

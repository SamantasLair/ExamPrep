import type { Dispatch, SetStateAction } from 'react';
import type { CourseLearningSettings, CourseQuiz, Question } from '@/lib/types';

export type MasteryRating = 'Novice' | 'Competent' | 'Proficient' | 'Master';

export function evaluateRetryScore(prevScore: number, finalScore: number, settings: CourseLearningSettings): number {
  if (settings.retryPolicy === 'best_attempt') return Math.max(prevScore, finalScore);
  if (settings.retryPolicy === 'latest_attempt') return finalScore;
  if (settings.retryPolicy === 'average') return Math.round((prevScore + finalScore) / 2);
  return finalScore;
}

export function getMasteryRating(score: number): MasteryRating {
  if (score >= 90) return 'Master';
  if (score >= 70) return 'Proficient';
  return score >= 50 ? 'Competent' : 'Novice';
}

export function getMasteryBadgeClass(rating: MasteryRating): string {
  switch (rating) {
    case 'Master': return 'bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30';
    case 'Proficient': return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30';
    case 'Competent': return 'bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30';
    default: return 'bg-muted text-muted-foreground border-border';
  }
}

export function isAnswerCorrect(userAns: unknown, correctAns: unknown): boolean {
  if (userAns === undefined || userAns === null || correctAns === undefined || correctAns === null) return false;
  if (Array.isArray(userAns) || Array.isArray(correctAns)) {
    const norm = (arr: unknown) => (Array.isArray(arr) ? arr : [arr]).map((x) => String(x ?? '').trim().toUpperCase()).sort().join(',');
    return norm(userAns) === norm(correctAns);
  }
  return String(userAns).trim().toUpperCase() === String(correctAns).trim().toUpperCase();
}

export interface QuizEvaluationResult {
  score: number;
  correctCount: number;
  passed: boolean;
  rating: MasteryRating;
}

export interface UseQuizSessionProps {
  courseId: string; userId: string; subchapterId?: string; quiz: CourseQuiz; rawMarkdown?: string;
  onPassed?: (quizId: string, score: number) => void;
  onScoreCalculated?: (score: number, isPassed: boolean) => void;
  onRetry?: () => void;
}

export interface UseQuizSessionReturn {
  questions: Question[]; loadingQuestions?: boolean; totalQuestions: number; passingScore: number; currentIndex: number;
  setCurrentIndex: Dispatch<SetStateAction<number>>;
  answers: Record<string, string>; activeQuestion: Question | undefined; activeAnswer: string | undefined;
  answeredCount: number; progressPercentage: number; isSubmitDialogOpen: boolean;
  setIsSubmitDialogOpen: Dispatch<SetStateAction<boolean>>;
  isSubmitting: boolean; isEvaluated: boolean; evaluationResult: QuizEvaluationResult | null;
  selectAnswer: (questionId: string | number, answerKey: string) => void;
  confirmSubmit: () => Promise<void>; retryQuiz: () => void; goToNext: () => void; goToPrevious: () => void;
}

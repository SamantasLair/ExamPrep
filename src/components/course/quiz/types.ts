import type React from 'react';
import type { CourseQuiz, Question } from '@/lib/types';
import {
  getMasteryRating,
  getMasteryBadgeClass,
  type MasteryRating,
  type QuizEvaluationResult,
} from '../hooks/quizSessionUtils';

export {
  getMasteryRating,
  getMasteryBadgeClass,
  type MasteryRating,
  type QuizEvaluationResult,
};

export interface QuizAssessmentProps {
  courseId: string;
  userId: string;
  subchapterId?: string;
  quiz: CourseQuiz;
  rawMarkdown?: string;
  hideHeader?: boolean;
  onPassed?: (quizId: string, score: number) => void;
  onNextSubChapter?: () => void;
  onRetry?: () => void;
  onBackToTheory?: () => void;
  className?: string;
}

export interface QuizHeaderProps {
  title?: string;
  passingScore: number;
  answeredCount: number;
  totalQuestions: number;
  progressPercentage: number;
  hideHeader?: boolean;
  isSubmitting: boolean;
  onOpenSubmitDialog: () => void;
  className?: string;
}

export interface QuizQuestionViewProps {
  question?: Question;
  questionNumber: number;
  totalQuestions: number;
  selectedAnswer?: string;
  onSelectAnswer: (questionId: string | number, answerKey: string) => void;
  children?: React.ReactNode;
}

export interface QuizNavigationControlsProps {
  currentIndex: number;
  totalQuestions: number;
  isSubmitting: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onSubmit: () => void;
}

export interface QuizQuestionMatrixHUDProps {
  questions: Question[];
  currentIndex: number;
  answers: Record<string, string>;
  answeredCount: number;
  totalQuestions: number;
  isSubmitting: boolean;
  onSelectIndex: (index: number) => void;
  onSubmit: () => void;
}

export interface QuizResultModalProps {
  quizTitle?: string;
  passingScore: number;
  evaluationResult: QuizEvaluationResult;
  totalQuestions: number;
  questions: Question[];
  answers: Record<string, string>;
  onRetry: () => void;
  onNextSubChapter?: () => void;
  onBackToTheory?: () => void;
  className?: string;
}

export interface QuizConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  answeredCount: number;
  totalQuestions: number;
  isSubmitting: boolean;
  onConfirm: () => void;
}

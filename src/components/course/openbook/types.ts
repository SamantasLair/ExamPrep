import type React from 'react';
import type { CourseExercise, Question } from '@/lib/types';

export interface OpenBookStudioProps {
  courseId: string;
  subChapterId?: string;
  userId: string;
  exercise: CourseExercise;
  guideMarkdown?: string;
  initialGuideOpen?: boolean;
  hideHeader?: boolean;
  onComplete?: (exerciseId: string, finalScore: number) => void;
  onNextSubChapter?: () => void;
  onNextMaterial?: () => void;
  onBackToTheory?: () => void;
  hasNextMaterial?: boolean;
  onSwitchToQuiz?: () => void;
  hasQuizzes?: boolean;
  className?: string;
}

export interface UseOpenBookSessionProps {
  courseId: string;
  subChapterId?: string;
  userId: string;
  exercise: CourseExercise;
  guideMarkdown?: string;
  initialGuideOpen?: boolean;
  onComplete?: (exerciseId: string, finalScore: number) => void;
}

export interface UseOpenBookSessionReturn {
  questions: Question[];
  loadingQuestions?: boolean;
  currentIndex: number;
  setCurrentIndex: React.Dispatch<React.SetStateAction<number>>;
  answers: Record<string, string>;
  submittedStatus: Record<string, boolean>;
  activeQuestion: Question | undefined;
  totalQuestions: number;
  answeredCount: number;
  gradedCount: number;
  correctCount: number;
  accuracyPercent: number;
  showGuide: boolean;
  setShowGuide: React.Dispatch<React.SetStateAction<boolean>>;
  toggleGuide: () => void;
  activeGuide: string;
  isCompleted: boolean;
  completionScore: number | null;
  isConfirmDialogOpen: boolean;
  setIsConfirmDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  isResetDialogOpen: boolean;
  setIsResetDialogOpen: React.Dispatch<React.SetStateAction<boolean>>;
  handleSelectAnswer: (qId: string | number, answerKey: string) => void;
  handleSubmitAnswer: (qId: string | number, answerKey: string, isCorrect: boolean) => Promise<void>;
  handleFinishExercise: () => void;
  handleTriggerFinish: () => void;
  handleRetry: () => void;
}

export interface OpenBookHeaderProps {
  title?: string;
  showGuide: boolean;
  onToggleGuide: () => void;
  gradedCount: number;
  totalQuestions: number;
  accuracyPercent: number;
  onTriggerFinish: () => void;
  className?: string;
}

export interface OpenBookGuideDrawerProps {
  activeGuide: string;
  className?: string;
}

export interface OpenBookNavigationProps {
  questions: Question[];
  currentIndex: number;
  onSelectIndex: (index: number) => void;
  answers: Record<string, string>;
  submittedStatus: Record<string, boolean>;
  onPrev: () => void;
  onNext: () => void;
  onReset?: () => void;
  className?: string;
}

export interface OpenBookResetDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  title?: string;
  description?: string;
  confirmText?: string;
  cancelText?: string;
}

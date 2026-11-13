'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useQuizSession } from './hooks/useQuizSession';
import {
  QuizHeader,
  QuizQuestionView,
  QuizNavigationControls,
  QuizQuestionMatrixHUD,
  QuizResultModal,
  QuizConfirmDialog,
  getMasteryRating,
  getMasteryBadgeClass,
  type MasteryRating,
  type QuizEvaluationResult,
  type QuizAssessmentProps,
} from './quiz';

export {
  getMasteryRating,
  getMasteryBadgeClass,
  type MasteryRating,
  type QuizEvaluationResult,
  type QuizAssessmentProps,
};

export function QuizAssessment({
  courseId, userId, subchapterId, quiz, rawMarkdown, hideHeader = false,
  onPassed, onNextSubChapter, onRetry, onBackToTheory, className,
}: QuizAssessmentProps) {
  const {
    questions, totalQuestions, passingScore, currentIndex, setCurrentIndex,
    answers, activeQuestion, activeAnswer, answeredCount, progressPercentage,
    isSubmitDialogOpen, setIsSubmitDialogOpen, isSubmitting, isEvaluated,
    evaluationResult, selectAnswer, confirmSubmit, retryQuiz, goToNext, goToPrevious,
  } = useQuizSession({ courseId, userId, subchapterId, quiz, rawMarkdown, onPassed, onRetry });

  if (isEvaluated && evaluationResult) {
    return (
      <QuizResultModal
        quizTitle={quiz.title}
        passingScore={passingScore}
        evaluationResult={evaluationResult}
        totalQuestions={totalQuestions}
        questions={questions}
        answers={answers}
        onRetry={retryQuiz}
        onNextSubChapter={onNextSubChapter}
        onBackToTheory={onBackToTheory}
        className={className}
      />
    );
  }

  return (
    <div className={cn('flex flex-col min-h-[500px] w-full max-w-4xl mx-auto space-y-6', className)}>
      <QuizHeader
        title={quiz.title}
        passingScore={passingScore}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        progressPercentage={progressPercentage}
        hideHeader={hideHeader}
        isSubmitting={isSubmitting}
        onOpenSubmitDialog={() => setIsSubmitDialogOpen(true)}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <Card className="border-border/80 shadow-2xs">
            <CardContent className="p-5 sm:p-6 space-y-6">
              <QuizQuestionView
                question={activeQuestion}
                questionNumber={currentIndex + 1}
                totalQuestions={totalQuestions}
                selectedAnswer={activeAnswer}
                onSelectAnswer={selectAnswer}
              >
                {activeQuestion && (
                  <QuizNavigationControls
                    currentIndex={currentIndex}
                    totalQuestions={totalQuestions}
                    isSubmitting={isSubmitting}
                    onPrevious={goToPrevious}
                    onNext={goToNext}
                    onSubmit={() => setIsSubmitDialogOpen(true)}
                  />
                )}
              </QuizQuestionView>
            </CardContent>
          </Card>

          {hideHeader && (
            <div className="mt-3 flex items-center justify-between gap-3 p-3 rounded-xl bg-card border border-border/80 shadow-2xs">
              <div className="text-xs text-muted-foreground">
                Terjawab <strong className="text-foreground">{answeredCount}</strong> dari{' '}
                <strong className="text-foreground">{totalQuestions}</strong> soal
              </div>
              <Button
                type="button"
                size="sm"
                onClick={() => setIsSubmitDialogOpen(true)}
                disabled={isSubmitting || totalQuestions === 0}
                className="text-xs font-semibold h-8 px-3 gap-1.5 shadow-xs"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Kumpulkan Kuis</span>
              </Button>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <QuizQuestionMatrixHUD
            questions={questions}
            currentIndex={currentIndex}
            answers={answers}
            answeredCount={answeredCount}
            totalQuestions={totalQuestions}
            isSubmitting={isSubmitting}
            onSelectIndex={setCurrentIndex}
            onSubmit={() => setIsSubmitDialogOpen(true)}
          />
        </div>
      </div>

      <QuizConfirmDialog
        open={isSubmitDialogOpen}
        onOpenChange={setIsSubmitDialogOpen}
        answeredCount={answeredCount}
        totalQuestions={totalQuestions}
        isSubmitting={isSubmitting}
        onConfirm={confirmSubmit}
      />
    </div>
  );
}

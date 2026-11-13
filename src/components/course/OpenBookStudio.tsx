'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Sparkles } from 'lucide-react';
import { ActivePracticeCanvas } from './ActivePracticeCanvas';
import {
  OpenBookHeader,
  OpenBookGuideDrawer,
  OpenBookNavigation,
  OpenBookResetDialog,
  ExerciseResultCard,
  useOpenBookSession,
  type OpenBookStudioProps,
} from './openbook';

export type { OpenBookStudioProps };

export function OpenBookStudio(props: OpenBookStudioProps) {
  const {
    courseId, subChapterId, userId, exercise, guideMarkdown,
    initialGuideOpen = false, hideHeader = false, onComplete,
    onNextSubChapter, onNextMaterial, onBackToTheory, hasNextMaterial,
    onSwitchToQuiz, hasQuizzes, className,
  } = props;

  const session = useOpenBookSession({
    courseId, subChapterId, userId, exercise, guideMarkdown, initialGuideOpen, onComplete,
  });

  const {
    questions, currentIndex, setCurrentIndex, answers, submittedStatus,
    activeQuestion, totalQuestions, gradedCount, correctCount, accuracyPercent,
    showGuide, toggleGuide, activeGuide, isCompleted, completionScore,
    isConfirmDialogOpen, setIsConfirmDialogOpen, isResetDialogOpen, setIsResetDialogOpen,
    handleSelectAnswer, handleSubmitAnswer, handleFinishExercise, handleTriggerFinish, handleRetry,
  } = session;

  return (
    <div className={cn('flex flex-col h-full w-full bg-background overflow-hidden', className)}>
      {!hideHeader && (
        <OpenBookHeader
          title={exercise.title}
          showGuide={showGuide}
          onToggleGuide={toggleGuide}
          gradedCount={gradedCount}
          totalQuestions={totalQuestions}
          accuracyPercent={accuracyPercent}
          onTriggerFinish={handleTriggerFinish}
        />
      )}

      <div className="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
        {showGuide && !isCompleted && <OpenBookGuideDrawer activeGuide={activeGuide} />}

        <section
          className={cn(
            'h-full flex flex-col min-h-0 bg-background transition-all duration-150',
            showGuide && !isCompleted ? 'w-full lg:w-[55%] h-1/2 lg:h-full' : 'w-full h-full'
          )}
        >
          {isCompleted ? (
            <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 flex items-center justify-center custom-scrollbar [scrollbar-gutter:stable]">
              <ExerciseResultCard
                score={completionScore ?? (totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 100)}
                totalQuestions={totalQuestions}
                correctCount={correctCount}
                incorrectCount={Math.max(0, totalQuestions - correctCount)}
                onRetry={handleRetry}
                onSwitchToQuiz={onSwitchToQuiz}
                onNextSubChapter={onNextSubChapter}
                onNextMaterial={onNextMaterial}
                onBackToTheory={onBackToTheory}
                hasNextMaterial={hasNextMaterial}
                hasQuizzes={hasQuizzes ?? Boolean(onSwitchToQuiz)}
                className="w-full"
              />
            </div>
          ) : (
            <>
              <OpenBookNavigation
                questions={questions}
                currentIndex={currentIndex}
                onSelectIndex={setCurrentIndex}
                answers={answers}
                submittedStatus={submittedStatus}
                onPrev={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
                onNext={() => setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1))}
                onReset={() => setIsResetDialogOpen(true)}
              />

              <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 scroll-smooth custom-scrollbar [scrollbar-gutter:stable]">
                {activeQuestion ? (
                  <div className="max-w-2xl mx-auto pb-16">
                    <ActivePracticeCanvas
                      key={activeQuestion.id}
                      question={activeQuestion}
                      questionNumber={currentIndex + 1}
                      totalQuestions={totalQuestions}
                      selectedAnswer={answers[String(activeQuestion.id)]}
                      onSelectAnswer={handleSelectAnswer}
                      onSubmitAnswer={handleSubmitAnswer}
                      submitted={!!submittedStatus[String(activeQuestion.id)]}
                      isLastQuestion={currentIndex === questions.length - 1}
                      onNextQuestion={() => setCurrentIndex((prev) => Math.min(prev + 1, questions.length - 1))}
                      onFinishExercise={handleTriggerFinish}
                    />
                  </div>
                ) : (
                  <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center p-8 text-muted-foreground space-y-3 select-none">
                    <Sparkles className="w-8 h-8 stroke-[1.5] text-muted-foreground/60" />
                    <p className="text-sm font-medium">Belum ada butir soal dalam latihan ini.</p>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>

      <OpenBookResetDialog
        open={isConfirmDialogOpen}
        onOpenChange={setIsConfirmDialogOpen}
        onConfirm={handleFinishExercise}
        title="Selesaikan Latihan Sekarang?"
        description={`Masih ada ${totalQuestions - gradedCount} soal belum dikerjakan. Yakin ingin menyelesaikan latihan?`}
        confirmText="Ya, Selesaikan"
        cancelText="Lanjutkan Mengerjakan"
      />

      <OpenBookResetDialog
        open={isResetDialogOpen}
        onOpenChange={setIsResetDialogOpen}
        onConfirm={handleRetry}
        title="Ulangi Latihan dari Awal?"
        description="Semua jawaban dan progres pada latihan ini akan diatur ulang. Yakin ingin mengulang dari awal?"
        confirmText="Ya, Ulangi"
        cancelText="Batal"
      />
    </div>
  );
}

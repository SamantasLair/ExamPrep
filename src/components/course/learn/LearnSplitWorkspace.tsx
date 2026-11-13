import React from 'react';
import { TheoryCanvas } from '@/components/course/TheoryCanvas';
import { OpenBookStudio } from '@/components/course/OpenBookStudio';
import { QuizAssessment } from '@/components/course/QuizAssessment';
import { ResizableSplitter } from '@/components/course/ResizableSplitter';
import { Button } from '@/components/ui/button';
import { Sparkles, Award, FileText, BookOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  Course,
  CourseExercise,
  CourseMaterial,
  CourseQuiz,
  CourseSubChapter,
  StudentRow,
  CourseLearningSettings,
  UserCourseProgress
} from '@/lib/types';

interface LearnSplitWorkspaceProps {
  course: Course;
  activeSubChapter: CourseSubChapter;
  activeMaterial?: CourseMaterial;
  materials?: CourseMaterial[];
  activeMaterialIndex?: number;
  onSelectMaterialIndex?: (index: number) => void;
  activeUnitIndex?: number;
  onSelectUnit?: (index: number) => void;
  practiceMode: 'openbook' | 'quiz';
  setPracticeMode: React.Dispatch<React.SetStateAction<'openbook' | 'quiz'>>;
  activePracticeIndex?: number;
  onSelectPracticeIndex?: (index: number) => void;
  splitRatio: number;
  setSplitRatio: (ratio: number) => void;
  containerRef: React.RefObject<HTMLDivElement | null>;
  enrichedExercise: CourseExercise;
  enrichedQuiz: CourseQuiz;
  student: StudentRow | null;
  progress: UserCourseProgress | null;
  settings?: CourseLearningSettings;
  hasExercises: boolean;
  hasQuizzes: boolean;
  isQuizLocked?: boolean;
  onMaterialCompleted: (materialId: string) => void;
  onExerciseCompleted: (exerciseId: string, finalScore: number) => void;
  onQuizPassed: (quizId: string, finalScore: number) => void;
  onNextSubChapter: () => void;
  onNextMaterial?: () => void;
  hasNextMaterial?: boolean;
}

export function LearnSplitWorkspace({
  course,
  activeSubChapter,
  activeMaterial,
  materials,
  activeMaterialIndex,
  onSelectMaterialIndex,
  activeUnitIndex = 0,
  onSelectUnit,
  practiceMode,
  setPracticeMode,
  activePracticeIndex = 0,
  onSelectPracticeIndex,
  splitRatio,
  setSplitRatio,
  containerRef,
  enrichedExercise,
  enrichedQuiz,
  student,
  progress,
  settings,
  hasExercises,
  hasQuizzes,
  isQuizLocked = false,
  onMaterialCompleted,
  onExerciseCompleted,
  onQuizPassed,
  onNextSubChapter,
  onNextMaterial,
  hasNextMaterial,
}: LearnSplitWorkspaceProps) {
  const currentMaterialIndex = activeMaterialIndex !== undefined ? activeMaterialIndex : activeUnitIndex;
  const handleSelectMaterial = onSelectMaterialIndex || onSelectUnit;
  const exercises = activeSubChapter.exercises || [];
  const quizzes = activeSubChapter.quizzes || [];
  const currentPracticeUnits = practiceMode === 'openbook' ? exercises : quizzes;
  const userId = student?.id || 'EXA-001';

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 min-w-0 overflow-hidden bg-background">
      {/* Left Panel: Theory (Scrollable) */}
      <section
        style={{ width: `${splitRatio}%` }}
        className="h-full flex flex-col min-h-0 min-w-0 border-r border-border/80 overflow-hidden transition-[width] duration-75"
      >
        {materials && materials.length > 1 && handleSelectMaterial && (
          <div className="h-10 px-4 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <BookOpen className="size-3.5 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Materi Teori
              </span>
            </div>
            <div className="flex items-center bg-muted/50 border border-border/60 rounded-xl p-0.5 gap-0.5 text-xs">
              {materials.map((mat, idx) => (
                <button
                  key={mat.id || idx}
                  type="button"
                  onClick={() => handleSelectMaterial(idx)}
                  className={cn(
                    'h-6 px-2.5 rounded-lg font-medium transition-all cursor-pointer truncate max-w-[120px]',
                    currentMaterialIndex === idx
                      ? 'bg-background text-foreground shadow-2xs font-semibold'
                      : 'text-muted-foreground hover:text-foreground'
                  )}
                  title={mat.title}
                >
                  Unit {idx + 1}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto scroll-smooth custom-scrollbar [scrollbar-gutter:stable]">
          {activeMaterial ? (
            <TheoryCanvas
              key={activeMaterial.id}
              courseId={course.id}
              materialId={activeMaterial.id}
              userId={userId}
              title={activeMaterial.title}
              markdownContent={activeMaterial.content}
              estimatedMinutes={activeMaterial.estimated_read_minutes || 10}
              initialCompleted={progress?.completed_materials?.includes(activeMaterial.id) ?? false}
              settings={settings}
              onMarkCompleted={onMaterialCompleted}
              className="min-h-full"
            />
          ) : (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center text-muted-foreground space-y-2">
              <FileText className="size-8 stroke-[1.5] text-muted-foreground/60" />
              <h3 className="text-sm font-semibold text-foreground">Ringkasan Konsep Dasar</h3>
              <p className="text-xs max-w-sm">
                Materi pengantar untuk sub-bab <span className="font-semibold">{activeSubChapter.title}</span> sedang dipersiapkan.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Resizable Splitter */}
      <div className="hidden lg:flex h-full">
        <ResizableSplitter
          splitRatio={splitRatio}
          onRatioChange={(newRatio) => setSplitRatio(newRatio)}
          minRatio={25}
          maxRatio={75}
          containerRef={containerRef}
        />
      </div>

      {/* Right Panel: Practice / Quiz Studio */}
      <section
        className="flex-1 h-full flex flex-col min-h-0 min-w-0 bg-background overflow-hidden"
      >
        <div className="h-10 px-4 border-b border-border/60 bg-muted/20 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2">
            {practiceMode === 'openbook' ? (
              <>
                <Sparkles className="size-3.5 text-amber-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Latihan Mandiri
                </span>
              </>
            ) : (
              <>
                <Award className="size-3.5 text-emerald-500" />
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Kuis Evaluasi Sub-Bab
                </span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {currentPracticeUnits.length > 1 && onSelectPracticeIndex && (
              <div className="flex items-center bg-muted/50 border border-border/60 rounded-xl p-0.5 gap-0.5 text-xs">
                {currentPracticeUnits.map((unit, idx) => (
                  <button
                    key={unit.id || idx}
                    type="button"
                    onClick={() => onSelectPracticeIndex(idx)}
                    className={cn(
                      'h-6 px-2.5 rounded-lg font-medium transition-all cursor-pointer truncate max-w-[120px]',
                      activePracticeIndex === idx
                        ? 'bg-background text-foreground shadow-2xs font-semibold'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                    title={unit.title}
                  >
                    {practiceMode === 'openbook' ? `Latihan ${idx + 1}` : `Kuis ${idx + 1}`}
                  </button>
                ))}
              </div>
            )}

            {hasExercises && hasQuizzes && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  if (practiceMode === 'openbook' && isQuizLocked) return;
                  setPracticeMode((prev) => (prev === 'openbook' ? 'quiz' : 'openbook'));
                }}
                disabled={practiceMode === 'openbook' && isQuizLocked}
                className={cn(
                  "h-6 px-2 text-[11px] font-semibold rounded-md",
                  practiceMode === 'openbook' && isQuizLocked
                    ? "opacity-50 cursor-not-allowed text-muted-foreground"
                    : "text-primary hover:bg-primary/10 cursor-pointer"
                )}
                title={practiceMode === 'openbook' && isQuizLocked ? "Selesaikan materi teori terlebih dahulu untuk membuka kuis" : undefined}
              >
                {practiceMode === 'openbook' ? 'Beralih ke Kuis' : 'Beralih ke Latihan'}
              </Button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-hidden">
          {practiceMode === 'openbook' ? (
            <OpenBookStudio
              key={enrichedExercise.id}
              courseId={course.id}
              subChapterId={activeSubChapter.id}
              userId={userId}
              exercise={enrichedExercise}
              guideMarkdown={activeMaterial?.content}
              onComplete={onExerciseCompleted}
              onNextSubChapter={onNextSubChapter}
              onNextMaterial={onNextMaterial}
              hasNextMaterial={hasNextMaterial}
              onSwitchToQuiz={hasQuizzes ? () => setPracticeMode('quiz') : undefined}
              hasQuizzes={hasQuizzes}
              hideHeader={true}
              className="h-full"
            />
          ) : (
            <div className="h-full overflow-y-auto p-4 sm:p-5 scroll-smooth custom-scrollbar [scrollbar-gutter:stable]">
              <QuizAssessment
                key={enrichedQuiz.id}
                courseId={course.id}
                userId={userId}
                subchapterId={activeSubChapter.id}
                quiz={enrichedQuiz}
                onPassed={onQuizPassed}
                onNextSubChapter={onNextSubChapter}
                hideHeader={true}
                className="min-h-full pb-16"
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}

import React from 'react';
import { TheoryCanvas } from '@/components/course/TheoryCanvas';
import { OpenBookStudio } from '@/components/course/OpenBookStudio';
import { QuizAssessment } from '@/components/course/QuizAssessment';
import { FileText } from 'lucide-react';
import type {
  Course,
  CourseExercise,
  CourseLearningSettings,
  CourseMaterial,
  CourseQuiz,
  CourseSubChapter,
  StudentRow,
  UserCourseProgress
} from '@/lib/types';

interface LearnFocusWorkspaceProps {
  course: Course;
  activeSubChapter: CourseSubChapter;
  activeMaterial?: CourseMaterial;
  activeTab: 'theory' | 'practice';
  practiceMode: 'openbook' | 'quiz';
  enrichedExercise: CourseExercise;
  enrichedQuiz: CourseQuiz;
  student: StudentRow | null;
  progress: UserCourseProgress | null;
  settings?: CourseLearningSettings;
  onMaterialCompleted: (materialId: string) => void;
  onExerciseCompleted: (exerciseId: string, finalScore: number) => void;
  onQuizPassed: (quizId: string, finalScore: number) => void;
  onNextSubChapter: () => void;
  onNextMaterial?: () => void;
  hasNextMaterial?: boolean;
  onSelectTab?: (tab: 'theory' | 'practice') => void;
  onSwitchToQuiz?: () => void;
}

export function LearnFocusWorkspace({
  course,
  activeSubChapter,
  activeMaterial,
  activeTab,
  practiceMode,
  enrichedExercise,
  enrichedQuiz,
  student,
  progress,
  settings,
  onMaterialCompleted,
  onExerciseCompleted,
  onQuizPassed,
  onNextSubChapter,
  onNextMaterial,
  hasNextMaterial,
  onSelectTab,
  onSwitchToQuiz,
}: LearnFocusWorkspaceProps) {
  const userId = student?.id || 'EXA-001';

  return (
    <div className="flex-1 flex min-h-0 min-w-0 overflow-hidden bg-background">
      {activeTab === 'theory' ? (
        <div className="flex-1 h-full overflow-y-auto">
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
                Materi pengantar untuk sub-bab <span className="font-semibold">{activeSubChapter.title}</span> sedang dipersiapkan. Silakan lanjutkan ke modul latihan.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="flex-1 h-full overflow-hidden">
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
              onBackToTheory={onSelectTab ? () => onSelectTab('theory') : undefined}
              hasNextMaterial={hasNextMaterial}
              onSwitchToQuiz={onSwitchToQuiz || (onSelectTab ? () => onSelectTab('practice') : undefined)}
              hasQuizzes={Boolean(activeSubChapter.quizzes && activeSubChapter.quizzes.length > 0)}
              hideHeader={true}
              className="h-full"
            />
          ) : (
            <div className="h-full overflow-y-auto p-4 sm:p-6">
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
      )}
    </div>
  );
}

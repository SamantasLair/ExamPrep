'use client';

import React from 'react';
import { LearnFocusWorkspace } from './LearnFocusWorkspace';
import { LearnSplitWorkspace } from './LearnSplitWorkspace';
import type {
  Course,
  CourseSubChapter,
  CourseMaterial,
  CourseExercise,
  CourseQuiz,
  CourseLearningSettings,
  StudentRow,
  UserCourseProgress
} from '@/lib/types';

interface LearnWorkspaceRouterProps {
  layoutMode: 'focus' | 'split';
  course: Course;
  activeSubChapter: CourseSubChapter;
  activeMaterial: CourseMaterial;
  materials: CourseMaterial[];
  activeMaterialIndex: number;
  onSelectMaterialIndex: (idx: number) => void;
  activePracticeIndex: number;
  onSelectPracticeIndex: (idx: number) => void;
  practiceMode: 'openbook' | 'quiz';
  setPracticeMode: React.Dispatch<React.SetStateAction<'openbook' | 'quiz'>>;
  splitRatio: number;
  setSplitRatio: React.Dispatch<React.SetStateAction<number>>;
  containerRef: React.RefObject<HTMLDivElement | null>;
  enrichedExercise: CourseExercise;
  enrichedQuiz: CourseQuiz;
  student: StudentRow | null;
  progress: UserCourseProgress | null;
  settings?: CourseLearningSettings;
  hasExercises: boolean;
  hasQuizzes: boolean;
  isQuizLocked: boolean;
  onMaterialCompleted: (materialId: string) => void;
  onExerciseCompleted: (exerciseId: string, score: number) => void;
  onQuizPassed: (quizId: string, score: number) => void;
  onNextSubChapter: () => void;
  onNextMaterial?: () => void;
  hasNextMaterial?: boolean;
  activeTab: 'theory' | 'practice';
  onSelectTab: (tab: 'theory' | 'practice') => void;
}

export function LearnWorkspaceRouter({
  layoutMode,
  course,
  activeSubChapter,
  activeMaterial,
  materials,
  activeMaterialIndex,
  onSelectMaterialIndex,
  activePracticeIndex,
  onSelectPracticeIndex,
  practiceMode,
  setPracticeMode,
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
  isQuizLocked,
  onMaterialCompleted,
  onExerciseCompleted,
  onQuizPassed,
  onNextSubChapter,
  onNextMaterial,
  hasNextMaterial,
  activeTab,
  onSelectTab,
}: LearnWorkspaceRouterProps) {
  if (layoutMode === 'focus') {
    return (
      <LearnFocusWorkspace
        course={course}
        activeSubChapter={activeSubChapter}
        activeMaterial={activeMaterial}
        activeTab={activeTab}
        practiceMode={practiceMode}
        enrichedExercise={enrichedExercise}
        enrichedQuiz={enrichedQuiz}
        student={student}
        progress={progress}
        settings={settings}
        onMaterialCompleted={onMaterialCompleted}
        onExerciseCompleted={onExerciseCompleted}
        onQuizPassed={onQuizPassed}
        onNextSubChapter={onNextSubChapter}
        onNextMaterial={onNextMaterial}
        hasNextMaterial={hasNextMaterial}
        onSelectTab={onSelectTab}
        onSwitchToQuiz={() => {
          onSelectTab('practice');
          setPracticeMode('quiz');
          onSelectPracticeIndex(0);
        }}
      />
    );
  }

  return (
    <LearnSplitWorkspace
      course={course}
      activeSubChapter={activeSubChapter}
      activeMaterial={activeMaterial}
      materials={materials}
      activeMaterialIndex={activeMaterialIndex}
      onSelectMaterialIndex={onSelectMaterialIndex}
      activePracticeIndex={activePracticeIndex}
      onSelectPracticeIndex={onSelectPracticeIndex}
      practiceMode={practiceMode}
      setPracticeMode={(mode) => {
        if (typeof mode === 'function') {
          setPracticeMode((prev) => {
            const next = mode(prev);
            onSelectPracticeIndex(0);
            return next;
          });
        } else {
          setPracticeMode(mode);
          onSelectPracticeIndex(0);
        }
      }}
      splitRatio={splitRatio}
      setSplitRatio={setSplitRatio}
      containerRef={containerRef}
      enrichedExercise={enrichedExercise}
      enrichedQuiz={enrichedQuiz}
      student={student}
      progress={progress}
      settings={settings}
      hasExercises={hasExercises}
      hasQuizzes={hasQuizzes}
      isQuizLocked={isQuizLocked}
      onMaterialCompleted={onMaterialCompleted}
      onExerciseCompleted={onExerciseCompleted}
      onQuizPassed={onQuizPassed}
      onNextSubChapter={onNextSubChapter}
      onNextMaterial={onNextMaterial}
      hasNextMaterial={hasNextMaterial}
    />
  );
}

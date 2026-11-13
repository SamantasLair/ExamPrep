import { useMemo } from 'react';
import type { Course, CourseCategory, CourseSubChapter } from '@/lib/types';

export function isSubChapterFullyCompleted(
  sub: CourseSubChapter,
  completedMats: Set<string>,
  exerciseScores: Record<string, number>,
  quizScores: Record<string, number>,
  passingGrade: number
): boolean {
  const materials = sub.materials || [];
  const exercises = sub.exercises || [];
  const quizzes = sub.quizzes || [];
  if (materials.length === 0 && exercises.length === 0 && quizzes.length === 0) return false;
  const matsDone = materials.every(m => completedMats.has(m.id));
  const exsDone = exercises.length === 0
    ? (exerciseScores[`ex-${sub.id}-default`] !== undefined ? (exerciseScores[`ex-${sub.id}-default`] ?? 0) > 0 : true)
    : exercises.every(ex => (exerciseScores[ex.id] ?? 0) > 0);
  const qzsDone = quizzes.length === 0
    ? (quizScores[`quiz-${sub.id}-default`] !== undefined ? (quizScores[`quiz-${sub.id}-default`] ?? 0) >= passingGrade : true)
    : quizzes.every(q => (quizScores[q.id] ?? 0) >= (q.passing_score ?? passingGrade));
  return matsDone && exsDone && qzsDone;
}

export function useCurriculumTreeStatus(
  categories: CourseCategory[],
  course: Course | null | undefined,
  activeSubChapterId: string | null | undefined,
  completedMaterialsSet: Set<string>,
  exerciseScores: Record<string, number>,
  quizScores: Record<string, number>
) {
  const gatingPolicy = course?.settings?.gatingPolicy || 'strict_linear';
  const passingGrade = course?.settings?.passingGrade ?? 70;

  const flatSubChapters = useMemo<CourseSubChapter[]>(() => {
    const list: CourseSubChapter[] = [];
    for (const cat of categories) {
      for (const chap of cat.chapters || []) {
        for (const sub of chap.subchapters || []) {
          list.push(sub);
        }
      }
    }
    return list;
  }, [categories]);

  const subChapterStatusMap = useMemo(() => {
    const statusMap = new Map<string, { isCompleted: boolean; isLocked: boolean; isAdvisory: boolean; isActive: boolean }>();
    let prevSubCompleted = true;

    for (let i = 0; i < flatSubChapters.length; i++) {
      const sub = flatSubChapters[i];
      const isActive = activeSubChapterId === sub.id;
      const isCompleted = isSubChapterFullyCompleted(sub, completedMaterialsSet, exerciseScores, quizScores, passingGrade);

      const hasActivity = (sub.materials || []).some(m => completedMaterialsSet.has(m.id)) ||
        (sub.exercises || []).some(ex => exerciseScores[ex.id] !== undefined) ||
        exerciseScores[`ex-${sub.id}-default`] !== undefined ||
        (sub.quizzes || []).some(q => quizScores[q.id] !== undefined) ||
        quizScores[`quiz-${sub.id}-default`] !== undefined;
      const isStartedOrActive = isActive || hasActivity;

      let isLocked = false;
      let isAdvisory = false;

      if (gatingPolicy === 'open') {
        isLocked = false;
      } else if (gatingPolicy === 'advisory') {
        isLocked = false;
        if (i > 0 && !prevSubCompleted && !isStartedOrActive) isAdvisory = true;
      } else {
        isLocked = i > 0 && !prevSubCompleted && !isStartedOrActive;
      }

      statusMap.set(sub.id, { isCompleted, isLocked, isAdvisory, isActive });
      prevSubCompleted = isCompleted;
    }

    return statusMap;
  }, [flatSubChapters, activeSubChapterId, completedMaterialsSet, exerciseScores, quizScores, gatingPolicy, passingGrade]);

  return { subChapterStatusMap, passingGrade };
}

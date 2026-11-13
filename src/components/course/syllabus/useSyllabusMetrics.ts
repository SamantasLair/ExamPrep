import { useMemo, useCallback } from 'react';
import type { Course, CourseSubChapter, UserCourseProgress } from '@/lib/types';
import type { SubChapterStatus, FlattenedSubChapter } from './types';

const EMPTY_SCORES: Record<string, number> = {};
const EMPTY_COMPLETED_MATERIALS: string[] = [];

export function useSyllabusMetrics(course: Course, progress?: UserCourseProgress | null) {
  const allSubChapters = useMemo<FlattenedSubChapter[]>(() => {
    const list: FlattenedSubChapter[] = [];
    (course.categories || []).forEach((category) => {
      (category.chapters || []).forEach((chapter) => {
        (chapter.subchapters || []).forEach((subChapter) => {
          list.push({ subChapter, categoryTitle: category.title, chapterTitle: chapter.title });
        });
      });
    });
    return list;
  }, [course]);

  const quizScores = progress?.quiz_scores ?? EMPTY_SCORES;
  const exerciseScores = progress?.exercise_scores ?? EMPTY_SCORES;
  const completedMaterials = progress?.completed_materials ?? EMPTY_COMPLETED_MATERIALS;

  const completedMaterialsSet = useMemo(() => new Set(completedMaterials), [completedMaterials]);

  const getSubChapterStatus = useCallback(
    (subChapter: CourseSubChapter): SubChapterStatus => {
      const materials = subChapter.materials || [];
      const exercises = subChapter.exercises || [];
      const quizzes = subChapter.quizzes || [];
      let totalUnits = materials.length + exercises.length + quizzes.length;
      let completedUnits = 0;
      for (let i = 0; i < materials.length; i++) {
        if (completedMaterialsSet.has(materials[i].id)) completedUnits++;
      }
      for (let i = 0; i < exercises.length; i++) {
        if ((exerciseScores[exercises[i].id] ?? 0) > 0) completedUnits++;
      }
      if (exercises.length === 0 && (exerciseScores[`ex-${subChapter.id}-default`] ?? 0) > 0) {
        totalUnits += 1;
        completedUnits += 1;
      }
      const defaultPass = course.settings?.passingGrade ?? 70;
      for (let i = 0; i < quizzes.length; i++) {
        const quiz = quizzes[i];
        if (quizScores[quiz.id] !== undefined && quizScores[quiz.id] >= (quiz.passing_score ?? defaultPass)) {
          completedUnits++;
        }
      }
      if (quizzes.length === 0 && quizScores[`quiz-${subChapter.id}-default`] !== undefined) {
        totalUnits += 1;
        if (quizScores[`quiz-${subChapter.id}-default`] >= defaultPass) {
          completedUnits += 1;
        }
      }
      return { isCompleted: totalUnits > 0 && completedUnits === totalUnits, completedUnits, totalUnits };
    },
    [completedMaterialsSet, exerciseScores, quizScores, course.settings?.passingGrade]
  );

  const gatingPolicy = course.settings?.gatingPolicy || 'strict_linear';

  const { activeSubChapterId, isAllCompleted, syllabusMetrics, subChapterLockMap } = useMemo(() => {
    const totalSubChapters = allSubChapters.length;
    const lockMap = new Map<string, boolean>();
    let completedSubChapters = 0, totalMaterialsCount = 0, totalExercisesCount = 0, totalQuizzesCount = 0, totalEstimatedMinutes = 0;
    let firstIncompleteId: string | null = null, prevSubCompleted = true;

    for (let i = 0; i < totalSubChapters; i++) {
      const { subChapter } = allSubChapters[i];
      const status = getSubChapterStatus(subChapter);
      if (status.isCompleted) {
        completedSubChapters++;
      } else if (firstIncompleteId === null) {
        firstIncompleteId = subChapter.id;
      }
      const materials = subChapter.materials || [];
      const exercises = subChapter.exercises || [];
      const quizzes = subChapter.quizzes || [];
      totalMaterialsCount += materials.length;
      totalExercisesCount += exercises.length;
      totalQuizzesCount += quizzes.length;
      for (let m = 0; m < materials.length; m++) {
        totalEstimatedMinutes += materials[m].estimated_read_minutes || 10;
      }
      totalEstimatedMinutes += exercises.length * 15 + quizzes.length * 20;

      const hasActivity =
        materials.some((m) => completedMaterialsSet.has(m.id)) ||
        exercises.some((ex) => exerciseScores[ex.id] !== undefined) ||
        exerciseScores[`ex-${subChapter.id}-default`] !== undefined ||
        quizzes.some((q) => quizScores[q.id] !== undefined) ||
        quizScores[`quiz-${subChapter.id}-default`] !== undefined;

      lockMap.set(subChapter.id, gatingPolicy === 'strict_linear' ? i > 0 && !prevSubCompleted && !hasActivity : false);
      prevSubCompleted = status.isCompleted;
    }

    const isAllDone = totalSubChapters > 0 && completedSubChapters === totalSubChapters;
    const activeId = totalSubChapters === 0 ? null : firstIncompleteId ?? allSubChapters[totalSubChapters - 1]?.subChapter.id ?? null;
    const progressPercentage = totalSubChapters > 0 ? Math.round((completedSubChapters / totalSubChapters) * 100) : progress?.overall_progress || 0;

    return {
      activeSubChapterId: activeId,
      isAllCompleted: isAllDone,
      syllabusMetrics: {
        totalSubChapters,
        completedSubChapters,
        totalMaterialsCount,
        totalExercisesCount,
        totalQuizzesCount,
        totalEstimatedMinutes,
        progressPercentage,
      },
      subChapterLockMap: lockMap,
    };
  }, [allSubChapters, getSubChapterStatus, completedMaterialsSet, exerciseScores, quizScores, gatingPolicy, progress?.overall_progress]);

  return { allSubChapters, completedMaterialsSet, quizScores, exerciseScores, getSubChapterStatus, activeSubChapterId, isAllCompleted, syllabusMetrics, subChapterLockMap };
}

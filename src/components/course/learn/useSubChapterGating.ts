import { useMemo } from 'react';
import type { Course, CourseSubChapter, UserCourseProgress } from '@/lib/types';
import { isSubChapterFullyCompleted } from '@/components/course/CurriculumTreeSidebar';

interface UseSubChapterGatingProps {
  course: Course | null;
  activeSubChapter: CourseSubChapter | null;
  progress: UserCourseProgress | null;
  loading?: boolean;
  courseId?: string;
  subChapterId: string;
}

export function useSubChapterGating({
  course,
  activeSubChapter,
  progress,
  subChapterId
}: UseSubChapterGatingProps) {
  const completedMaterialsSet = useMemo(
    () => new Set(progress?.completed_materials || []),
    [progress?.completed_materials]
  );
  const exerciseScores = useMemo(() => progress?.exercise_scores || {}, [progress?.exercise_scores]);
  const quizScores = useMemo(() => progress?.quiz_scores || {}, [progress?.quiz_scores]);

  const gatingPolicy = course?.settings?.gatingPolicy || 'strict_linear';
  const passingGrade = course?.settings?.passingGrade ?? 70;

  // Flatten all subchapters
  const allSubChapters = useMemo<CourseSubChapter[]>(() => {
    if (!course?.categories) return [];
    const list: CourseSubChapter[] = [];
    course.categories.forEach((cat) => {
      (cat.chapters || []).forEach((chap) => {
        (chap.subchapters || []).forEach((sub) => {
          list.push(sub);
        });
      });
    });
    return list;
  }, [course]);

  // Determine locked status of all subchapters and find target unlocked subchapter if locked
  const { isCurrentSubChapterLocked, targetUnlockedSubChapterId } = useMemo(() => {
    if (!course || allSubChapters.length === 0) {
      return { isCurrentSubChapterLocked: false, targetUnlockedSubChapterId: null };
    }

    let prevCompleted = true;
    let firstIncompleteUnlockedId: string | null = null;
    let latestUnlockedSubChapterId: string = allSubChapters[0]?.id || '';
    let currentLocked = false;

    for (let i = 0; i < allSubChapters.length; i++) {
      const sub = allSubChapters[i];
      const isCompleted = isSubChapterFullyCompleted(
        sub,
        completedMaterialsSet,
        exerciseScores,
        quizScores,
        passingGrade
      );

      let isLocked = false;
      if (gatingPolicy === 'strict_linear') {
        const hasActivity =
          (sub.materials || []).some((m) => completedMaterialsSet.has(m.id)) ||
          (sub.exercises || []).some((ex) => exerciseScores[ex.id] !== undefined) ||
          (sub.quizzes || []).some((q) => quizScores[q.id] !== undefined);
        isLocked = i > 0 && !prevCompleted && !hasActivity;
        if (sub.id === subChapterId) {
          currentLocked = isLocked;
        }
      }

      if (!isLocked) {
        latestUnlockedSubChapterId = sub.id;
        if (!isCompleted && !firstIncompleteUnlockedId) {
          firstIncompleteUnlockedId = sub.id;
        }
      }

      prevCompleted = isCompleted;
    }

    const fallbackId = firstIncompleteUnlockedId || latestUnlockedSubChapterId || allSubChapters[0]?.id || null;

    return {
      isCurrentSubChapterLocked: currentLocked,
      targetUnlockedSubChapterId: fallbackId
    };
  }, [course, allSubChapters, subChapterId, completedMaterialsSet, exerciseScores, quizScores, gatingPolicy, passingGrade]);

  // Intra-subchapter Material Completion Check
  const isMaterialCompleted = useMemo(() => {
    if (!activeSubChapter) return true;
    const materials = activeSubChapter.materials || [];
    if (materials.length === 0) return true;
    return materials.every((m) => completedMaterialsSet.has(m.id));
  }, [activeSubChapter, completedMaterialsSet]);

  const isQuizGated = gatingPolicy === 'strict_linear' && !isMaterialCompleted;

  return {
    isCurrentSubChapterLocked,
    targetUnlockedSubChapterId,
    isMaterialCompleted,
    isQuizGated,
    gatingPolicy
  };
}

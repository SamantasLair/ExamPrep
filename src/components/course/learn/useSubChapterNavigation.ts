import { useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import type { Course, CourseSubChapter } from '@/lib/types';

interface UseSubChapterNavigationProps {
  courseId: string;
  subChapterId: string;
  course: Course | null;
  onTabReset?: (tab: 'theory') => void;
  onCourseCompleted?: () => void;
}

export function useSubChapterNavigation({
  courseId,
  subChapterId,
  course,
  onTabReset,
  onCourseCompleted
}: UseSubChapterNavigationProps) {
  const router = useRouter();
  const [, startTransition] = useTransition();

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

  const currentIdx = useMemo(() => {
    return allSubChapters.findIndex((s) => s.id === subChapterId);
  }, [allSubChapters, subChapterId]);

  const isFirstSubChapter = currentIdx <= 0;
  const isCourseEnd = currentIdx !== -1 && currentIdx >= allSubChapters.length - 1;

  const navigateToSubChapter = (targetSubChapterId: string) => {
    onTabReset?.('theory');
    startTransition(() => {
      router.push(`/course/${courseId}/learn/${targetSubChapterId}`);
    });
  };

  const handleSelectSubChapter = (targetSubChapterId: string) => {
    navigateToSubChapter(targetSubChapterId);
  };

  const handleNextSubChapter = () => {
    if (allSubChapters.length === 0) return;
    if (currentIdx !== -1 && currentIdx < allSubChapters.length - 1) {
      const nextSub = allSubChapters[currentIdx + 1];
      navigateToSubChapter(nextSub.id);
    } else {
      onTabReset?.('theory');
      onCourseCompleted?.();
      router.push(`/course/${courseId}`);
    }
  };

  const handlePrevSubChapter = () => {
    if (allSubChapters.length === 0) return;
    if (currentIdx > 0) {
      const prevSub = allSubChapters[currentIdx - 1];
      navigateToSubChapter(prevSub.id);
    }
  };

  return {
    handleSelectSubChapter,
    handleNextSubChapter,
    handlePrevSubChapter,
    isFirstSubChapter,
    isCourseEnd,
    allSubChapters,
    currentIdx
  };
}


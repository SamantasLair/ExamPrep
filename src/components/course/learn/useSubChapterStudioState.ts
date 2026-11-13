'use client';

import { useState, useEffect } from 'react';
import { getCourseByIdOrSlug, getSubChapterContext } from '@/lib/coursesMockData';
import { getEnrichedExercise, getEnrichedQuiz } from '@/components/course/learn/SubChapterFallbackGenerator';
import type { Course, CourseCategory, CourseChapter, CourseSubChapter } from '@/lib/types';

interface UseSubChapterStudioStateProps {
  courseId: string;
  subChapterId: string;
  materialParam: string | null;
}

export function useSubChapterStudioState({
  courseId,
  subChapterId,
  materialParam
}: UseSubChapterStudioStateProps) {
  const [course, setCourse] = useState<Course | null>(() => getSubChapterContext(courseId, subChapterId)?.course || getCourseByIdOrSlug(courseId) || null);
  const [activeCategory, setActiveCategory] = useState<CourseCategory | null>(() => getSubChapterContext(courseId, subChapterId)?.category || null);
  const [activeChapter, setActiveChapter] = useState<CourseChapter | null>(() => getSubChapterContext(courseId, subChapterId)?.chapter || null);
  const [activeSubChapter, setActiveSubChapter] = useState<CourseSubChapter | null>(() => getSubChapterContext(courseId, subChapterId)?.subchapter || null);

  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [layoutMode, setLayoutMode] = useState<'focus' | 'split'>('focus');
  const [activeTab, setActiveTab] = useState<'theory' | 'practice'>('theory');
  const [splitRatio, setSplitRatio] = useState<number>(50);
  const [practiceMode, setPracticeMode] = useState<'openbook' | 'quiz'>('openbook');

  const [activeMaterialIndex, setActiveMaterialIndex] = useState<number>(0);
  const [activePracticeIndex, setActivePracticeIndex] = useState<number>(0);

  useEffect(() => {
    let isMounted = true;
    queueMicrotask(() => {
      if (!isMounted) return;
      const ctx = getSubChapterContext(courseId, subChapterId);
      if (ctx) {
        setCourse(ctx.course);
        setActiveCategory(ctx.category || null);
        setActiveChapter(ctx.chapter || null);
        setActiveSubChapter(ctx.subchapter || null);
        setActiveTab('theory');
        const mats = ctx.subchapter?.materials || [];
        const mIdx = materialParam ? mats.findIndex((m) => m.id === materialParam) : -1;
        setActiveMaterialIndex(mIdx !== -1 ? mIdx : 0);
        setActivePracticeIndex(0);
        const exCount = ctx.subchapter?.exercises?.length || 0;
        const qzCount = ctx.subchapter?.quizzes?.length || 0;
        setPracticeMode(exCount === 0 && qzCount > 0 ? 'quiz' : 'openbook');
      } else {
        const fallback = getCourseByIdOrSlug(courseId);
        if (fallback) {
          setCourse(fallback);
          setActiveTab('theory');
          setActiveMaterialIndex(0);
          setActivePracticeIndex(0);
        }
      }
    });
    return () => { isMounted = false; };
  }, [courseId, subChapterId, materialParam]);

  useEffect(() => {
    if (!materialParam || !activeSubChapter?.materials?.length) return;
    const foundIdx = activeSubChapter.materials.findIndex((m) => m.id === materialParam);
    if (foundIdx !== -1) {
      queueMicrotask(() => setActiveMaterialIndex(foundIdx));
    }
  }, [materialParam, activeSubChapter]);

  useEffect(() => {
    const handlePopState = () => {
      const params = new URLSearchParams(window.location.search);
      const mId = params.get('m');
      if (mId && activeSubChapter?.materials?.length) {
        const foundIdx = activeSubChapter.materials.findIndex((m) => m.id === mId);
        if (foundIdx !== -1) setActiveMaterialIndex(foundIdx);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeSubChapter]);

  const materials = activeSubChapter?.materials || [];
  const exercises = activeSubChapter?.exercises || [];
  const quizzes = activeSubChapter?.quizzes || [];

  const handleSelectMaterialIndex = (idx: number) => {
    setActiveMaterialIndex(idx);
    const targetMat = materials[idx];
    if (targetMat && typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('m', targetMat.id);
      window.history.replaceState(window.history.state, '', url.toString());
    }
  };

  const safeMaterialIndex = Math.min(activeMaterialIndex, Math.max(0, materials.length - 1));
  const activeMaterial = materials[safeMaterialIndex] || materials[0];

  const currentPracticeList = practiceMode === 'openbook' ? exercises : quizzes;
  const safePracticeIndex = Math.min(activePracticeIndex, Math.max(0, currentPracticeList.length - 1));
  const currentExercise = practiceMode === 'openbook' ? exercises[safePracticeIndex] : exercises[0];
  const currentQuiz = practiceMode === 'quiz' ? quizzes[safePracticeIndex] : quizzes[0];

  const fallbackSubChapter: CourseSubChapter = activeSubChapter || {
    id: subChapterId, chapter_id: '', title: '', order_index: 0, materials: [], exercises: [], quizzes: []
  };
  const enrichedExercise = getEnrichedExercise(fallbackSubChapter, currentExercise, activeMaterial);
  const enrichedQuiz = getEnrichedQuiz(fallbackSubChapter, currentQuiz);
  const hasExercises = Boolean(exercises.length);
  const hasQuizzes = Boolean(quizzes.length);
  const totalPracticeUnits = exercises.length + quizzes.length;

  const resetTabState = () => {
    setActiveTab('theory');
    setActiveMaterialIndex(0);
    setActivePracticeIndex(0);
  };

  return {
    course, activeCategory, activeChapter, activeSubChapter,
    sidebarOpen, setSidebarOpen, layoutMode, setLayoutMode,
    activeTab, setActiveTab, splitRatio, setSplitRatio,
    practiceMode, setPracticeMode,
    activeMaterialIndex: safeMaterialIndex, setActiveMaterialIndex,
    activePracticeIndex: safePracticeIndex, setActivePracticeIndex,
    materials, exercises, quizzes, activeMaterial,
    currentPracticeList, currentExercise, currentQuiz,
    enrichedExercise, enrichedQuiz, hasExercises, hasQuizzes,
    totalPracticeUnits, handleSelectMaterialIndex, resetTabState
  };
}

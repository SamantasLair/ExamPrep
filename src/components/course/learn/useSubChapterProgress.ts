import { useState, useEffect, useMemo, useCallback } from 'react';
import { getCourseProgressLocal, saveCourseProgressLocal } from '@/lib/db';
import type { CourseLearningSettings, CourseSubChapter, StudentRow, UserCourseProgress } from '@/lib/types';
import { getCourseByIdOrSlug, calculateCourseProgress } from '@/lib/coursesMockData';
import { evaluateRetryScore } from '../hooks/quizSessionUtils';
export { evaluateRetryScore };

interface UseSubChapterProgressProps {
  courseId: string; subChapterId: string; activeSubChapter: CourseSubChapter | null; settings?: CourseLearningSettings;
}

const DEFAULT_SETTINGS: CourseLearningSettings = {
  retryPolicy: 'best_attempt', gatingPolicy: 'strict_linear', passingGrade: 70, readDwellSeconds: 30, minScrollDepthPct: 80
};

function calcProgress(courseId: string, mats: string[], exs: Record<string, number>, qzs: Record<string, number>): number {
  const course = getCourseByIdOrSlug(courseId);
  if (course?.categories?.length) return calculateCourseProgress(course, { completedMaterials: mats, exerciseScores: exs, quizScores: qzs }).overallPercentage;
  const units = mats.length + Object.keys(exs).length + Object.keys(qzs).length;
  return Math.min(100, Math.max(0, units > 0 ? Math.min(100, units * 10) : 0));
}

function persist(courseId: string, studentId: string, prog: UserCourseProgress) {
  saveCourseProgressLocal({
    id: prog.id, courseId, userId: studentId, completedMaterials: prog.completed_materials,
    exerciseScores: prog.exercise_scores, quizScores: prog.quiz_scores, overallProgress: prog.overall_progress, updatedAt: Date.now()
  }).catch(() => {});
}

export function useSubChapterProgress({ courseId, subChapterId, activeSubChapter, settings }: UseSubChapterProgressProps) {
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [progress, setProgress] = useState<UserCourseProgress | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  const activeSettings = useMemo(() => {
    const course = getCourseByIdOrSlug(courseId);
    return { ...DEFAULT_SETTINGS, ...(course?.settings || {}), ...(settings || {}) };
  }, [courseId, settings]);

  useEffect(() => {
    let isMounted = true;
    let studentId = 'EXA-001';
    const saved = localStorage.getItem('exaprep_student');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        studentId = parsed.id;
        queueMicrotask(() => {
          if (isMounted) setStudent(parsed);
        });
      } catch {}
    }
    getCourseProgressLocal(courseId, studentId).then((rec) => {
      if (rec && isMounted) {
        setProgress({
          id: rec.id, user_id: rec.userId, course_id: rec.courseId, completed_materials: rec.completedMaterials || [],
          exercise_scores: rec.exerciseScores || {}, quiz_scores: rec.quizScores || {}, overall_progress: rec.overallProgress || 0, updated_at: new Date(rec.updatedAt).toISOString()
        });
      }
    }).catch((err) => console.warn('[useSubChapterProgress] Failed to load local progress:', err))
      .finally(() => { if (isMounted) setLoading(false); });
    return () => { isMounted = false; };
  }, [courseId, subChapterId]);

  const subChapterMastery = useMemo(() => {
    if (!activeSubChapter) return 0;
    const mats = activeSubChapter.materials || [], exs = activeSubChapter.exercises || [], qzs = activeSubChapter.quizzes || [];
    let total = mats.length + exs.length + qzs.length;
    const completedMats = new Set(progress?.completed_materials || []);
    const matDone = mats.filter((m) => completedMats.has(m.id)).length;
    const exScores = progress?.exercise_scores || {};
    let exDone = exs.filter((e) => exScores[e.id] !== undefined).length;
    if (exs.length === 0 && exScores[`ex-${activeSubChapter.id}-default`] !== undefined) {
      total += 1; exDone += 1;
    }
    if (total === 0) return 0;
    const qzScores = progress?.quiz_scores || {};
    const passThreshold = activeSettings.passingGrade ?? 70;
    const qzDone = qzs.filter((q) => (qzScores[q.id] ?? 0) >= (q.passing_score ?? passThreshold)).length;
    if ((qzs.length > 0 && qzDone > 0) || (matDone >= mats.length && exDone >= exs.length && qzDone >= qzs.length)) return 100;
    return Math.round(((matDone + exDone + qzDone) / total) * 100);
  }, [activeSubChapter, progress, activeSettings.passingGrade]);

  const toggleMaterialCompletion = useCallback((materialId: string, completed?: boolean) => {
    const studentId = student?.id || 'EXA-001';
    setProgress((prev) => {
      const prevMats = prev?.completed_materials || [];
      const shouldComplete = completed !== undefined ? completed : !prevMats.includes(materialId);
      const updatedMats = shouldComplete ? (prevMats.includes(materialId) ? prevMats : [...prevMats, materialId]) : prevMats.filter((id) => id !== materialId);
      const exs = prev?.exercise_scores || {};
      const qzs = prev?.quiz_scores || {};
      const newProg: UserCourseProgress = { id: prev?.id || `${courseId}_${studentId}`, user_id: studentId, course_id: courseId,
        completed_materials: updatedMats, exercise_scores: exs, quiz_scores: qzs, overall_progress: calcProgress(courseId, updatedMats, exs, qzs), updated_at: new Date().toISOString() };
      persist(courseId, studentId, newProg);
      return newProg;
    });
  }, [courseId, student]);

  const handleMaterialCompleted = useCallback((matId: string) => toggleMaterialCompletion(matId, true), [toggleMaterialCompletion]);

  const handleExerciseCompleted = useCallback((exerciseId: string, finalScore: number | null) => {
    const studentId = student?.id || 'EXA-001';
    setProgress((prev) => {
      const exs = { ...(prev?.exercise_scores || {}) };
      if (finalScore === null || finalScore === undefined) delete exs[exerciseId];
      else exs[exerciseId] = exs[exerciseId] !== undefined ? evaluateRetryScore(exs[exerciseId], finalScore, activeSettings) : finalScore;
      const currentMats = prev?.completed_materials || [];
      const activeMats = (activeSubChapter?.materials || []).map((m) => m.id);
      const updatedMats = Array.from(new Set([...currentMats, ...activeMats]));
      const qzs = prev?.quiz_scores || {};
      const newProg: UserCourseProgress = { id: prev?.id || `${courseId}_${studentId}`, user_id: studentId, course_id: courseId,
        completed_materials: updatedMats, exercise_scores: exs, quiz_scores: qzs, overall_progress: calcProgress(courseId, updatedMats, exs, qzs), updated_at: new Date().toISOString() };
      persist(courseId, studentId, newProg);
      return newProg;
    });
  }, [courseId, student, activeSettings, activeSubChapter]);

  const handleQuizPassed = useCallback((quizId: string, finalScore: number | null) => {
    const studentId = student?.id || 'EXA-001';
    setProgress((prev) => {
      const prevScores = { ...(prev?.quiz_scores || {}) };
      let qzs = prevScores;
      if (finalScore === null || finalScore === undefined) {
        delete prevScores[quizId];
      } else {
        const prevScore = prevScores[quizId];
        qzs = { ...prevScores, [quizId]: prevScore !== undefined ? evaluateRetryScore(prevScore, finalScore, activeSettings) : finalScore };
      }
      const currentMats = prev?.completed_materials || [];
      const passThreshold = activeSettings.passingGrade ?? 70;
      const shouldAutoConsolidate = finalScore !== null && finalScore !== undefined && finalScore >= passThreshold;
      const activeMats = (activeSubChapter?.materials || []).map((m) => m.id);
      const updatedMats = shouldAutoConsolidate ? Array.from(new Set([...currentMats, ...activeMats])) : currentMats;
      const exs = prev?.exercise_scores || {};
      const newProg: UserCourseProgress = {
        id: prev?.id || `${courseId}_${studentId}`, user_id: studentId, course_id: courseId,
        completed_materials: updatedMats, exercise_scores: exs, quiz_scores: qzs,
        overall_progress: calcProgress(courseId, updatedMats, exs, qzs), updated_at: new Date().toISOString()
      };
      persist(courseId, studentId, newProg);
      return newProg;
    });
  }, [courseId, student, activeSettings, activeSubChapter]);

  return {
    student, progress, loading, subChapterMastery, settings: activeSettings,
    toggleMaterialCompletion, handleMaterialCompleted, handleExerciseCompleted, handleQuizPassed
  };
}

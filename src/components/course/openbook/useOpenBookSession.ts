'use client';

import { useState, useEffect, useMemo, useRef, useTransition } from 'react';
import type { CourseLearningSettings, Question } from '@/lib/types';
import { parseMarkdown } from '@/lib/parser';
import { resolveQuestionsFromIds } from '@/lib/questionResolver';
import { enqueueCourseDelta, getCourseProgressLocal, saveCourseProgressLocal } from '@/lib/db';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { getCourseByIdOrSlug } from '@/lib/coursesMockData';
import { evaluateRetryScore } from '../hooks/quizSessionUtils';
import type { UseOpenBookSessionProps, UseOpenBookSessionReturn } from './types';

type GradedResult = {
  isCorrect: boolean;
  correctAnswer?: Question['correctAnswer'];
  explanation?: Question['discussion'];
};

function loadDraft<T>(key: string, field: 'answers' | 'submittedStatus' | 'gradedResults'): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const parsed = JSON.parse(sessionStorage.getItem(key) || '{}');
    return parsed[field] !== null && typeof parsed[field] === 'object' ? parsed[field] : {};
  } catch { return {}; }
}

export function useOpenBookSession({
  courseId, subChapterId, userId, exercise, guideMarkdown, initialGuideOpen = false, onComplete,
}: UseOpenBookSessionProps): UseOpenBookSessionReturn {
  const [, startTransition] = useTransition();
  const resolvedSubChapterId = subChapterId || exercise.subchapter_id || 'general';
  const draftKey = `practice-draft-${courseId}-${resolvedSubChapterId}-${exercise.id}-${userId}`;
  const [resolvedQuestions, setResolvedQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    if (exercise.questions && exercise.questions.length > 0) {
      return;
    }
    if (exercise.question_ids && exercise.question_ids.length > 0) {
      queueMicrotask(() => {
        if (!isMounted) return;
        setLoadingQuestions(true);
        resolveQuestionsFromIds(exercise.question_ids!)
          .then((result) => { if (isMounted && result.length > 0) setResolvedQuestions(result); })
          .catch((err) => { console.warn('Failed to resolve openbook questions:', err); })
          .finally(() => { if (isMounted) setLoadingQuestions(false); });
      });
    }
    return () => { isMounted = false; };
  }, [exercise]);

  const baseQuestions: Question[] = useMemo(() => {
    if (exercise.questions && exercise.questions.length > 0) return exercise.questions;
    if (resolvedQuestions.length > 0) return resolvedQuestions;
    return exercise.material_content ? parseMarkdown(exercise.material_content) : [];
  }, [exercise, resolvedQuestions]);

  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => loadDraft(draftKey, 'answers'));
  const [submittedStatus, setSubmittedStatus] = useState<Record<string, boolean>>(() => loadDraft(draftKey, 'submittedStatus'));
  const [gradedResults, setGradedResults] = useState<Record<string, GradedResult>>(() => loadDraft(draftKey, 'gradedResults'));
  const [showGuide, setShowGuide] = useState<boolean>(initialGuideOpen);
  const [isCompleted, setIsCompleted] = useState<boolean>(false);
  const [completionScore, setCompletionScore] = useState<number | null>(null);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState<boolean>(false); const [isResetDialogOpen, setIsResetDialogOpen] = useState<boolean>(false);
  const inFlightControllersRef = useRef<Map<string, AbortController>>(new Map());

  useEffect(() => {
    const controllers = inFlightControllersRef.current;
    return () => {
      controllers.forEach((controller) => controller.abort());
      controllers.clear();
    };
  }, []);

  const questions: Question[] = useMemo(() => {
    return baseQuestions.map((q) => {
      const graded = gradedResults[String(q.id)];
      if (!graded) return q;
      return {
        ...q,
        correctAnswer: graded.correctAnswer ?? q.correctAnswer,
        discussion: graded.explanation ?? q.discussion,
      };
    });
  }, [baseQuestions, gradedResults]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (Object.keys(answers).length > 0 || Object.keys(submittedStatus).length > 0 || Object.keys(gradedResults).length > 0) {
        sessionStorage.setItem(draftKey, JSON.stringify({ answers, submittedStatus, gradedResults, updatedAt: Date.now() }));
      }
    } catch {}
  }, [answers, submittedStatus, gradedResults, draftKey]);

  const activeGuide = guideMarkdown || exercise.material_content || '';
  const activeQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const answeredCount = Object.keys(answers).length;
  const gradedCount = Object.keys(submittedStatus).length;
  const correctCount = useMemo(
    () => questions.filter((q) => {
      const id = String(q.id);
      if (!submittedStatus[id]) return false;
      const graded = gradedResults[id];
      return graded ? graded.isCorrect : answers[id] === q.correctAnswer;
    }).length,
    [questions, answers, submittedStatus, gradedResults],
  );
  const accuracyPercent = gradedCount > 0 ? Math.round((correctCount / gradedCount) * 100) : 0;

  const handleSelectAnswer = (qId: string | number, answerKey: string) => {
    setAnswers((prev) => ({ ...prev, [String(qId)]: answerKey }));
  };
  const handleSubmitAnswer = async (qId: string | number, answerKey: string, isCorrect: boolean) => {
    const id = String(qId);
    const targetQuestion = baseQuestions.find((q) => String(q.id) === id);

    if (targetQuestion?.correctAnswer === undefined) {
      inFlightControllersRef.current.get(id)?.abort();
      const controller = new AbortController();
      inFlightControllersRef.current.set(id, controller);

      let resolvedIsCorrect = false;
      try {
        const response = await fetch('/api/questions/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            questionIds: [id],
            answers: { [id]: answerKey },
          }),
          signal: controller.signal,
        });

        if (!response.ok) return;

        const payload = await response.json();
        const result: GradedResult | undefined = payload?.data?.results?.[id];
        if (!result) return;

        resolvedIsCorrect = Boolean(result.isCorrect);
        setGradedResults((prev) => ({ ...prev, [id]: result }));
        setSubmittedStatus((prev) => ({ ...prev, [id]: true }));
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
        return;
      } finally {
        if (inFlightControllersRef.current.get(id) === controller) {
          inFlightControllersRef.current.delete(id);
        }
      }

      try {
        await enqueueCourseDelta({
          courseId, userId, entityType: 'EXERCISE_ANSWER', entityId: `${exercise.id}_${qId}`, timestamp: Date.now(),
          payload: { exerciseId: exercise.id, questionId: id, selectedAnswer: answerKey, isCorrect: resolvedIsCorrect, answeredAt: new Date().toISOString() },
        });
      } catch {}
      return;
    }

    setSubmittedStatus((prev) => ({ ...prev, [id]: true }));
    try {
      await enqueueCourseDelta({
        courseId, userId, entityType: 'EXERCISE_ANSWER', entityId: `${exercise.id}_${qId}`, timestamp: Date.now(),
        payload: { exerciseId: exercise.id, questionId: id, selectedAnswer: answerKey, isCorrect, answeredAt: new Date().toISOString() },
      });
    } catch {}
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = (e.target || document.activeElement) as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest?.('input, textarea, select, [contenteditable="true"]'))
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') setCurrentIndex((prev) => Math.max(0, prev - 1));
      else if (e.key === 'ArrowRight') setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1));
      else if (['a', 'b', 'c', 'd', 'e'].includes(e.key.toLowerCase()) && activeQuestion && !submittedStatus[String(activeQuestion.id)]) {
        handleSelectAnswer(activeQuestion.id, e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestion, totalQuestions, submittedStatus]);

  const handleFinishExercise = () => {
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 100;
    if (typeof window !== 'undefined') { try { sessionStorage.removeItem(draftKey); } catch {} }
    startTransition(() => {
      enqueueCourseDelta({
        userId, courseId, type: 'exercise_submitted', entityId: exercise.id, timestamp: Date.now(),
        payload: { exerciseId: exercise.id, score, correctCount, totalQuestions, submittedAt: Date.now() },
      }).then(() => batchSyncManager.syncCourseMilestone(courseId, userId)).catch(console.error);
    });
    getCourseProgressLocal(courseId, userId).then(async (existing) => {
      if (!existing) return;
      const prevScore = existing.exerciseScores[exercise.id];
      const matchedCourse = getCourseByIdOrSlug(courseId);
      const settings: CourseLearningSettings = matchedCourse?.settings || { retryPolicy: 'best_attempt', gatingPolicy: 'strict_linear', passingGrade: 70 };
      existing.exerciseScores[exercise.id] = prevScore !== undefined ? evaluateRetryScore(prevScore, score, settings) : score;
      existing.updatedAt = Date.now();
      await saveCourseProgressLocal(existing);
    }).catch(() => {});
    setCompletionScore(score);
    setIsCompleted(true);
    onComplete?.(exercise.id, score);
  };

  const handleTriggerFinish = () => {
    if (gradedCount < totalQuestions) setIsConfirmDialogOpen(true);
    else handleFinishExercise();
  };
  const handleRetry = () => {
    inFlightControllersRef.current.forEach((controller) => controller.abort());
    inFlightControllersRef.current.clear();
    setAnswers({});
    setSubmittedStatus({});
    setGradedResults({});
    setCurrentIndex(0);
    setIsCompleted(false);
    setCompletionScore(null);
    if (typeof window !== 'undefined') { try { sessionStorage.removeItem(draftKey); } catch {} }
  };

  return {
    questions, loadingQuestions, currentIndex, setCurrentIndex, answers, submittedStatus,
    activeQuestion, totalQuestions, answeredCount, gradedCount, correctCount, accuracyPercent,
    showGuide, setShowGuide, toggleGuide: () => setShowGuide((prev) => !prev),
    activeGuide, isCompleted, completionScore, isConfirmDialogOpen, setIsConfirmDialogOpen,
    isResetDialogOpen, setIsResetDialogOpen, handleSelectAnswer, handleSubmitAnswer,
    handleFinishExercise, handleTriggerFinish, handleRetry,
  };
}

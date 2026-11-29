'use client';

import { useState, useMemo, useEffect, useCallback, useTransition, useRef } from 'react';
import type { Question } from '@/lib/types';
import { parseMarkdownQuestion } from '@/lib/parser';
import { resolveQuestionsFromIds } from '@/lib/questionResolver';
import { enqueueCourseDelta, getCourseProgressLocal, saveCourseProgressLocal } from '@/lib/db';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { getCourseByIdOrSlug } from '@/lib/coursesMockData';
import {
  getMasteryRating, isAnswerCorrect, evaluateRetryScore,
  type QuizEvaluationResult, type UseQuizSessionProps, type UseQuizSessionReturn,
} from './quizSessionUtils';

export type { UseQuizSessionProps, UseQuizSessionReturn };

export function useQuizSession({
  courseId, userId, subchapterId, quiz, rawMarkdown, onPassed, onScoreCalculated, onRetry,
}: UseQuizSessionProps): UseQuizSessionReturn {
  const [, startTransition] = useTransition();
  const isSubmittingRef = useRef<boolean>(false);
  const draftKey = `quiz-draft-${courseId}-${subchapterId}-${quiz.id}-${userId}`;
  const passingScore = quiz.passing_score ?? 70;
  const [resolvedQuestions, setResolvedQuestions] = useState<Question[]>([]);
  const [loadingQuestions, setLoadingQuestions] = useState<boolean>(false);
  useEffect(() => {
    let isMounted = true;
    if (quiz.questions && quiz.questions.length > 0) {
      setResolvedQuestions(quiz.questions);
    } else if (quiz.question_ids && quiz.question_ids.length > 0) {
      setLoadingQuestions(true);
      resolveQuestionsFromIds(quiz.question_ids)
        .then((result) => { if (isMounted && result.length > 0) setResolvedQuestions(result); })
        .catch((err) => { console.warn('Failed to resolve quiz questions:', err); })
        .finally(() => { if (isMounted) setLoadingQuestions(false); });
    } else if (rawMarkdown) {
      setResolvedQuestions(parseMarkdownQuestion(rawMarkdown));
    }
    return () => { isMounted = false; };
  }, [quiz, rawMarkdown]);

  const questions: Question[] = useMemo(() => {
    if (quiz.questions && quiz.questions.length > 0) return quiz.questions;
    if (resolvedQuestions.length > 0) return resolvedQuestions;
    return rawMarkdown ? parseMarkdownQuestion(rawMarkdown) : [];
  }, [quiz, rawMarkdown, resolvedQuestions]);

  const totalQuestions = questions.length;
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [answers, setAnswers] = useState<Record<string, string>>(() => {
    if (typeof window === 'undefined') return {};
    try { return JSON.parse(sessionStorage.getItem(draftKey) || '{}'); } catch { return {}; }
  });
  const [isSubmitDialogOpen, setIsSubmitDialogOpen] = useState<boolean>(false); const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isEvaluated, setIsEvaluated] = useState<boolean>(false);
  const [evaluationResult, setEvaluationResult] = useState<QuizEvaluationResult | null>(null);

  const activeQuestion = questions[currentIndex];
  const activeAnswer = activeQuestion ? answers[String(activeQuestion.id)] : undefined;
  const answeredCount = useMemo(() => Object.keys(answers).filter((k) => answers[k] !== undefined && answers[k] !== '').length, [answers]);
  const progressPercentage = totalQuestions > 0 ? Math.round((answeredCount / totalQuestions) * 100) : 0;

  useEffect(() => {
    if (typeof window !== 'undefined' && !isEvaluated && Object.keys(answers).length > 0) {
      try { sessionStorage.setItem(draftKey, JSON.stringify(answers)); } catch { /* ignore quota */ }
    }
  }, [answers, draftKey, isEvaluated]);

  const selectAnswer = useCallback((questionId: string | number, answerKey: string) => {
    if (!isEvaluated) startTransition(() => setAnswers((prev) => ({ ...prev, [String(questionId)]: answerKey })));
  }, [isEvaluated]);

  const goToPrevious = useCallback(() => setCurrentIndex((prev) => Math.max(0, prev - 1)), []);
  const goToNext = useCallback(() => setCurrentIndex((prev) => Math.min(totalQuestions - 1, prev + 1)), [totalQuestions]);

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
      if (e.key === 'ArrowLeft') goToPrevious();
      else if (e.key === 'ArrowRight') goToNext();
      else if (['a', 'b', 'c', 'd', 'e'].includes(e.key.toLowerCase()) && activeQuestion && !isEvaluated) {
        selectAnswer(activeQuestion.id, e.key.toUpperCase());
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeQuestion, isEvaluated, selectAnswer, goToPrevious, goToNext]);

  const confirmSubmit = useCallback(async () => {
    if (isSubmittingRef.current) return;
    isSubmittingRef.current = true;
    setIsSubmitDialogOpen(false);
    setIsSubmitting(true);
    let correctCount = questions.filter((q) => isAnswerCorrect(answers[String(q.id)], q.correctAnswer)).length;
    let computedScore = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    if (quiz.question_ids && quiz.question_ids.length > 0 && questions.every((q) => q.correctAnswer === undefined)) {
      try {
        const res = await fetch('/api/questions/grade', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ questionIds: quiz.question_ids, answers }),
        });
        if (res.ok) {
          const payload = await res.json() as { data?: { correctCount?: number; score?: number } | null };
          if (typeof payload.data?.correctCount === 'number' && typeof payload.data?.score === 'number') {
            correctCount = payload.data.correctCount;
            computedScore = payload.data.score;
          }
        }
      } catch (gradeErr) {
        console.warn('[useQuizSession] Server grading fallback failed:', gradeErr);
      }
    }
    const isPassed = computedScore >= passingScore;
    const rating = getMasteryRating(computedScore);
    const result: QuizEvaluationResult = { score: computedScore, correctCount, passed: isPassed, rating };
    setEvaluationResult(result);
    setIsEvaluated(true);
    try {
      await enqueueCourseDelta({
        courseId, userId, entityType: 'QUIZ_SUBMIT', entityId: quiz.id, timestamp: Date.now(),
        payload: {
          quizId: quiz.id, subchapterId, score: computedScore, rawScore: computedScore,
          correctCount, totalQuestions, passed: isPassed, rating, answers,
          submittedAt: new Date().toISOString(), attemptMetadata: { passingScore, totalQuestions, correctCount, passed: isPassed },
        },
      });
      await batchSyncManager.syncCourseMilestone(courseId, userId);
      const existing = await getCourseProgressLocal(courseId, userId);
      if (existing) {
        const prevScore = existing.quizScores[quiz.id];
        const matchedCourse = getCourseByIdOrSlug(courseId);
        const settings = matchedCourse?.settings || { retryPolicy: 'best_attempt', gatingPolicy: 'strict_linear', passingGrade: passingScore };
        existing.quizScores[quiz.id] = prevScore !== undefined ? evaluateRetryScore(prevScore, computedScore, settings) : computedScore;
        existing.updatedAt = Date.now();
        await saveCourseProgressLocal(existing);
      }
      if (typeof window !== 'undefined') sessionStorage.removeItem(draftKey);
    } catch (err) {
      console.warn('[useQuizSession] Offline fallback persisted, sync will retry in background:', err);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
      onScoreCalculated?.(computedScore, isPassed);
      if (isPassed) onPassed?.(quiz.id, computedScore);
    }
  }, [questions, answers, totalQuestions, passingScore, courseId, userId, subchapterId, quiz.id, quiz.question_ids, onScoreCalculated, onPassed, draftKey]);

  const retryQuiz = useCallback(() => {
    isSubmittingRef.current = false;
    setAnswers({});
    setIsEvaluated(false);
    setEvaluationResult(null);
    setCurrentIndex(0);
    if (typeof window !== 'undefined') sessionStorage.removeItem(draftKey);
    onRetry?.();
  }, [onRetry, draftKey]);

  return {
    questions, loadingQuestions, totalQuestions, passingScore, currentIndex, setCurrentIndex, answers,
    activeQuestion, activeAnswer, answeredCount, progressPercentage,
    isSubmitDialogOpen, setIsSubmitDialogOpen, isSubmitting, isEvaluated, evaluationResult,
    selectAnswer, confirmSubmit, retryQuiz, goToNext, goToPrevious,
  };
}

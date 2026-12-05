import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import type { Question } from '@/lib/types';
import { calculateExamScore } from '@/lib/scoring';
import { db } from '@/lib/db';
import { batchSyncManager } from '@/lib/batchSyncManager';

const STORAGE_KEY_PREFIX = 'exaprep_exam_';

function getStorageKey(examId: string) {
  return `${STORAGE_KEY_PREFIX}${examId}`;
}

export type FullscreenTelemetry = {
  exitCount: number;
  fullscreenDenied: boolean;
  fullscreenBypassed: boolean;
};

export interface UseExamRunnerVMProps {
  questions: Question[];
  durationMinutes: number;
  examId: string;
  violationCount: number;
  fullscreenTelemetry?: FullscreenTelemetry;
  onSubmit: (
    answers: Record<string, string>,
    score: number,
    tipsUsedData: Record<string, { theory: number; practice: number }>,
    violations: number,
    startedAt: number,
    fullscreenTelemetry?: FullscreenTelemetry
  ) => void;
  enableTipPenalty?: boolean;
  penaltyTheoryConfig?: string;
  penaltyPracticeConfig?: string;
  studentId?: string;
  onViolation?: () => void;
}

export function useExamRunnerVM({
  questions,
  durationMinutes,
  examId,
  onSubmit,
  enableTipPenalty,
  penaltyTheoryConfig,
  penaltyPracticeConfig,
  violationCount,
  fullscreenTelemetry,
  studentId,
}: UseExamRunnerVMProps) {
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [tipsUsed, setTipsUsed] = useState<Record<string, number[]>>({});
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [isHydrated, setIsHydrated] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [targetEndTime, setTargetEndTime] = useState<number | null>(null);
  const targetEndTimeRef = useRef<number | null>(null);
  const isHydratedRef = useRef(false);
  const isSubmittedRef = useRef(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const submitRef = useRef<() => void>(() => {});
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    isHydratedRef.current = isHydrated;
  }, [isHydrated]);

  // Group consecutive questions with the same stimulus_id
  const renderItems = useMemo(() => {
    const items: ({ type: 'question'; question: Question } | { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] })[] = [];
    let currentGroup: { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] } | null = null;

    for (const q of questions) {
      if (q.stimulus_id && q.stimulus_content) {
        if (currentGroup && currentGroup.stimulus_id === q.stimulus_id) {
          currentGroup.questions.push(q);
        } else {
          currentGroup = { type: 'stimulus_group', stimulus_id: q.stimulus_id, content: q.stimulus_content, questions: [q] };
          items.push(currentGroup);
        }
      } else {
        currentGroup = null;
        items.push({ type: 'question', question: q });
      }
    }
    return items;
  }, [questions]);

  const calculateScore = useCallback(() => {
    return calculateExamScore(questions, answers, {
      enableTipPenalty,
      tipsUsed,
      penaltyTheoryConfig,
      penaltyPracticeConfig,
    });
  }, [questions, answers, enableTipPenalty, tipsUsed, penaltyTheoryConfig, penaltyPracticeConfig]);

  const handleSubmit = useCallback(() => {
    if (isSubmittedRef.current) return;
    isSubmittedRef.current = true;
    setIsSubmitted(true);
    setShowConfirm(false);
    if (timerRef.current) clearInterval(timerRef.current);
    const score = calculateScore();
    
    const tipsUsedObj: Record<string, { theory: number; practice: number }> = {};
    for (const qId of Object.keys(tipsUsed)) {
      const q = questions.find(x => x.id.toString() === qId);
      if (q && q.tips) {
         let t = 0, p = 0;
         tipsUsed[qId].forEach(idx => {
            if (q.tips![idx].type === 'THEORY') t++;
            else p++;
         });
         tipsUsedObj[qId] = { theory: t, practice: p };
      }
    }

    onSubmit(answers, score, tipsUsedObj, violationCount, startedAt || Date.now(), fullscreenTelemetry);
  }, [answers, calculateScore, onSubmit, tipsUsed, questions, violationCount, startedAt, fullscreenTelemetry]);

  submitRef.current = handleSubmit;

  // Start background periodic sync during exam session
  useEffect(() => {
    batchSyncManager.startPeriodicSync();
    return () => {
      batchSyncManager.stopPeriodicSync();
    };
  }, []);

  // Hydrate from Dexie IndexedDB first, with LocalStorage fallback
  useEffect(() => {
    let active = true;
    async function restoreSession() {
      try {
        const cached = await db.sessions.get(examId);
        if (cached && active) {
          if (studentId && cached.studentId && cached.studentId !== studentId) {
            // Prevent multi-tenant leak across students on shared machine
          } else {
            if (cached.answers) setAnswers(cached.answers);
            if (cached.tipsUsed) setTipsUsed(cached.tipsUsed);
            if (cached.startedAt) setStartedAt(cached.startedAt);

            const now = Date.now();
            if (cached.targetEndTime) {
              const remaining = Math.max(0, Math.floor((cached.targetEndTime - now) / 1000));
              setTimeLeft(remaining);
              setTargetEndTime(cached.targetEndTime);
              targetEndTimeRef.current = cached.targetEndTime;
            } else if (cached.timeLeft !== undefined) {
              setTimeLeft(cached.timeLeft);
              const calculatedEnd = now + cached.timeLeft * 1000;
              setTargetEndTime(calculatedEnd);
              targetEndTimeRef.current = calculatedEnd;
            }
            setIsHydrated(true);
            return;
          }
        }
      } catch (err) {
        console.warn('[useExamRunnerVM] IndexedDB session restore error:', err);
      }

      try {
        const saved = localStorage.getItem(getStorageKey(examId));
        if (saved && active) {
          const parsed = JSON.parse(saved);
          if (studentId && parsed.studentId && parsed.studentId !== studentId) {
            // Prevent multi-tenant leak across students on shared machine
          } else {
            if (parsed.answers) setAnswers(parsed.answers);
            if (parsed.tipsUsed) setTipsUsed(parsed.tipsUsed);
            if (parsed.startedAt) setStartedAt(parsed.startedAt);

            const now = Date.now();
            if (parsed.targetEndTime) {
              const remaining = Math.max(0, Math.floor((parsed.targetEndTime - now) / 1000));
              setTimeLeft(remaining);
              setTargetEndTime(parsed.targetEndTime);
              targetEndTimeRef.current = parsed.targetEndTime;
            } else if (parsed.timeLeft !== undefined) {
              setTimeLeft(parsed.timeLeft);
              const calculatedEnd = now + parsed.timeLeft * 1000;
              setTargetEndTime(calculatedEnd);
              targetEndTimeRef.current = calculatedEnd;
            }
            setIsHydrated(true);
            return;
          }
        }
      } catch (err) {
        console.warn('[useExamRunnerVM] LocalStorage session restore error:', err);
      }

      if (active) {
        const now = Date.now();
        const initialEnd = now + durationMinutes * 60 * 1000;
        setStartedAt(now);
        setTargetEndTime(initialEnd);
        targetEndTimeRef.current = initialEnd;
        setIsHydrated(true);
      }
    }
    restoreSession();
    return () => { active = false; };
  }, [examId, durationMinutes, studentId]);

  // Persist session to Dexie IndexedDB + LocalStorage (only when answers, tips, or core state changes)
  useEffect(() => {
    if (!isHydrated || isSubmittedRef.current) return;

    const now = Date.now();
    const currentTargetEndTime = targetEndTime || (targetEndTimeRef.current ?? (now + 60000));
    const currentStartedAt = startedAt || now;
    const computedTimeLeft = Math.max(0, Math.floor((currentTargetEndTime - now) / 1000));

    db.sessions.put({
      examId,
      studentId: studentId || undefined,
      answers,
      tipsUsed,
      timeLeft: computedTimeLeft,
      startedAt: currentStartedAt,
      targetEndTime: currentTargetEndTime,
      updatedAt: now
    }).catch((err) => {
      console.warn('[useExamRunnerVM] IndexedDB session save error:', err);
    });

    try {
      localStorage.setItem(
        getStorageKey(examId),
        JSON.stringify({
          studentId: studentId || undefined,
          answers,
          timeLeft: computedTimeLeft,
          tipsUsed,
          startedAt: currentStartedAt,
          targetEndTime: currentTargetEndTime
        })
      );
    } catch (err) {
      console.warn('[useExamRunnerVM] LocalStorage session save error:', err);
    }
  }, [answers, tipsUsed, examId, isHydrated, startedAt, targetEndTime, studentId]);

  useEffect(() => {
    const intervalId = setInterval(() => {
      const targetEndTime = targetEndTimeRef.current;
      if (!targetEndTime) return;

      const remaining = Math.max(0, Math.floor((targetEndTime - Date.now()) / 1000));
      setTimeLeft(remaining);

      if (remaining <= 0) {
        clearInterval(intervalId);
        if ((isHydrated || isHydratedRef.current) && !isSubmittedRef.current) {
          submitRef.current();
        }
      }
    }, 1000);
    timerRef.current = intervalId;

    return () => {
      clearInterval(intervalId);
    };
  }, [isHydrated]);

  const handleAnswer = useCallback((qId: number | string, val: string) => {
    const qIdStr = qId.toString();
    setAnswers((prev) => ({ ...prev, [qIdStr]: val }));
    // Enqueue delta change to Dexie IndexedDB batch queue
    batchSyncManager.enqueueAnswer(examId, qIdStr, val);
  }, [examId]);

  const handleUseTip = useCallback((qId: string | number, tipIndex: number) => {
    setTipsUsed((prev) => {
       const qIdStr = qId.toString();
       const existing = prev[qIdStr] || [];
       if (existing.includes(tipIndex)) return prev;
       return { ...prev, [qIdStr]: [...existing, tipIndex] };
    });
  }, []);

  const answeredCount = Object.keys(answers).length;
  const progressPct = (answeredCount / questions.length) * 100;
  const isTimeLow = timeLeft < 60;

  return {
    isHydrated,
    answers,
    tipsUsed,
    timeLeft,
    showConfirm, setShowConfirm,
    isDrawerOpen, setIsDrawerOpen,
    scrollRef,
    renderItems,
    handleAnswer,
    handleUseTip,
    handleSubmit,
    isSubmitted,
    answeredCount,
    progressPct,
    isTimeLow
  };
}

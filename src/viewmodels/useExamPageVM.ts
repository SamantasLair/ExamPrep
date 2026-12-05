import { useEffect, useState, useCallback, useRef } from 'react';
import { isMockMode, supabase } from '@/lib/supabase';
import { parseMarkdown } from '@/lib/parser';
import type { Question, TestRow } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { db, type TestOfflineCache } from '@/lib/db';

const useServerExamApi = !isMockMode;

function toTestRow(c: TestOfflineCache): TestRow {
  return {
    id: c.id, title: c.title, description: null, raw_markdown: c.raw_markdown,
    duration_minutes: c.duration_minutes, start_at: null, end_at: null,
    passing_grade: c.passing_grade ?? 70, show_answer: true, created_by: null,
    created_at: new Date(c.cachedAt).toISOString(),
  };
}

export async function resolveTipsUsedIndices(
  examId: string,
  tipsUsedData: Record<string, { theory: number; practice: number }>,
  questions: Question[]
): Promise<Record<string, number[]>> {
  try {
    const session = await db.sessions.get(examId);
    if (session?.tipsUsed && typeof session.tipsUsed === 'object') {
      return session.tipsUsed;
    }
  } catch {
    // Fallback to localStorage / summary counts
  }

  try {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(`exaprep_exam_${examId}`) : null;
    if (saved) {
      const parsed = JSON.parse(saved) as { tipsUsed?: Record<string, number[]> };
      if (parsed?.tipsUsed && typeof parsed.tipsUsed === 'object') {
        return parsed.tipsUsed;
      }
    }
  } catch {
    // Fallback to reconstructing from summary counts
  }

  const normalized: Record<string, number[]> = {};
  for (const [qId, counts] of Object.entries(tipsUsedData || {})) {
    const q = questions.find((item) => String(item.id) === qId);
    if (!q?.tips) continue;
    let remainingTheory = counts.theory || 0;
    let remainingPractice = counts.practice || 0;
    const indices: number[] = [];
    q.tips.forEach((tip, idx) => {
      if (tip.type === 'THEORY' && remainingTheory > 0) {
        indices.push(idx);
        remainingTheory -= 1;
      } else if (tip.type !== 'THEORY' && remainingPractice > 0) {
        indices.push(idx);
        remainingPractice -= 1;
      }
    });
    if (indices.length > 0) normalized[qId] = indices;
  }
  return normalized;
}

export function useExamPageVM(examId: string) {
  const router = useRouter();
  const [test, setTest] = useState<TestRow | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false); const [finalScore, setFinalScore] = useState(0);
  const [isOfflineSync, setIsOfflineSync] = useState(false);
  const isSubmittingRef = useRef(false);
  const hasSubmittedRef = useRef(false);
  const sessionAttemptIdRef = useRef<string | null>(null);

  useEffect(() => {
    isSubmittingRef.current = false;
    hasSubmittedRef.current = false;
    sessionAttemptIdRef.current = null;
  }, [examId]);

  const getOrCreateClientAttemptId = useCallback(() => {
    if (sessionAttemptIdRef.current) return sessionAttemptIdRef.current;
    const storageKey = `exaprep_attempt_id_${examId}`;
    try {
      const existing = typeof localStorage !== 'undefined' ? localStorage.getItem(storageKey) : null;
      if (existing) {
        sessionAttemptIdRef.current = existing;
        return existing;
      }
    } catch { /* ignore */ }
    const created = crypto.randomUUID();
    sessionAttemptIdRef.current = created;
    try {
      if (typeof localStorage !== 'undefined') localStorage.setItem(storageKey, created);
    } catch { /* ignore */ }
    return created;
  }, [examId]);

  useEffect(() => {
    let active = true;
    async function loadExam() {
      try {
        if (useServerExamApi) {
          const response = await fetch(`/api/exam/${examId}`);
          if (!active) return;
          if (response.ok) {
            const payload = await response.json() as { test?: TestRow; questions?: Question[] };
            if (!active) return;
            if (payload?.test && Array.isArray(payload.questions)) {
              setTest(payload.test);
              setQuestions(payload.questions);
              return;
            }
          }
        } else {
          const { data, error: fetchErr } = await supabase
            .from('tests')
            .select('*')
            .eq('id', examId)
            .single();
          if (!active) return;
          if (data && !fetchErr) {
            setTest(data as TestRow);
            try {
              setQuestions(parseMarkdown(data.raw_markdown));
            } catch {
              setError('Gagal mem-parsing soal ujian.');
            }
            return;
          }
        }

        // Offline fallback to testsCache
        const cachedTest = await db.testsCache.get(examId);
        if (!active) return;
        if (cachedTest) {
          setTest(toTestRow(cachedTest));
          try {
            setQuestions(parseMarkdown(cachedTest.raw_markdown));
          } catch {
            setError('Gagal mem-parsing soal ujian dari cache offline.');
          }
        } else {
          setError('Ujian tidak ditemukan.');
        }
      } catch (err) {
        if (!active) return;
        console.warn('[useExamPageVM] Failed to load exam:', err);
        try {
          const cachedTest = await db.testsCache.get(examId);
          if (!active) return;
          if (cachedTest) {
            setTest(toTestRow(cachedTest));
            setQuestions(parseMarkdown(cachedTest.raw_markdown));
          } else {
            setError('Gagal memuat ujian. Periksa koneksi internet Anda.');
          }
        } catch {
          if (active) setError('Gagal memuat ujian.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    loadExam();
    return () => { active = false; };
  }, [examId]);

  const handleSubmit = useCallback(async (
    answers: Record<string, string>,
    score: number,
    tipsUsedData: Record<string, { theory: number; practice: number }>,
    violationCount: number,
    startedAt?: number,
    fullscreenTelemetry?: { exitCount: number; fullscreenDenied: boolean; fullscreenBypassed: boolean }
  ) => {
    if (isSubmittingRef.current || hasSubmittedRef.current) return;
    isSubmittingRef.current = true;

    try {
    let studentId = null;
    try {
      const savedStudentStr = localStorage.getItem('exaprep_student');
      if (savedStudentStr) studentId = JSON.parse(savedStudentStr).id;
    } catch { /* ignore */ }

    const clientAttemptId = getOrCreateClientAttemptId();

    const payload = {
      id: clientAttemptId,
      test_id: examId,
      student_id: studentId,
      responses: answers,
      tips_used: tipsUsedData,
      score,
      status: 'finished' as const,
      started_at: startedAt ? new Date(startedAt).toISOString() : new Date().toISOString(),
      finished_at: new Date().toISOString(),
      violation_count: violationCount,
      clientAttemptId,
    };

    const cleanupSuccess = async () => {
      await db.sessions.delete(examId).catch((err) => console.warn('[useExamPageVM] Failed to delete session:', err));
      try {
        localStorage.removeItem('exaprep_exam_' + examId);
        localStorage.removeItem('exaprep_violations_' + examId);
        localStorage.removeItem(`exaprep_attempt_id_${examId}`);
        if (studentId) {
          localStorage.removeItem(`exaprep_violations_${examId}_${studentId}`);
          localStorage.removeItem(`exaprep_exam_${examId}_${studentId}`);
        }
      } catch (err) {
        console.warn('[useExamPageVM] Storage cleanup error:', err);
      }
    };

    const startedAtIso = startedAt ? new Date(startedAt).toISOString() : new Date().toISOString();

    if (useServerExamApi) {
      const tipsUsed = await resolveTipsUsedIndices(examId, tipsUsedData, questions);
      const offlineTipsUsed: Record<string, unknown> = { ...tipsUsed };
      if (fullscreenTelemetry && !('_fullscreenTelemetry' in offlineTipsUsed)) {
        offlineTipsUsed._fullscreenTelemetry = fullscreenTelemetry;
      }
      const offlinePayload = {
        test_id: examId,
        student_id: studentId || 'ANON',
        responses: answers,
        tips_used: offlineTipsUsed,
        status: 'finished' as const,
        started_at: startedAtIso,
        finished_at: new Date().toISOString(),
        violation_count: violationCount,
        clientAttemptId,
      };

      const saveGlobalOfflineFallback = async (errMsg = 'Gagal menyimpan mode offline.') => {
        try {
          await batchSyncManager.enqueueSubmission(examId, studentId, offlinePayload);
          localStorage.setItem(`exaprep_offline_sync_${examId}`, JSON.stringify(offlinePayload));
          localStorage.setItem('exaprep_finished_' + examId, 'offline_' + Date.now());
          await cleanupSuccess();
          hasSubmittedRef.current = true;
          setIsOfflineSync(true);
          setFinalScore(0);
          setSubmitted(true);
        } catch (err) {
          console.error('[useExamPageVM] Offline fallback failed:', err);
          alert(errMsg);
        }
      };

      if (!navigator.onLine) {
        await saveGlobalOfflineFallback('Gagal menyimpan mode offline (Storage penuh).');
        return;
      }

      try {
        const response = await fetch('/api/exam/submit', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            testId: examId,
            studentId: studentId || 'ANON',
            answers,
            tipsUsed,
            violationCount,
            startedAt: startedAtIso,
            clientAttemptId,
            ...(fullscreenTelemetry ? { fullscreenTelemetry } : {}),
          }),
        });

        if (!response.ok) {
          if (!navigator.onLine) {
            await saveGlobalOfflineFallback('Gagal menyimpan mode offline saat jaringan terganggu.');
            return;
          }
          const errBody = await response.json().catch(() => null) as { error?: string } | null;
          const errMsg = errBody?.error || `HTTP ${response.status}`;
          console.error('[useExamPageVM] Global submit rejected by server:', errMsg);
          alert(`Gagal Mengirim Ujian: ${errMsg}`);
          return;
        }

        const result = await response.json() as { attemptId?: string; score?: number };
        if (!result?.attemptId || typeof result.score !== 'number') {
          alert('Gagal Mengirim Ujian: Respons server tidak valid.');
          return;
        }

        await cleanupSuccess();
        hasSubmittedRef.current = true;
        setFinalScore(result.score);
        setSubmitted(true);
        try {
          localStorage.setItem(`exaprep_finished_${examId}`, result.attemptId);
        } catch (err) {
          console.warn('[useExamPageVM] Failed to save finished token:', err);
        }
      } catch (netErr) {
        console.warn('[useExamPageVM] Network exception during global submit, falling back to offline:', netErr);
        await saveGlobalOfflineFallback();
      }
      return;
    }

    const saveOfflineFallback = async (errMsg = 'Gagal menyimpan mode offline.') => {
      try {
        await batchSyncManager.enqueueSubmission(examId, studentId, payload);
        localStorage.setItem(`exaprep_offline_sync_${examId}`, JSON.stringify(payload));
        localStorage.setItem('exaprep_finished_' + examId, 'offline_' + Date.now());
        await cleanupSuccess();
        hasSubmittedRef.current = true;
        setIsOfflineSync(true);
        setFinalScore(score);
        setSubmitted(true);
      } catch (err) {
        console.error('[useExamPageVM] Offline fallback failed:', err);
        alert(errMsg);
      }
    };

    if (!navigator.onLine) {
      await saveOfflineFallback('Gagal menyimpan mode offline (Storage penuh).');
      return;
    }

    // ONLINE MODE: Phase 1 (Insert) -> Phase 2 (Cleanup & State Transition)
    let insertedAttemptId: string | null = null;
    try {
      const { data: attemptData, error: attemptError } = await supabase.from('attempts').insert(payload).select().single();
      if (attemptError || !attemptData) {
        const isNet = !navigator.onLine ||
          attemptError?.message?.toLowerCase().includes('fetch') ||
          attemptError?.message?.toLowerCase().includes('network') ||
          attemptError?.message?.toLowerCase().includes('abort') ||
          attemptError?.message?.toLowerCase().includes('timeout');
        if (isNet) {
          await saveOfflineFallback('Gagal menyimpan mode offline saat jaringan terganggu.');
          return;
        }
        console.error('[useExamPageVM] Submit rejected by server:', attemptError);
        alert(`Gagal Mengirim Ujian: ${attemptError?.message || 'Data kosong'}`);
        return;
      }
      insertedAttemptId = attemptData.id;
    } catch (netErr) {
      console.warn('[useExamPageVM] Network exception during insert, falling back to offline:', netErr);
      await saveOfflineFallback();
      return;
    }

    if (insertedAttemptId) {
      await cleanupSuccess();
      hasSubmittedRef.current = true;
      setFinalScore(score);
      setSubmitted(true);
      try {
        localStorage.setItem(`exaprep_finished_${examId}`, insertedAttemptId);
      } catch (err) {
        console.warn('[useExamPageVM] Failed to save finished token:', err);
      }
    }
    } finally {
      isSubmittingRef.current = false;
    }
  }, [examId, questions, getOrCreateClientAttemptId]);

  // Background Sync Mechanism via BatchSyncManager
  useEffect(() => {
    const handleOnline = async () => {
      try {
        await batchSyncManager.syncAllPending();
        const finishedId = localStorage.getItem(`exaprep_finished_${examId}`);
        const hasOfflineSync = localStorage.getItem(`exaprep_offline_sync_${examId}`);
        if (finishedId && !finishedId.startsWith('offline_') && !hasOfflineSync) {
          setIsOfflineSync(false);
        }
      } catch (err) {
        console.error('[useExamPageVM] Online sync failed:', err);
      }
    };

    window.addEventListener('online', handleOnline);
    if (navigator.onLine) {
      handleOnline().catch((err) => console.error('[useExamPageVM] Initial online sync error:', err));
    }

    return () => window.removeEventListener('online', handleOnline);
  }, [examId]);

  return { test, questions, loading, error, submitted, finalScore, isOfflineSync, handleSubmit, router };
}

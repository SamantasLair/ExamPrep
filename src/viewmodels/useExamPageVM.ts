import { useEffect, useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { parseMarkdown } from '@/lib/parser';
import type { Question, TestRow } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { db, type TestOfflineCache } from '@/lib/db';

function toTestRow(c: TestOfflineCache): TestRow {
  return {
    id: c.id, title: c.title, description: null, raw_markdown: c.raw_markdown,
    duration_minutes: c.duration_minutes, start_at: null, end_at: null,
    passing_grade: c.passing_grade ?? 70, show_answer: true, created_by: null,
    created_at: new Date(c.cachedAt).toISOString(),
  };
}

export function useExamPageVM(examId: string) {
  const router = useRouter();
  const [test, setTest] = useState<TestRow | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true); const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false); const [finalScore, setFinalScore] = useState(0);
  const [isOfflineSync, setIsOfflineSync] = useState(false);

  useEffect(() => {
    async function loadExam() {
      try {
        const { data, error: fetchErr } = await supabase
          .from('tests')
          .select('*')
          .eq('id', examId)
          .single();
        if (data && !fetchErr) {
          setTest(data as TestRow);
          try {
            setQuestions(parseMarkdown(data.raw_markdown));
          } catch {
            setError('Gagal mem-parsing soal ujian.');
          }
          return;
        }

        // Offline fallback to testsCache
        const cachedTest = await db.testsCache.get(examId);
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
        console.warn('[useExamPageVM] Failed to load exam:', err);
        try {
          const cachedTest = await db.testsCache.get(examId);
          if (cachedTest) {
            setTest(toTestRow(cachedTest));
            setQuestions(parseMarkdown(cachedTest.raw_markdown));
          } else {
            setError('Gagal memuat ujian. Periksa koneksi internet Anda.');
          }
        } catch {
          setError('Gagal memuat ujian.');
        }
      } finally {
        setLoading(false);
      }
    }
    loadExam();
  }, [examId]);

  const handleSubmit = useCallback(async (
    answers: Record<string, string>,
    score: number,
    tipsUsedData: Record<string, { theory: number; practice: number }>,
    violationCount: number,
    startedAt?: number
  ) => {
    let studentId = null;
    try {
      const savedStudentStr = localStorage.getItem('exaprep_student');
      if (savedStudentStr) studentId = JSON.parse(savedStudentStr).id;
    } catch { /* ignore */ }

    const payload = {
      test_id: examId,
      student_id: studentId,
      responses: answers,
      tips_used: tipsUsedData,
      score,
      status: 'finished' as const,
      started_at: startedAt ? new Date(startedAt).toISOString() : new Date().toISOString(),
      finished_at: new Date().toISOString(),
      violation_count: violationCount
    };

    const cleanupSuccess = async () => {
      await db.sessions.delete(examId).catch((err) => console.warn('[useExamPageVM] Failed to delete session:', err));
      try {
        localStorage.removeItem('exaprep_exam_' + examId);
        localStorage.removeItem('exaprep_violations_' + examId);
        if (studentId) {
          localStorage.removeItem(`exaprep_violations_${examId}_${studentId}`);
          localStorage.removeItem(`exaprep_exam_${examId}_${studentId}`);
        }
      } catch (err) {
        console.warn('[useExamPageVM] Storage cleanup error:', err);
      }
    };

    const saveOfflineFallback = async (errMsg = 'Gagal menyimpan mode offline.') => {
      try {
        await batchSyncManager.enqueueSubmission(examId, studentId, payload);
        localStorage.setItem(`exaprep_offline_sync_${examId}`, JSON.stringify(payload));
        localStorage.setItem('exaprep_finished_' + examId, 'offline_' + Date.now());
        await cleanupSuccess();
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
      setFinalScore(score);
      setSubmitted(true);
      try {
        localStorage.setItem(`exaprep_finished_${examId}`, insertedAttemptId);
      } catch (err) {
        console.warn('[useExamPageVM] Failed to save finished token:', err);
      }
    }
  }, [examId]);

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

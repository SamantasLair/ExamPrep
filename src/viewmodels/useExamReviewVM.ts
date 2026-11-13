import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { supabase } from '@/lib/supabase';
import { parseMarkdown } from '@/lib/parser';
import { db } from '@/lib/db';
import type { Question, TestRow, AttemptRow } from '@/lib/types';
function parseAttemptPayload(payload: Record<string, unknown>, attemptId: string, examId: string): AttemptRow {
  return {
    id: attemptId,
    test_id: (payload.test_id as string) || examId,
    student_id: (payload.student_id as string) || '',
    responses: (payload.responses as Record<string, string>) || {},
    tips_used: payload.tips_used as Record<string, { theory: number; practice: number }> | undefined,
    score: (payload.score as number) ?? 0,
    status: 'finished',
    started_at: payload.started_at as string | undefined,
    finished_at: (payload.finished_at as string) || new Date().toISOString(),
    violation_count: (payload.violation_count as number) ?? 0,
    offline_sync_at: (payload.offline_sync_at as string) || new Date().toISOString(),
  };
}
function getStoredStudentId(): string | null {
  try {
    const saved = localStorage.getItem('exaprep_student');
    return saved ? JSON.parse(saved)?.id ?? null : null;
  } catch { return null; }
}
async function getOfflinePayload(examId: string, studentId?: string | null): Promise<Record<string, unknown> | null> {
  const currentStudentId = studentId !== undefined ? studentId : getStoredStudentId();
  try {
    const raw = localStorage.getItem(`exaprep_offline_sync_${examId}`);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!currentStudentId || !parsed.student_id || parsed.student_id === currentStudentId) return parsed;
    }
  } catch { /* ignore */ }
  try {
    const q = db.offlineSubmissions.where('examId').equals(examId);
    const item = currentStudentId ? await q.filter((s) => s.studentId === currentStudentId || s.payload?.student_id === currentStudentId).last() : await q.last();
    if (item?.payload) return typeof item.payload === 'string' ? JSON.parse(item.payload) : item.payload;
  } catch { /* ignore */ }
  return null;
}
export function useExamReviewVM(examId: string) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [test, setTest] = useState<TestRow | null>(null);
  const [attempt, setAttempt] = useState<AttemptRow | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [isExamActive, setIsExamActive] = useState(false);
  const [accessDenied, setAccessDenied] = useState(false);
  useEffect(() => {
    async function load() {
      try {
        let loadedTest: TestRow | null = null;
        try {
          const { data, error } = await supabase.from('tests').select('*').eq('id', examId).single();
          if (data && !error) loadedTest = data as TestRow;
        } catch { /* offline / network error */ }

        if (!loadedTest) {
          try {
            const c = await db.testsCache.get(examId);
            if (c) loadedTest = { id: c.id, title: c.title, description: null, raw_markdown: c.raw_markdown, duration_minutes: c.duration_minutes, start_at: null, end_at: null, passing_grade: c.passing_grade ?? 70, show_answer: true, created_by: null, created_at: new Date(c.cachedAt).toISOString() };
          } catch { /* ignore */ }
        }
        if (loadedTest) {
          setTest(loadedTest);
          try {
            setQuestions(parseMarkdown(loadedTest.raw_markdown));
          } catch (err) {
            console.error(`[useExamReviewVM] Failed to parse exam markdown for test ${loadedTest.id}:`, err);
          }
        }
        let resolvedAttempt: AttemptRow | null = null;
        const urlAttemptId = searchParams?.get('attemptId');
        const studentId = getStoredStudentId();

        if (urlAttemptId) {
          try {
            const { data, error } = await supabase.from('attempts').select('*').eq('id', urlAttemptId).single();
            if (data && !error) resolvedAttempt = data as AttemptRow;
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt) {
          const finishedAttemptId = localStorage.getItem(`exaprep_finished_${examId}`);
          if (finishedAttemptId) {
            if (finishedAttemptId.startsWith('offline_')) {
              const payload = await getOfflinePayload(examId, studentId);
              if (payload) resolvedAttempt = parseAttemptPayload(payload, finishedAttemptId, examId);
            } else {
              try {
                const { data, error } = await supabase.from('attempts').select('*').eq('id', finishedAttemptId).single();
                if (data && !error && (!studentId || !data.student_id || data.student_id === studentId)) resolvedAttempt = data as AttemptRow;
              } catch { /* ignore */ }
            }
          }
        }
        if (!resolvedAttempt) {
          try {
            const raw = localStorage.getItem(`exaprep_offline_sync_${examId}`);
            if (raw) {
              const parsed = JSON.parse(raw);
              if (!studentId || !parsed.student_id || parsed.student_id === studentId) resolvedAttempt = parseAttemptPayload(parsed, 'offline_' + Date.now(), examId);
            }
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt) {
          try {
            const q = db.offlineSubmissions.where('examId').equals(examId);
            const item = studentId ? await q.filter((s) => s.studentId === studentId || s.payload?.student_id === studentId).last() : await q.last();
            if (item?.payload) {
              const payload = typeof item.payload === 'string' ? JSON.parse(item.payload) : item.payload;
              if (payload) resolvedAttempt = parseAttemptPayload(payload, 'offline_' + (item.createdAt || Date.now()), examId);
            }
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt && studentId) {
          try {
            const { data, error } = await supabase.from('attempts').select('*').eq('test_id', examId).eq('student_id', studentId).order('finished_at', { ascending: false }).limit(1).maybeSingle();
            if (data && !error) resolvedAttempt = data as AttemptRow;
          } catch { /* ignore */ }
        }
        if (resolvedAttempt) {
          setAttempt(resolvedAttempt);
          setAccessDenied(false);
        } else {
          const activeExam = localStorage.getItem(`exaprep_exam_${examId}`);
          if (activeExam) {
            setIsExamActive(true);
          } else {
            const cachedSession = await db.sessions.get(examId).catch(() => null);
            if (cachedSession && (!studentId || !cachedSession.studentId || cachedSession.studentId === studentId)) {
              setIsExamActive(true);
            } else {
              setAccessDenied(true);
            }
          }
        }
      } catch (err) {
        console.error('useExamReviewVM load error:', err);
        setAccessDenied(true);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [examId, searchParams]);

  const responses = (attempt?.responses ?? {}) as Record<string, string>;
  const feedbackMode = (test?.show_answer ? 'graded' : 'neutral') as 'graded' | 'neutral';

  return { test, attempt, questions, loading, isExamActive, accessDenied, responses, feedbackMode, router };
}

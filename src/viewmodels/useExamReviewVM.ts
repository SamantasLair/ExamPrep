import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import * as supabaseMod from '@/lib/supabase';
import { parseMarkdown } from '@/lib/parser';
import { db } from '@/lib/db';
import type { Question, TestRow, AttemptRow } from '@/lib/types';

const { supabase } = supabaseMod;

const ACCESS_DENIED_MSG = 'Akses pembahasan ditolak: Anda belum menyelesaikan ujian ini.';

const parseAttemptPayload = (p: Record<string, unknown>, id: string, examId: string): AttemptRow => ({
  id, test_id: (p.test_id as string) || examId, student_id: (p.student_id as string) || '',
  responses: (p.responses as Record<string, string>) || {},
  tips_used: p.tips_used as Record<string, { theory: number; practice: number }> | undefined,
  score: (p.score as number) ?? 0, status: 'finished', started_at: p.started_at as string | undefined,
  finished_at: (p.finished_at as string) || new Date().toISOString(),
  violation_count: (p.violation_count as number) ?? 0,
  offline_sync_at: (p.offline_sync_at as string) || new Date().toISOString(),
});

const getStoredStudentId = (): string | null => {
  try { return JSON.parse(localStorage.getItem('exaprep_student') || '')?.id ?? null; } catch { return null; }
};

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
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const studentId = getStoredStudentId();
        const urlAttemptId = searchParams?.get('attemptId');
        let useServerReviewApi = (process.env.NEXT_PUBLIC_DATA_MODE || '').toLowerCase() === 'global' && process.env.NEXT_PUBLIC_USE_MOCK !== 'true';
        try {
          if ('isMockMode' in supabaseMod) {
            useServerReviewApi = !(supabaseMod as { isMockMode: boolean }).isMockMode;
          }
        } catch { /* Partial Vitest mock fallback */ }
        const useDirectClient = !useServerReviewApi;

        if (!useDirectClient && studentId) {
          try {
            const url = `/api/exam/${examId}/review?studentId=${encodeURIComponent(studentId)}${urlAttemptId ? `&attemptId=${encodeURIComponent(urlAttemptId)}` : ''}`;
            const res = await fetch(url);
            if (res.status === 403) {
              setError(ACCESS_DENIED_MSG);
              setAccessDenied(true);
              return;
            }
            if (res.ok) {
              const payload = (await res.json()) as { test?: TestRow; attempt?: AttemptRow; questions?: Question[] };
              if (payload.test) setTest(payload.test);
              if (payload.attempt) setAttempt(payload.attempt);
              setQuestions(Array.isArray(payload.questions) ? payload.questions : []);
              setAccessDenied(false);
              setError(null);
              return;
            }
            const errBody = await res.json().catch(() => ({})) as { error?: string };
            setError(errBody.error || 'Gagal memuat pembahasan ujian.');
            setAccessDenied(true);
            return;
          } catch {
            // Network/offline failure in global mode falls through to Dexie/localStorage fallback
          }
        }

        let loadedTest: TestRow | null = null;
        const [sbTest, cachedTest, cachedSession, offlineItem] = await Promise.all([
          useDirectClient
            ? Promise.resolve(supabase.from('tests').select('*').eq('id', examId).single()).catch(() => ({ data: null, error: true }))
            : Promise.resolve({ data: null, error: null }),
          db.testsCache.get(examId).catch(() => null),
          db.sessions.get(examId).catch(() => null),
          db.offlineSubmissions.where('examId').equals(examId).filter((s) => !studentId || s.studentId === studentId || s.payload?.student_id === studentId).last().catch(() => null),
        ]);

        if (sbTest && 'data' in sbTest && sbTest.data) loadedTest = sbTest.data as TestRow;
        else if (cachedTest) {
          loadedTest = {
            id: cachedTest.id, title: cachedTest.title, description: null, raw_markdown: cachedTest.raw_markdown,
            duration_minutes: cachedTest.duration_minutes, start_at: null, end_at: null,
            passing_grade: cachedTest.passing_grade ?? 70, show_answer: true, created_by: null,
            created_at: new Date(cachedTest.cachedAt).toISOString(),
          };
        }

        if (loadedTest) {
          setTest(loadedTest);
          try { setQuestions(parseMarkdown(loadedTest.raw_markdown)); }
          catch (err) { console.error(`[useExamReviewVM] Markdown parse fail ${loadedTest.id}:`, err); }
        }

        let resolvedAttempt: AttemptRow | null = null;

        if (urlAttemptId && useDirectClient) {
          try {
            const { data } = await supabase.from('attempts').select('*').eq('id', urlAttemptId).single();
            if (data) resolvedAttempt = data as AttemptRow;
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt) {
          const finishedId = localStorage.getItem(`exaprep_finished_${examId}`);
          if (finishedId?.startsWith('offline_')) {
            const payload = await getOfflinePayload(examId, studentId);
            if (payload) resolvedAttempt = parseAttemptPayload(payload, finishedId, examId);
          } else if (finishedId && useDirectClient) {
            try {
              const { data } = await supabase.from('attempts').select('*').eq('id', finishedId).single();
              if (data && (!studentId || !data.student_id || data.student_id === studentId)) resolvedAttempt = data as AttemptRow;
            } catch { /* ignore */ }
          }
        }
        if (!resolvedAttempt) {
          try {
            const raw = localStorage.getItem(`exaprep_offline_sync_${examId}`);
            if (raw) {
              const p = JSON.parse(raw);
              if (!studentId || !p.student_id || p.student_id === studentId) resolvedAttempt = parseAttemptPayload(p, 'offline_' + Date.now(), examId);
            }
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt && offlineItem?.payload) {
          try {
            const p = typeof offlineItem.payload === 'string' ? JSON.parse(offlineItem.payload) : offlineItem.payload;
            if (p) resolvedAttempt = parseAttemptPayload(p, 'offline_' + (offlineItem.createdAt || Date.now()), examId);
          } catch { /* ignore */ }
        }
        if (!resolvedAttempt && studentId && useDirectClient) {
          try {
            const { data } = await supabase.from('attempts').select('*').eq('test_id', examId).eq('student_id', studentId).order('finished_at', { ascending: false }).limit(1).maybeSingle();
            if (data) resolvedAttempt = data as AttemptRow;
          } catch { /* ignore */ }
        }
        if (resolvedAttempt) {
          setAttempt(resolvedAttempt);
          setAccessDenied(false);
          setError(null);
        } else {
          let activeLocal = false;
          const activeRaw = localStorage.getItem(`exaprep_exam_${examId}`);
          if (activeRaw) {
            try {
              const parsed = JSON.parse(activeRaw) as { studentId?: string };
              activeLocal = !studentId || !parsed?.studentId || parsed.studentId === studentId;
            } catch {
              activeLocal = !studentId;
            }
          }
          if (activeLocal) {
            setIsExamActive(true);
          } else {
            const cs = cachedSession ?? (await db.sessions.get(examId).catch(() => null));
            const valid = !!(cs && (!studentId || !cs.studentId || cs.studentId === studentId));
            setIsExamActive(valid);
            setAccessDenied(!valid);
            setError(valid ? null : ACCESS_DENIED_MSG);
          }
        }
      } catch (err) {
        console.error('useExamReviewVM load error:', err);
        setAccessDenied(true);
        setError(ACCESS_DENIED_MSG);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [examId, searchParams]);

  return {
    test, attempt, questions, loading, isExamActive, accessDenied, error,
    responses: (attempt?.responses ?? {}) as Record<string, string>,
    feedbackMode: (test?.show_answer ? 'graded' : 'neutral') as 'graded' | 'neutral',
    router,
  };
}

import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase, isMockMode, isLocalLanMode } from '@/lib/supabase';
import { db, type ExamSessionCache } from '@/lib/db';
import type { TestRow, StudentRow } from '@/lib/types';
import type { ExamPackageItem } from '@/components/student/portal/types';

type TestListItem = TestRow & { question_count?: number };

interface PortalTelemetry {
  averageScore: number;
  hasAttempts: boolean;
  scoreTrendText: string;
}

const EMPTY_TELEMETRY: PortalTelemetry = {
  averageScore: 0,
  hasAttempts: false,
  scoreTrendText: 'Belum ada riwayat nilai',
};

/**
 * Collapses duplicate attempt rows for the same `(test_id, score)` that share
 * `id`, belong to the same exam session (`started_at` within 2s), or have
 * `finished_at` timestamps within 60 seconds of each other, preserving the
 * earliest row.
 */
export function deduplicateStudentAttempts<
  T extends { id?: string | null; test_id: string; score?: number | null; started_at?: string | null; finished_at?: string | null }
>(rows: T[]): T[] {
  const seenIds = new Set<string>();
  const kept: T[] = [];

  const normalizeScore = (val: number | null | undefined) =>
    val === null || val === undefined ? null : Number(val);

  for (const row of rows) {
    if (row.id) {
      if (seenIds.has(row.id)) continue;
      seenIds.add(row.id);
    }

    const rowScore = normalizeScore(row.score);
    const rowStart = row.started_at ? new Date(row.started_at).getTime() : NaN;
    const rowFinish = row.finished_at ? new Date(row.finished_at).getTime() : NaN;

    const isDuplicate = kept.some((existing) => {
      if (existing.test_id !== row.test_id || normalizeScore(existing.score) !== rowScore) {
        return false;
      }

      const existingStart = existing.started_at ? new Date(existing.started_at).getTime() : NaN;
      if (!Number.isNaN(rowStart) && !Number.isNaN(existingStart) && Math.abs(rowStart - existingStart) <= 2000) {
        return true;
      }

      if (Number.isNaN(rowFinish) || !existing.finished_at) {
        return (existing.finished_at ?? null) === (row.finished_at ?? null);
      }
      const existingFinish = new Date(existing.finished_at).getTime();
      if (Number.isNaN(existingFinish)) {
        return (existing.finished_at ?? null) === (row.finished_at ?? null);
      }
      return Math.abs(rowFinish - existingFinish) <= 60_000;
    });

    if (!isDuplicate) {
      kept.push(row);
    }
  }

  return kept;
}

function computeTelemetry(rows: Array<{ score?: number | null }>): PortalTelemetry {
  const scores = rows.map((r) => r.score).filter((v): v is number => typeof v === 'number');
  if (scores.length === 0) return EMPTY_TELEMETRY;
  const averageScore = Math.round((scores.reduce((sum, val) => sum + val, 0) / scores.length) * 10) / 10;
  if (scores.length >= 2) {
    const diff = Math.round((scores[scores.length - 1] - scores[scores.length - 2]) * 10) / 10;
    return { averageScore, hasAttempts: true, scoreTrendText: `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pt dari simulasi sebelumnya` };
  }
  return { averageScore, hasAttempts: true, scoreTrendText: `${scores.length} simulasi telah diselesaikan` };
}

export function useStudentPortalVM() {
  const [tests, setTests] = useState<TestListItem[]>([]);
  const [sessions, setSessions] = useState<ExamSessionCache[]>([]);
  const [completedExamIds, setCompletedExamIds] = useState<Set<string>>(new Set());
  const [telemetry, setTelemetry] = useState<PortalTelemetry>(EMPTY_TELEMETRY);
  const [loading, setLoading] = useState(true);
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);

  const loadData = useCallback(async () => {
    try {
      const savedStr = typeof window !== 'undefined' ? localStorage.getItem('exaprep_student') : null;
      let currStudent: StudentRow | null = null;
      if (savedStr) {
        try { currStudent = JSON.parse(savedStr); setStudent(currStudent); } catch {}
      }
      const sid = currStudent?.id;
      const fetchTests = async (): Promise<TestListItem[]> => {
        if (!isMockMode && !isLocalLanMode) {
          try {
            const res = await fetch('/api/exam/list', { cache: 'no-store' });
            if (res.ok) {
              const json = await res.json();
              if (Array.isArray(json?.data)) return json.data as TestListItem[];
            }
          } catch {
            // Fall through to Supabase metadata query
          }
        }
        const testsRes = await supabase
          .from('tests')
          .select('id, title, description, duration_minutes, start_at, end_at, passing_grade, created_at')
          .order('created_at', { ascending: false });
        return (testsRes.data as TestListItem[]) || [];
      };

      const [loadedTests, rawSessions, rawSubs, attRes] = await Promise.all([
        fetchTests(),
        sid ? db.sessions.toArray().catch(() => []) : Promise.resolve([]),
        sid ? db.offlineSubmissions.toArray().catch(() => []) : Promise.resolve([]),
        sid
          ? Promise.resolve(supabase.from('attempts').select('id, test_id, score, started_at, finished_at').eq('student_id', sid).eq('status', 'finished').order('finished_at', { ascending: true })).catch(() => ({ data: null }))
          : Promise.resolve({ data: null }),
      ]);
      setTests(loadedTests);
      setSessions(sid ? rawSessions.filter((s) => s.studentId === sid) : []);
      const completed = new Set<string>(
        sid ? rawSubs.filter((s) => s.studentId === sid || s.payload?.student_id === sid).map((s) => s.examId) : []
      );
      const rawAttRows = (attRes?.data || []) as Array<{ id?: string | null; test_id: string; score?: number | null; started_at?: string | null; finished_at?: string | null }>;
      const attRows = deduplicateStudentAttempts(rawAttRows);
      attRows.forEach((a) => completed.add(a.test_id));
      setCompletedExamIds(completed);
      setTelemetry(computeTelemetry(attRows));
    } catch (err) {
      console.warn('[useStudentPortalVM] Load error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadData(); }, [loadData]);

  const handleLogin = (s: StudentRow) => {
    localStorage.setItem('exaprep_student', JSON.stringify(s));
    setStudent(s);
    setShowWelcome(true);
    loadData();
  };

  const handleLogout = () => {
    localStorage.removeItem('exaprep_student');
    setStudent(null);
    setSessions([]);
    setCompletedExamIds(new Set());
    setTelemetry(EMPTY_TELEMETRY);
  };

  const resetExamSession = useCallback(async (examId: string) => {
    try {
      await db.sessions.delete(examId);
      if (typeof window !== 'undefined') {
        localStorage.removeItem(`exaprep_exam_${examId}`);
        if (student?.id) localStorage.removeItem(`exaprep_exam_${examId}_${student.id}`);
      }
      setSessions((prev) => prev.filter((s) => s.examId !== examId));
    } catch (err) {
      console.error('[useStudentPortalVM] Reset session error:', err);
    }
  }, [student?.id]);

  const categorized = useMemo(() => {
    const now = new Date();
    const res = { available: [] as TestRow[], daily: [] as TestRow[], upcoming: [] as TestRow[], past: [] as TestRow[] };
    for (const t of tests) {
      const s = t.start_at ? new Date(t.start_at) : null;
      const e = t.end_at ? new Date(t.end_at) : null;
      if (!s && !e) res.available.push(t);
      else if (s && e) (now >= s && now <= e ? res.daily : now < s ? res.upcoming : res.past).push(t);
      else if (s) (now >= s ? res.daily : res.upcoming).push(t);
      else if (e) (now <= e ? res.daily : res.past).push(t);
    }
    return res;
  }, [tests]);

  const examPackages = useMemo<ExamPackageItem[]>(() => tests.map((t) => {
    const isCompleted = completedExamIds.has(t.id);
    const session = sessions.find((s) => s.examId === t.id);
    const isScheduled = !!(t.start_at || t.end_at);
    const totalQ = typeof t.question_count === 'number' && t.question_count > 0 ? t.question_count : 50;
    const answeredCount = isCompleted ? totalQ : session ? Object.keys(session.answers || {}).length : 0;
    const state: ExamPackageItem['state'] = isCompleted ? 'completed' : session ? 'in_progress' : 'not_started';
    const progressPercent = isCompleted ? 100 : session && totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;
    const remainingMinutes = !isCompleted && session?.timeLeft ? Math.max(1, Math.round(session.timeLeft / 60)) : t.duration_minutes || 60;
    return {
      id: t.id, title: t.title,
      description: t.description || 'Simulasi ujian akademik terstandarisasi untuk evaluasi pemahaman materi.',
      badgeLabel: isScheduled ? 'Simulasi Terjadwal' : 'Latihan Publik',
      badgeType: isScheduled ? 'scheduled' : 'public',
      durationMinutes: t.duration_minutes || 60, totalQuestions: totalQ,
      tags: isScheduled ? ['Tryout Nasional', 'Sistem IRT Terkalibrasi'] : ['Penalaran & Logika', 'Latihan Mandiri'],
      kkm: t.passing_grade || 70, state, answeredCount, progressPercent, remainingMinutes,
    };
  }), [tests, sessions, completedExamIds]);

  return {
    tests, examPackages, loading, student, showWelcome,
    ...telemetry,
    setShowWelcome, handleLogin, handleLogout, resetExamSession, categorized,
  };
}

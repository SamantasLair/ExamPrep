import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import { db, type ExamSessionCache } from '@/lib/db';
import type { TestRow, StudentRow } from '@/lib/types';
import { type ExamPackageItem, FALLBACK_EXAMS } from '@/components/student/portal/types';

export function useStudentPortalVM() {
  const [tests, setTests] = useState<TestRow[]>([]);
  const [sessions, setSessions] = useState<ExamSessionCache[]>([]);
  const [completedExamIds, setCompletedExamIds] = useState<Set<string>>(new Set());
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

      const [testsRes, localSessions, localSubmissions] = await Promise.all([
        supabase.from('tests').select('id, title, description, duration_minutes, start_at, end_at, passing_grade, created_at').order('created_at', { ascending: false }),
        db.sessions.toArray().catch(() => []),
        db.offlineSubmissions.toArray().catch(() => []),
      ]);

      if (testsRes.data) setTests(testsRes.data as TestRow[]);
      setSessions(localSessions);

      const completed = new Set<string>(localSubmissions.map((s) => s.examId));
      if (currStudent?.id) {
        const { data: att } = await supabase.from('attempts').select('test_id').eq('student_id', currStudent.id);
        att?.forEach((a: { test_id: string }) => completed.add(a.test_id));
      }
      setCompletedExamIds(completed);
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
  };

  const resetExamSession = useCallback(async (examId: string) => {
    try {
      await db.sessions.delete(examId);
      setSessions((prev) => prev.filter((s) => s.examId !== examId));
    } catch (err) {
      console.error('[useStudentPortalVM] Reset session error:', err);
    }
  }, []);

  const categorized = useMemo(() => {
    const now = new Date();
    const res = { available: [] as TestRow[], daily: [] as TestRow[], upcoming: [] as TestRow[], past: [] as TestRow[] };
    for (const t of tests) {
      const s = t.start_at ? new Date(t.start_at) : null;
      const e = t.end_at ? new Date(t.end_at) : null;
      if (!s && !e) res.available.push(t);
      else if (s && e) {
        if (now >= s && now <= e) res.daily.push(t);
        else if (now < s) res.upcoming.push(t);
        else res.past.push(t);
      } else if (s) {
        if (now >= s) res.daily.push(t);
        else res.upcoming.push(t);
      } else if (e) {
        if (now <= e) res.daily.push(t);
        else res.past.push(t);
      }
    }
    return res;
  }, [tests]);

  const examPackages = useMemo<ExamPackageItem[]>(() => {
    if (tests.length === 0) {
      return FALLBACK_EXAMS.map((item) => {
        const session = sessions.find((s) => s.examId === item.id);
        if (session) {
          const answered = Object.keys(session.answers || {}).length;
          const pct = Math.round((answered / item.totalQuestions) * 100);
          return { ...item, state: 'in_progress', answeredCount: answered, progressPercent: pct };
        }
        return item;
      });
    }

    return tests.map((t) => {
      const isCompleted = completedExamIds.has(t.id);
      const session = sessions.find((s) => s.examId === t.id);
      const isScheduled = !!(t.start_at || t.end_at);
      const totalQ = t.duration_minutes ? Math.max(20, Math.round(t.duration_minutes * 0.8)) : 50;

      let state: ExamPackageItem['state'] = 'not_started';
      let answeredCount = 0;
      let progressPercent = 0;
      let remainingMinutes = t.duration_minutes || 60;

      if (isCompleted) {
        state = 'completed';
        progressPercent = 100;
        answeredCount = totalQ;
      } else if (session) {
        state = 'in_progress';
        answeredCount = Object.keys(session.answers || {}).length;
        progressPercent = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;
        if (session.timeLeft) remainingMinutes = Math.max(1, Math.round(session.timeLeft / 60));
      }

      return {
        id: t.id,
        title: t.title,
        description: t.description || 'Simulasi ujian akademik terstandarisasi untuk evaluasi pemahaman materi.',
        badgeLabel: isScheduled ? 'Simulasi Terjadwal' : 'Latihan Publik',
        badgeType: isScheduled ? 'scheduled' : 'public',
        durationMinutes: t.duration_minutes || 60,
        totalQuestions: totalQ,
        tags: isScheduled ? ['Tryout Nasional', 'Sistem IRT Terkalibrasi'] : ['Penalaran & Logika', 'Latihan Mandiri'],
        kkm: t.passing_grade || 70,
        state,
        answeredCount,
        progressPercent,
        remainingMinutes,
      };
    });
  }, [tests, sessions, completedExamIds]);

  return {
    tests, examPackages, loading, student, showWelcome,
    setShowWelcome, handleLogin, handleLogout, resetExamSession, categorized,
  };
}

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { AttemptRow, TestRow, StudentRow } from '@/lib/types';
import { deduplicateStudentAttempts } from '@/viewmodels/useStudentPortalVM';

export interface EnrichedAttempt extends AttemptRow {
  tests: TestRow;
}

export function useStudentDashboardVM(studentId: string) {
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [attempts, setAttempts] = useState<EnrichedAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function loadData() {
      if (!studentId) return;
      
      setLoading(true);
      setError('');

      try {
        // Fetch student profile
        const { data: studentData, error: studentErr } = await supabase
          .from('students')
          .select('*')
          .eq('id', studentId)
          .single();

        if (!active) return;

        if (studentErr || !studentData) {
          setError('Data siswa tidak ditemukan.');
          setLoading(false);
          return;
        }
        setStudent(studentData as StudentRow);

        // Fetch attempts joined with test
        const { data: attemptsData, error: attemptsErr } = await supabase
          .from('attempts')
          .select('id, test_id, student_id, score, started_at, finished_at, violation_count, offline_sync_at, tests(title, passing_grade)')
          .eq('student_id', studentId)
          .eq('status', 'finished')
          .order('finished_at', { ascending: true }) // Chronological order for charts
          .limit(100);

        if (!active) return;

        if (!attemptsErr && attemptsData) {
          setAttempts(deduplicateStudentAttempts(attemptsData as unknown as EnrichedAttempt[]));
        }
      } catch (err: unknown) {
        if (active) setError(err instanceof Error ? err.message : String(err));
      } finally {
        if (active) setLoading(false);
      }
    }

    loadData();
    return () => { active = false; };
  }, [studentId]);

  return {
    student,
    attempts,
    loading,
    error
  };
}

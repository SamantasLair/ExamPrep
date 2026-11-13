import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

export interface AttemptListItem {
  id: string;
  test_id: string;
  student_id: string;
  score: number | null;
  status: string;
  finished_at: string | null;
  tests?: { title: string } | null;
}

export function useAdminAttempts() {
  const [attemptList, setAttemptList] = useState<AttemptListItem[]>([]);

  const loadAttempts = useCallback(async () => {
    const { data } = await supabase
      .from('attempts')
      .select('id, test_id, student_id, score, status, finished_at, tests(title)')
      .order('finished_at', { ascending: false })
      .limit(50);
    if (data) setAttemptList(data as unknown as AttemptListItem[]);
  }, []);

  const handleDeleteAttempt = useCallback(async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus riwayat pengerjaan ini?')) return;
    await supabase.from('attempts').delete().eq('id', id);
    await loadAttempts();
  }, [loadAttempts]);

  return {
    attemptList,
    setAttemptList,
    loadAttempts,
    handleDeleteAttempt,
  };
}

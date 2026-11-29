import { useState, useCallback, useRef, useEffect } from 'react';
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
  const requestIdRef = useRef(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const inFlightRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      abortControllerRef.current?.abort();
    };
  }, []);

  const loadAttempts = useCallback(async () => {
    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const requestId = ++requestIdRef.current;

    try {
      const baseQuery = supabase
        .from('attempts')
        .select('id, test_id, student_id, score, status, finished_at, tests(title)')
        .order('finished_at', { ascending: false })
        .limit(50);

      const maybeAbortable = baseQuery as unknown as {
        abortSignal?: (signal: AbortSignal) => typeof baseQuery;
      };
      const query =
        typeof maybeAbortable.abortSignal === 'function'
          ? maybeAbortable.abortSignal(controller.signal)
          : baseQuery;

      const { data, error } = await query;
      if (
        controller.signal.aborted ||
        !isMountedRef.current ||
        requestId !== requestIdRef.current
      ) {
        return;
      }
      if (error) {
        console.error('Failed to load attempts:', error.message);
        return;
      }
      if (Array.isArray(data)) {
        setAttemptList(data as unknown as AttemptListItem[]);
      }
    } catch (err) {
      if (
        controller.signal.aborted ||
        (err instanceof DOMException && err.name === 'AbortError')
      ) {
        return;
      }
      console.error('Failed to load attempts:', err);
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null;
      }
    }
  }, []);

  const handleDeleteAttempt = useCallback(
    async (id: string) => {
      if (inFlightRef.current) return;
      if (!window.confirm('Yakin ingin menghapus riwayat pengerjaan ini?')) return;

      inFlightRef.current = true;
      try {
        const res = await fetch('/api/admin/attempts', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id }),
        });

        let payload: { error?: unknown } | null = null;
        try {
          payload = (await res.json()) as { error?: unknown } | null;
        } catch {
          payload = null;
        }

        if (!res.ok) {
          const message =
            payload && typeof payload.error === 'string' && payload.error.trim().length > 0
              ? payload.error
              : `Gagal menghapus riwayat pengerjaan (HTTP ${res.status})`;
          console.error('Failed to delete attempt:', message);
          return;
        }

        await loadAttempts();
      } catch (err) {
        console.error('Failed to delete attempt:', err);
      } finally {
        inFlightRef.current = false;
      }
    },
    [loadAttempts]
  );

  return {
    attemptList,
    setAttemptList,
    loadAttempts,
    handleDeleteAttempt,
  };
}

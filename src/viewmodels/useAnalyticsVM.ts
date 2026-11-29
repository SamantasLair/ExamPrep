import { useState, useEffect, useRef } from 'react';
import { supabase, isLocalLanMode, isMockMode } from '@/lib/supabase';
import type { Question } from '@/lib/types';
import { parseMarkdown } from '@/lib/parser';

export interface ItemAnalysis {
  questionId: string;
  type: string;
  p: number; // Difficulty Index
  d: number; // Discrimination Index
  totalAttempts: number;
  correctAttempts: number;
  status: 'too_easy' | 'too_hard' | 'ideal';
  discriminationStatus: 'excellent' | 'good' | 'marginal' | 'poor';
}

export function useAnalyticsVM(testId: string | null) {
  const [analysis, setAnalysis] = useState<ItemAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;

    if (!testId) {
      setAnalysis([]);
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();
    const isGlobalMode = !isLocalLanMode && !isMockMode;

    async function analyze(activeTestId: string) {
      setLoading(true);
      setError('');

      try {
        let rawMarkdown: string;

        if (isGlobalMode) {
          const res = await fetch('/api/admin/tests?id=' + encodeURIComponent(activeTestId), {
            signal: controller.signal,
          });
          const json = await res.json().catch(() => null);

          if (!res.ok || json?.error) {
            const errMsg = typeof json?.error === 'string' && json.error
              ? json.error
              : 'Gagal mengambil soal ujian.';
            throw new Error(errMsg);
          }

          const row = Array.isArray(json?.data) ? json.data[0] : json?.data;
          if (!row || typeof row.raw_markdown !== 'string') {
            throw new Error('Gagal mengambil soal ujian.');
          }
          rawMarkdown = row.raw_markdown;
        } else {
          const { data: testData, error: testErr } = await supabase
            .from('tests')
            .select('raw_markdown')
            .eq('id', activeTestId)
            .single();

          if (testErr || !testData) throw new Error('Gagal mengambil soal ujian.');
          rawMarkdown = testData.raw_markdown;
        }

        if (controller.signal.aborted || requestId !== requestIdRef.current) return;

        let questions: Question[] = [];
        try {
          questions = parseMarkdown(rawMarkdown);
        } catch (e) {
          throw new Error('Gagal mem-parsing soal: ' + (e instanceof Error ? e.message : String(e)), { cause: e });
        }

        // Fetch IRT data from Server-Side RPC
        const { data: irtData, error: irtErr } = await supabase
          .rpc('calculate_irt', { p_test_id: activeTestId });

        if (controller.signal.aborted || requestId !== requestIdRef.current) return;

        if (irtErr) throw new Error('Gagal menghitung analitik di server: ' + irtErr.message);

        if (!irtData || irtData.length === 0) {
          setAnalysis([]);
          return;
        }

        // Map results
        interface IrtApiRow {
          question_id: string;
          p_score: number | string;
          d_score?: number | string;
          d_status?: 'excellent' | 'good' | 'marginal' | 'poor';
          total_count: number;
          correct_count: number;
        }

        const results: ItemAnalysis[] = (irtData as IrtApiRow[]).map((row) => {
          const q = questions.find(x => x.id.toString() === row.question_id);
          const p = typeof row.p_score === 'number' ? row.p_score : (parseFloat(String(row.p_score)) || 0);
          let status: 'too_easy' | 'too_hard' | 'ideal' = 'ideal';
          if (p < 0.3) status = 'too_hard';
          else if (p > 0.8) status = 'too_easy';

          const d = typeof row.d_score === 'number'
            ? row.d_score
            : (row.d_score !== undefined ? (parseFloat(String(row.d_score)) || 0) : 0);

          let discriminationStatus: 'excellent' | 'good' | 'marginal' | 'poor' = row.d_status || 'poor';
          if (!row.d_status) {
            if (d >= 0.4) discriminationStatus = 'excellent';
            else if (d >= 0.3) discriminationStatus = 'good';
            else if (d >= 0.2) discriminationStatus = 'marginal';
            else discriminationStatus = 'poor';
          }

          return {
            questionId: row.question_id,
            type: q ? q.type : 'MCQ',
            p,
            d,
            totalAttempts: row.total_count,
            correctAttempts: row.correct_count,
            status,
            discriminationStatus
          };
        });

        setAnalysis(results);
      } catch (err: unknown) {
        if (
          controller.signal.aborted ||
          requestId !== requestIdRef.current ||
          (err instanceof Error && err.name === 'AbortError')
        ) {
          return;
        }
        console.error('[useAnalyticsVM] Analytics computation error:', err);
        setError(err instanceof Error ? err.message : 'Terjadi kesalahan analitik.');
      } finally {
        if (requestId === requestIdRef.current && !controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    analyze(testId);

    return () => {
      controller.abort();
    };
  }, [testId]);

  return { analysis, loading, error };
}

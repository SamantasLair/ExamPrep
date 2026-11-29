import { useState, useCallback } from 'react';
import * as supabaseMod from '@/lib/supabase';
import type { TestRow, Question } from '@/lib/types';

interface TestFormInput {
  examTitle: string; examDescription: string; rawMarkdown: string;
  duration: number; passingGrade: number; startAt: string; endAt: string;
  showAnswer: boolean; immediateFeedback: boolean; enableProctoring?: boolean;
  enableTipPenalty: boolean; penaltyTheoryConfig: string; penaltyPracticeConfig: string;
}

async function parseJsonSafe<T>(res: Response): Promise<T | null> {
  if (typeof res.text === 'function') {
    const raw = await res.text();
    if (!raw) return null;
    try { return JSON.parse(raw) as T; } catch { return null; }
  }
  return typeof res.json === 'function' ? ((await res.json().catch(() => null)) as T | null) : null;
}

export function useAdminTests() {
  const [testList, setTestList] = useState<TestRow[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');
  const [refs] = useState(() => ({ requestId: 0, abortController: null as AbortController | null, inFlight: false }));

  const loadTests = useCallback(async () => {
    const reqId = ++refs.requestId;
    refs.abortController?.abort();
    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    refs.abortController = controller;
    const isGlobalMode = 'isLocalLanMode' in supabaseMod && 'isMockMode' in supabaseMod
      && supabaseMod.isLocalLanMode === false && supabaseMod.isMockMode === false;

    try {
      if (isGlobalMode) {
        const res = await fetch('/api/admin/tests', controller ? { signal: controller.signal } : undefined);
        const json = await parseJsonSafe<{ data?: unknown; error?: string | null }>(res);
        if (refs.requestId !== reqId) return;
        if (!res.ok || json?.error) {
          setSaveMsg(json?.error || `Gagal memuat daftar ujian (HTTP ${res.status}).`);
          return;
        }
        setTestList(Array.isArray(json?.data) ? (json.data as TestRow[]) : []);
        return;
      }

      const { data, error } = await supabaseMod.supabase.from('tests').select('*').order('created_at', { ascending: false }).limit(50);
      if (refs.requestId !== reqId) return;
      if (error) { setSaveMsg(error.message || 'Gagal memuat daftar ujian.'); return; }
      setTestList(Array.isArray(data) ? (data as TestRow[]) : []);
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
      if (refs.requestId !== reqId) return;
      setSaveMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan saat memuat ujian.');
    } finally {
      if (refs.abortController === controller) refs.abortController = null;
    }
  }, [refs]);

  const handleDeleteTest = useCallback(async (id: string) => {
    if (refs.inFlight || !window.confirm('Yakin ingin menghapus ujian ini secara permanen?')) return;
    refs.inFlight = true;
    try {
      const res = await fetch('/api/admin/tests', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const json = await parseJsonSafe<{ error?: string | null }>(res);
      if (!res.ok || json?.error) {
        setSaveMsg(json?.error || `Gagal menghapus ujian (HTTP ${res.status}).`);
        return;
      }
      await loadTests();
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan saat menghapus ujian.');
    } finally {
      refs.inFlight = false;
    }
  }, [loadTests, refs]);

  const handleSaveTest = useCallback(async (
    editId: string | null, testData: TestFormInput, questions: Question[], onSuccess?: () => void
  ) => {
    if (refs.inFlight) return;
    if (!testData.examTitle.trim()) { setSaveMsg('Judul ujian wajib diisi.'); return; }
    refs.inFlight = true;
    setSaving(true);
    setSaveMsg('');

    const correctAnswers: Record<string, string> = {};
    questions.forEach(q => {
      if (q.type === 'MCQ' && q.correctAnswer) correctAnswers[q.id.toString()] = q.correctAnswer;
    });

    const payload = {
      title: testData.examTitle.trim(),
      description: testData.examDescription.trim() || null,
      raw_markdown: testData.rawMarkdown,
      duration_minutes: testData.duration,
      passing_grade: testData.passingGrade,
      start_at: testData.startAt || null,
      end_at: testData.endAt || null,
      show_answer: testData.showAnswer,
      immediate_feedback: testData.immediateFeedback,
      enable_proctoring: Boolean(testData.enableProctoring),
      enable_tip_penalty: testData.enableTipPenalty,
      penalty_theory_config: testData.penaltyTheoryConfig,
      penalty_practice_config: testData.penaltyPracticeConfig,
      correct_answers: correctAnswers,
    };

    try {
      const res = await fetch('/api/admin/tests', {
        method: editId ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editId ? { id: editId, ...payload } : payload),
      });
      const json = await parseJsonSafe<{ data?: unknown; error?: string | null }>(res);
      const errorMessage = json?.error || (!res.ok ? `Gagal menyimpan ujian (HTTP ${res.status}).` : null);
      const data = json?.data;
      const rlsBlocked = !errorMessage && (!data || (Array.isArray(data) && data.length === 0));

      if (errorMessage) {
        setSaveMsg(errorMessage);
      } else if (rlsBlocked) {
        setSaveMsg('Gagal Menyimpan: RLS Supabase memblokir UPDATE/INSERT. Anda harus membuat Policy di dashboard Supabase milik Anda untuk tabel "tests".');
      } else {
        setSaveMsg('Ujian berhasil disimpan.');
        setTimeout(() => { setSaveMsg(''); if (onSuccess) onSuccess(); }, 1500);
      }
    } catch (err) {
      setSaveMsg(err instanceof Error ? err.message : 'Terjadi kesalahan jaringan saat menyimpan ujian.');
    } finally {
      refs.inFlight = false;
      setSaving(false);
    }
  }, [refs]);

  return {
    testList, setTestList, selectedTestId, setSelectedTestId,
    saving, setSaving, saveMsg, setSaveMsg,
    loadTests, handleDeleteTest, handleSaveTest,
  };
}

import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { TestRow, Question } from '@/lib/types';

export function useAdminTests() {
  const [testList, setTestList] = useState<TestRow[]>([]);
  const [selectedTestId, setSelectedTestId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState('');

  const loadTests = useCallback(async () => {
    const { data } = await supabase.from('tests').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setTestList(data as TestRow[]);
  }, []);

  const handleDeleteTest = useCallback(async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus ujian ini secara permanen?')) return;
    await supabase.from('tests').delete().eq('id', id);
    await loadTests();
  }, [loadTests]);

  const handleSaveTest = useCallback(async (
    editId: string | null,
    testData: {
      examTitle: string;
      examDescription: string;
      rawMarkdown: string;
      duration: number;
      passingGrade: number;
      startAt: string;
      endAt: string;
      showAnswer: boolean;
      immediateFeedback: boolean;
      enableTipPenalty: boolean;
      penaltyTheoryConfig: string;
      penaltyPracticeConfig: string;
    },
    questions: Question[],
    onSuccess?: () => void
  ) => {
    if (!testData.examTitle.trim()) {
      setSaveMsg('Judul ujian wajib diisi.');
      return;
    }
    setSaving(true);
    setSaveMsg('');

    const correctAnswers: Record<string, string> = {};
    questions.forEach(q => {
      if (q.type === 'MCQ' && q.correctAnswer) {
        correctAnswers[q.id.toString()] = q.correctAnswer;
      }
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
      enable_tip_penalty: testData.enableTipPenalty,
      penalty_theory_config: testData.penaltyTheoryConfig,
      penalty_practice_config: testData.penaltyPracticeConfig,
      correct_answers: correctAnswers
    };

    let errorObj = null;
    let rlsBlocked = false;

    if (editId) {
      const { data, error } = await supabase.from('tests').update(payload).eq('id', editId).select();
      errorObj = error;
      if (!error && (!data || data.length === 0)) rlsBlocked = true;
    } else {
      const { data, error } = await supabase.from('tests').insert(payload).select();
      errorObj = error;
      if (!error && (!data || data.length === 0)) rlsBlocked = true;
    }

    setSaving(false);
    if (errorObj) {
      setSaveMsg(errorObj.message);
    } else if (rlsBlocked) {
      setSaveMsg('Gagal Menyimpan: RLS Supabase memblokir UPDATE/INSERT. Anda harus membuat Policy di dashboard Supabase milik Anda untuk tabel "tests".');
    } else {
      setSaveMsg('Ujian berhasil disimpan.');
      setTimeout(() => {
        setSaveMsg('');
        if (onSuccess) onSuccess();
      }, 1500);
    }
  }, []);

  return {
    testList,
    setTestList,
    selectedTestId,
    setSelectedTestId,
    saving,
    setSaving,
    saveMsg,
    setSaveMsg,
    loadTests,
    handleDeleteTest,
    handleSaveTest,
  };
}

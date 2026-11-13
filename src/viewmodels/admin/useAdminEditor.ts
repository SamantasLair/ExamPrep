import { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { parseMarkdown } from '@/lib/parser';
import { useDebounce } from '@/hooks/useDebounce';
import type { Question, TestRow } from '@/lib/types';

export const SAMPLE_MARKDOWN = ``;

function getTodayRange() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return { start: `${y}-${m}-${d}T00:00`, end: `${y}-${m}-${d}T23:59` };
}

export function useAdminEditor() {
  const [editId, setEditId] = useState<string | null>(null);
  const [rawMarkdown, setRawMarkdown] = useState(SAMPLE_MARKDOWN);
  const debouncedMarkdown = useDebounce(rawMarkdown, 500);
  const [examTitle, setExamTitle] = useState('');
  const [examDescription, setExamDescription] = useState('');
  const [duration, setDuration] = useState(60);
  const [passingGrade, setPassingGrade] = useState(70);
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [isDaily, setIsDaily] = useState(false);
  const [showAnswer, setShowAnswer] = useState(true);
  const [immediateFeedback, setImmediateFeedback] = useState(false);
  const [enableTipPenalty, setEnableTipPenalty] = useState(false);
  const [penaltyTheoryConfig, setPenaltyTheoryConfig] = useState('10, 15, 20, 22, ...');
  const [penaltyPracticeConfig, setPenaltyPracticeConfig] = useState('15, 20, 25, 28, ...');
  const [showSettings, setShowSettings] = useState(false);
  const [currentPreviewIdx, setCurrentPreviewIdx] = useState(0);
  const [slideDir, setSlideDir] = useState<'left' | 'right'>('right');

  const previousMarkdownRef = useRef(debouncedMarkdown);

  const questions: Question[] = useMemo(() => {
    try {
      return parseMarkdown(debouncedMarkdown);
    } catch {
      return [];
    }
  }, [debouncedMarkdown]);

  // Adjust preview index safely if questions change
  const safePreviewIdx = questions.length === 0 ? 0 : Math.min(currentPreviewIdx, questions.length - 1);

  // Auto-Delete AI Error Watcher
  useEffect(() => {
    if (debouncedMarkdown.includes('[Delete this]') && !previousMarkdownRef.current.includes('[Delete this]')) {
      setTimeout(() => {
        const ok = window.confirm('Sistem mendeteksi tag "[Delete this]" (Kesalahan AI) di teks.\n\nApakah Anda ingin sistem menghapus otomatis soal-soal tersebut tanpa mengubah soal lainnya?');
        if (ok) {
          const parts = debouncedMarkdown.split(/(?=#\s*Q\d+\s*\((?:PILGAN|ESSAY)\)\s*)/i);
          const cleanedParts = parts.filter(part => !part.includes('[Delete this]'));
          setRawMarkdown(cleanedParts.join('').trimStart());
        }
      }, 50);
    }
    previousMarkdownRef.current = debouncedMarkdown;
  }, [debouncedMarkdown]);

  const handleDailyToggle = useCallback((checked: boolean) => {
    setIsDaily(checked);
    if (checked) {
      const { start, end } = getTodayRange();
      setStartAt(start);
      setEndAt(end);
    } else {
      setStartAt('');
      setEndAt('');
    }
  }, []);

  const resetEditor = useCallback(() => {
    setEditId(null);
    setExamTitle('');
    setExamDescription('');
    setRawMarkdown(SAMPLE_MARKDOWN);
    setDuration(60);
    setPassingGrade(70);
    setStartAt('');
    setEndAt('');
    setIsDaily(false);
    setShowAnswer(true);
    setImmediateFeedback(false);
    setEnableTipPenalty(false);
    setPenaltyTheoryConfig('10, 15, 20, 22, ...');
    setPenaltyPracticeConfig('15, 20, 25, 28, ...');
    setShowSettings(true);
  }, []);

  const loadTestIntoEditor = useCallback((t: TestRow) => {
    setEditId(t.id);
    setExamTitle(t.title);
    setExamDescription(t.description || '');
    setRawMarkdown(t.raw_markdown);
    setDuration(t.duration_minutes);
    setPassingGrade(t.passing_grade);
    setStartAt(t.start_at ? t.start_at.slice(0, 16) : '');
    setEndAt(t.end_at ? t.end_at.slice(0, 16) : '');
    setIsDaily(false);
    setShowAnswer(t.show_answer ?? true);
    setImmediateFeedback(t.immediate_feedback ?? false);
    setEnableTipPenalty(t.enable_tip_penalty ?? false);
    setPenaltyTheoryConfig(t.penalty_theory_config ?? '10, 15, 20, 22, ...');
    setPenaltyPracticeConfig(t.penalty_practice_config ?? '15, 20, 25, 28, ...');
    setShowSettings(true);
  }, []);

  return {
    editId,
    setEditId,
    rawMarkdown,
    setRawMarkdown,
    debouncedMarkdown,
    examTitle,
    setExamTitle,
    examDescription,
    setExamDescription,
    duration,
    setDuration,
    passingGrade,
    setPassingGrade,
    startAt,
    setStartAt,
    endAt,
    setEndAt,
    isDaily,
    setIsDaily,
    showAnswer,
    setShowAnswer,
    immediateFeedback,
    setImmediateFeedback,
    enableTipPenalty,
    setEnableTipPenalty,
    penaltyTheoryConfig,
    setPenaltyTheoryConfig,
    penaltyPracticeConfig,
    setPenaltyPracticeConfig,
    showSettings,
    setShowSettings,
    currentPreviewIdx: safePreviewIdx,
    setCurrentPreviewIdx,
    slideDir,
    setSlideDir,
    questions,
    handleDailyToggle,
    resetEditor,
    loadTestIntoEditor,
  };
}

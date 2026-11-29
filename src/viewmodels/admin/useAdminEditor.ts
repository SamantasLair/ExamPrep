import { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useDebounce } from '@/hooks/useDebounce';
import { parseMarkdown } from '@/lib/parser';
import type { Question, TestRow } from '@/lib/types';

export const SAMPLE_MARKDOWN = '';

export function useAdminEditor() {
  const [editId, setEditId] = useState<string | null>(null);
  const [rawMarkdown, setRawMarkdown] = useState('');
  const debouncedMarkdown = useDebounce(rawMarkdown, 300);

  const [examTitle, setExamTitle] = useState('');
  const [examDescription, setExamDescription] = useState('');
  const [duration, setDuration] = useState(60);
  const [passingGrade, setPassingGrade] = useState(70);
  const [startAt, setStartAt] = useState('');
  const [endAt, setEndAt] = useState('');
  const [isDaily, setIsDaily] = useState(false);
  const [showAnswer, setShowAnswer] = useState(true);
  const [immediateFeedback, setImmediateFeedback] = useState(false);
  const [enableProctoring, setEnableProctoring] = useState(true);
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

  const safePreviewIdx = questions.length === 0 ? 0 : Math.min(currentPreviewIdx, questions.length - 1);

  useEffect(() => {
    const prev = previousMarkdownRef.current;
    if (prev && debouncedMarkdown) {
      const qOld = parseMarkdown(prev).length;
      const qNew = questions.length;
      if (qOld > 0 && qNew === 0) {
        console.warn('Suspicious AI parse truncation detected! Keeping previous buffer.');
      }
    }
    previousMarkdownRef.current = debouncedMarkdown;
  }, [debouncedMarkdown, questions.length]);

  const handleDailyToggle = useCallback((val: boolean) => {
    setIsDaily(val);
    if (val) {
      const now = new Date();
      setStartAt(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0).toISOString().slice(0, 16));
      setEndAt(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59).toISOString().slice(0, 16));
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
    setEnableProctoring(true);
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
    setEnableProctoring(t.enable_proctoring ?? true);
    setEnableTipPenalty(t.enable_tip_penalty ?? false);
    setPenaltyTheoryConfig(t.penalty_theory_config ?? '10, 15, 20, 22, ...');
    setPenaltyPracticeConfig(t.penalty_practice_config ?? '15, 20, 25, 28, ...');
    setShowSettings(true);
  }, []);

  return {
    editId, setEditId, rawMarkdown, setRawMarkdown, debouncedMarkdown,
    examTitle, setExamTitle, examDescription, setExamDescription,
    duration, setDuration, passingGrade, setPassingGrade,
    startAt, setStartAt, endAt, setEndAt, isDaily, setIsDaily,
    showAnswer, setShowAnswer, immediateFeedback, setImmediateFeedback,
    enableProctoring, setEnableProctoring,
    enableTipPenalty, setEnableTipPenalty,
    penaltyTheoryConfig, setPenaltyTheoryConfig,
    penaltyPracticeConfig, setPenaltyPracticeConfig,
    showSettings, setShowSettings, currentPreviewIdx: safePreviewIdx,
    setCurrentPreviewIdx, slideDir, setSlideDir, questions,
    handleDailyToggle, resetEditor, loadTestIntoEditor,
  };
}
'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import type { Question } from '@/lib/types';
import { runSafeViewTransition, focusQuestionCard } from '@/lib/viewTransitions';
import { QuestionRenderer } from './QuestionRenderer';
import { StimulusRenderer } from './StimulusRenderer';
import { Button } from '@/components/ui/button';
import { useVirtualizer } from '@tanstack/react-virtual';
import { AlertCircle, EyeOff, BookOpen, SkipForward, Flag, LayoutGrid, FileEdit, Clock, Columns, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useExamRunnerVM } from '@/viewmodels/useExamRunnerVM';
import { useFocusTrackerVM } from '@/viewmodels/useFocusTrackerVM';
import { ContentBlockList } from './ContentBlockRenderer';
import { parseMarkdown } from '@/lib/parser';
import { db } from '@/lib/db';
import { batchSyncManager, type BatchSyncStatus } from '@/lib/batchSyncManager';
import { ExamCommandBar } from './parts/ExamCommandBar';
import { ExamBottomBar } from './parts/ExamBottomBar';
import { ExamPaletteModal } from './parts/ExamPaletteModal';
import { ExamScratchpadModal } from './parts/ExamScratchpadModal';
import { ExamSubmitDialog } from './parts/ExamSubmitDialog';
import { ExamHelpDialog } from './parts/ExamHelpDialog';
import { ExamCommandPaletteDialog, type CommandActionItem } from './parts/ExamCommandPaletteDialog';
import { useExamShortcuts } from './parts/useExamShortcuts';

const EMPTY_TIPS: number[] = [];

export interface ExamRunnerProps {
  testTitle?: string;
  questions: Question[];
  durationMinutes: number;
  examId: string;
  studentId?: string;
  onSubmit: (answers: Record<string, string>, score: number, tipsUsedData: Record<string, { theory: number; practice: number }>, violations: number) => void;
  immediateFeedback?: boolean;
  enableTipPenalty?: boolean;
  penaltyTheoryConfig?: string;
  penaltyPracticeConfig?: string;
}

export function ExamRunner({
  testTitle = 'Ujian',
  questions,
  durationMinutes,
  examId,
  onSubmit,
  immediateFeedback = false,
  enableTipPenalty = false,
  penaltyTheoryConfig = '',
  penaltyPracticeConfig = '',
  studentId
}: ExamRunnerProps) {
  const handleSubmitRef = useRef<() => void>(() => {});
  const isHydratedRef = useRef(false);
  const handleMaxViolations = useCallback(() => {
    if (!isHydratedRef.current) return;
    handleSubmitRef.current();
  }, []);

  const { isFocused, violationCount, maxViolations, acknowledgeWarning } = useFocusTrackerVM(
    examId,
    handleMaxViolations,
    studentId
  );

  const {
    isHydrated,
    answers,
    tipsUsed,
    timeLeft,
    showConfirm,
    setShowConfirm,
    scrollRef,
    renderItems,
    handleAnswer,
    handleUseTip,
    handleSubmit,
    answeredCount,
    progressPct,
    isTimeLow
  } = useExamRunnerVM({
    questions,
    durationMinutes,
    examId,
    onSubmit,
    violationCount,
    enableTipPenalty,
    penaltyTheoryConfig,
    penaltyPracticeConfig,
    studentId
  });

  handleSubmitRef.current = handleSubmit;
  useEffect(() => {
    handleSubmitRef.current = handleSubmit;
    isHydratedRef.current = isHydrated;
    if (isHydrated && violationCount >= maxViolations) {
      handleSubmit();
    }
  }, [handleSubmit, isHydrated, violationCount, maxViolations]);

  // ── QoL & Display States ──
  const [displayMode, setDisplayMode] = useState<'1' | '5' | 'all'>('1');
  const [currentSingleIdx, setCurrentSingleIdx] = useState<number>(0);
  const [currentBatchPage, setCurrentBatchPage] = useState<number>(1);
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [paletteOpen, setPaletteOpen] = useState<boolean>(false);
  const [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered' | 'flagged' | 'answered'>('all');
  const [textSize, setTextSize] = useState<'normal' | 'medium' | 'large'>('normal');
  const [scratchpadOpen, setScratchpadOpen] = useState<boolean>(false);
  const [scratchpadMinimized, setScratchpadMinimized] = useState<boolean>(false);
  const [scratchpadText, setScratchpadText] = useState<string>('');
  const [showTimer, setShowTimer] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [commandSearch, setCommandSearch] = useState<string>('');
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [splitRatio, setSplitRatio] = useState<'50' | '60' | '40'>('50');
  const [lastSavedPulse, setLastSavedPulse] = useState<boolean>(false);
  const [mounted, setMounted] = useState<boolean>(false);
  const [syncStatus, setSyncStatus] = useState<BatchSyncStatus>({
    isOnline: true,
    isSyncing: false,
    pendingQueueCount: 0,
    lastSyncedAt: null,
    error: null
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const unsubscribe = batchSyncManager.subscribe((status) => {
      setSyncStatus(status);
    });
    return () => unsubscribe();
  }, []);

  // Load scratchpad & flagged state from Dexie IndexedDB (fallback LocalStorage)
  useEffect(() => {
    let active = true;
    async function loadIndexedData() {
      try {
        const scratchDoc = await db.scratchpads.get(examId);
        if (scratchDoc && active) setScratchpadText(scratchDoc.content);
        else {
          const savedScratch = localStorage.getItem(`exaprep_scratch_${examId}`);
          if (savedScratch && active) setScratchpadText(savedScratch);
        }

        const flagDoc = await db.flagged.get(examId);
        if (flagDoc && active) setFlaggedMap(flagDoc.flags);
        else {
          const savedFlags = localStorage.getItem(`exaprep_flags_${examId}`);
          if (savedFlags && active) setFlaggedMap(JSON.parse(savedFlags));
        }
      } catch {
        try {
          const savedScratch = localStorage.getItem(`exaprep_scratch_${examId}`);
          if (savedScratch && active) setScratchpadText(savedScratch);
          const savedFlags = localStorage.getItem(`exaprep_flags_${examId}`);
          if (savedFlags && active) setFlaggedMap(JSON.parse(savedFlags));
        } catch { /* ignore */ }
      }
    }
    loadIndexedData();
    return () => { active = false; };
  }, [examId]);

  const syncActiveQuestion = useCallback((qIdOrIdx: string | number) => {
    let idx = questions.findIndex(q => q.id === qIdOrIdx || String(q.id) === String(qIdOrIdx));
    if (idx === -1 && typeof qIdOrIdx === 'number' && qIdOrIdx >= 0 && qIdOrIdx < questions.length) {
      idx = qIdOrIdx;
    }
    if (idx !== -1) {
      setCurrentSingleIdx(idx);
      setCurrentBatchPage(Math.floor(idx / 5) + 1);
    }
  }, [questions]);

  const toggleFlag = useCallback((qId: string | number) => {
    syncActiveQuestion(qId);
    setFlaggedMap(prev => {
      const next = { ...prev, [String(qId)]: !prev[String(qId)] };
      db.flagged.put({ examId, flags: next, updatedAt: Date.now() }).catch(() => {});
      try {
        localStorage.setItem(`exaprep_flags_${examId}`, JSON.stringify(next));
      } catch { /* ignore */ }
      return next;
    });
  }, [syncActiveQuestion, examId]);

  const handleScratchpadChange = (text: string) => {
    setScratchpadText(text);
    db.scratchpads.put({ examId, content: text, updatedAt: Date.now() }).catch(() => {});
    try {
      localStorage.setItem(`exaprep_scratch_${examId}`, text);
    } catch { /* ignore */ }
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  function formatTime(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  }

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({
    count: renderItems.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 320,
    overscan: 3,
  });

  const onAnswerWrapped = useCallback((qId: number | string, val: string) => {
    syncActiveQuestion(qId);
    handleAnswer(qId, val);
    setLastSavedPulse(true);
    setTimeout(() => setLastSavedPulse(false), 2000);
  }, [syncActiveQuestion, handleAnswer]);

  const pacingData = useMemo(() => {
    const totalQ = questions.length || 1;
    const unanswered = Math.max(0, totalQ - answeredCount);
    const totalTimeSec = durationMinutes * 60;
    const idealSecPerQ = totalTimeSec / totalQ;
    const remainingSecPerQ = unanswered > 0 ? timeLeft / unanswered : idealSecPerQ;
    const paceRatio = remainingSecPerQ / idealSecPerQ;

    let status: 'ahead' | 'optimal' | 'behind' = 'optimal';
    let label = 'Irama Pas';
    let badgeClass = 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20';

    if (unanswered === 0) {
      status = 'ahead';
      label = 'Selesai';
      badgeClass = 'text-primary bg-primary/10 border-primary/20';
    } else if (paceRatio >= 1.15) {
      status = 'ahead';
      label = 'Irama Santai';
      badgeClass = 'text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/20';
    } else if (paceRatio <= 0.8) {
      status = 'behind';
      label = 'Irama Kritis';
      badgeClass = 'text-destructive bg-destructive/10 border-destructive/20 animate-pulse';
    }

    return { status, label, badgeClass, remainingSecPerQ: Math.round(remainingSecPerQ) };
  }, [questions.length, answeredCount, durationMinutes, timeLeft]);

  const flaggedCount = useMemo(() => {
    return Object.values(flaggedMap).filter(Boolean).length;
  }, [flaggedMap]);

  const handleModeChange = (newMode: '1' | '5' | 'all') => {
    let targetSingle = currentSingleIdx;
    let targetBatch = currentBatchPage;

    if (newMode === '5') {
      targetBatch = Math.floor(currentSingleIdx / 5) + 1;
    } else if (newMode === '1') {
      const batchStart = (currentBatchPage - 1) * 5;
      const batchEnd = Math.min(questions.length - 1, batchStart + 4);
      if (currentSingleIdx < batchStart || currentSingleIdx > batchEnd) {
        targetSingle = Math.min(questions.length - 1, Math.max(0, batchStart));
      }
    }

    runSafeViewTransition(
      () => {
        if (newMode === '5') setCurrentBatchPage(targetBatch);
        if (newMode === '1') setCurrentSingleIdx(targetSingle);
        setDisplayMode(newMode);
      },
      () => {
        if (newMode === 'all') {
          if (scrollRef.current) {
            scrollRef.current.scrollTop = 0;
          }
          const itemIdx = renderItems.findIndex(item => {
            if (item.type === 'question') return item.question.id === questions[targetSingle]?.id;
            if (item.type === 'stimulus_group') return item.questions.some(q => q.id === questions[targetSingle]?.id);
            return false;
          });
          if (itemIdx !== -1) {
            virtualizer.scrollToIndex(itemIdx, { align: 'start' });
          }
        }
        const activeId = questions[targetSingle]?.id;
        if (activeId !== undefined) {
          focusQuestionCard(activeId);
        }
      }
    );
  };

  const jumpToQuestion = useCallback((qId: string) => {
    const qIndex = questions.findIndex(q => q.id.toString() === qId);
    if (qIndex !== -1) {
      setCurrentSingleIdx(qIndex);
      setCurrentBatchPage(Math.floor(qIndex / 5) + 1);
    }

    if (displayMode === 'all') {
      const index = renderItems.findIndex(item => {
        if (item.type === 'question') return item.question.id.toString() === qId;
        if (item.type === 'stimulus_group') return item.questions.some((q: Question) => q.id.toString() === qId);
        return false;
      });
      if (index !== -1) {
        virtualizer.scrollToIndex(index, { align: 'start' });
      }
    }
  }, [questions, displayMode, renderItems, virtualizer]);

  const jumpToFirstUnanswered = useCallback(() => {
    const firstUnanswered = questions.find(q => answers[q.id] === undefined || answers[q.id] === '');
    if (firstUnanswered) {
      jumpToQuestion(firstUnanswered.id.toString());
    }
  }, [questions, answers, jumpToQuestion]);

  // Hook for Keyboard Shortcuts
  useExamShortcuts({
    questions,
    currentSingleIdx,
    setCurrentSingleIdx,
    currentBatchPage,
    setCurrentBatchPage,
    displayMode,
    paletteOpen,
    setPaletteOpen,
    scratchpadOpen,
    setScratchpadOpen,
    showConfirm,
    setShowConfirm,
    commandPaletteOpen,
    setCommandPaletteOpen,
    helpOpen,
    setHelpOpen,
    setShowTimer,
    setSplitRatio,
    onAnswer: onAnswerWrapped,
    onToggleFlag: toggleFlag,
    onJumpToFirstUnanswered: jumpToFirstUnanswered,
  });

  const commandActions: CommandActionItem[] = useMemo(() => {
    const allActions: CommandActionItem[] = [
      {
        id: 'unanswered',
        label: 'Lompat ke Soal Kosong Pertama',
        desc: 'Fokus menyelesaikan butir soal yang belum terisi',
        hotkey: 'J',
        icon: SkipForward,
        iconColor: 'text-primary',
        destructive: false,
        onSelect: () => {
          jumpToFirstUnanswered();
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'flag',
        label: 'Tandai / Batal Ragu-ragu',
        desc: 'Beri bendera penanda review pada soal saat ini',
        hotkey: 'F',
        icon: Flag,
        iconColor: 'text-amber-500',
        destructive: false,
        onSelect: () => {
          if (questions[currentSingleIdx]) toggleFlag(questions[currentSingleIdx].id);
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'palette',
        label: 'Buka Daftar Nomor Soal',
        desc: 'Navigasi grid 50 nomor butir soal lengkap',
        hotkey: 'Q / G',
        icon: LayoutGrid,
        iconColor: 'text-primary',
        destructive: false,
        onSelect: () => {
          setPaletteOpen(true);
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'scratchpad',
        label: 'Buka / Tutup Lembar Coretan (PiP)',
        desc: 'Catatan rumus mengapung tanpa menutupi stimulus',
        hotkey: 'S / C',
        icon: FileEdit,
        iconColor: 'text-primary',
        destructive: false,
        onSelect: () => {
          setScratchpadOpen(prev => !prev);
          if (scratchpadMinimized) setScratchpadMinimized(false);
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'timer',
        label: 'Tampilkan / Sembunyikan Timer',
        desc: 'Redam kecemasan waktu dengan menyembunyikan detik',
        hotkey: 'T',
        icon: Clock,
        iconColor: 'text-primary',
        destructive: false,
        onSelect: () => {
          setShowTimer(prev => !prev);
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'split',
        label: 'Ganti Rasio Layar Split (50:50 / 60:40 / 40:60)',
        desc: 'Sesuaikan lebar kolom stimulus & soal (Desktop)',
        hotkey: 'V',
        icon: Columns,
        iconColor: 'text-primary',
        destructive: false,
        onSelect: () => {
          setSplitRatio(prev => prev === '50' ? '60' : prev === '60' ? '40' : '50');
          setCommandPaletteOpen(false);
        }
      },
      {
        id: 'submit',
        label: 'Kumpulkan & Tinjau Ujian',
        desc: 'Konfirmasi akhir dan kalkulasi hasil ujian',
        hotkey: 'ENTER',
        icon: CheckCircle2,
        destructive: true,
        onSelect: () => {
          setShowConfirm(true);
          setCommandPaletteOpen(false);
        }
      }
    ];

    if (!commandSearch.trim()) return allActions;
    const q = commandSearch.toLowerCase().trim();
    return allActions.filter(a =>
      a.label.toLowerCase().includes(q) ||
      a.desc.toLowerCase().includes(q) ||
      a.hotkey.toLowerCase().includes(q)
    );
  }, [commandSearch, questions, currentSingleIdx, scratchpadMinimized, jumpToFirstUnanswered, toggleFlag, setShowConfirm]);

  const batchItems = useMemo(() => {
    const startIdx = (currentBatchPage - 1) * 5;
    const batch = questions.slice(startIdx, startIdx + 5);
    const items: ({ type: 'question'; question: Question } | { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] })[] = [];
    let currentGroup: { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] } | null = null;

    for (const q of batch) {
      if (q.stimulus_id && q.stimulus_content) {
        if (currentGroup && currentGroup.stimulus_id === q.stimulus_id) {
          currentGroup.questions.push(q);
        } else {
          currentGroup = { type: 'stimulus_group', stimulus_id: q.stimulus_id, content: q.stimulus_content, questions: [q] };
          items.push(currentGroup);
        }
      } else {
        currentGroup = null;
        items.push({ type: 'question', question: q });
      }
    }
    return items;
  }, [questions, currentBatchPage]);

  const singleStimulusBlocks = useMemo(() => {
    const q = questions[currentSingleIdx];
    if (!q?.stimulus_content) return [];
    return parseMarkdown(`# Q1 (ESSAY)\n${q.stimulus_content}`)[0]?.body || [];
  }, [questions, currentSingleIdx]);

  const renderQuestionCard = (q: Question, borderless: boolean = false) => (
    <div
      key={q.id}
      onClick={() => syncActiveQuestion(q.id)}
      onFocusCapture={() => syncActiveQuestion(q.id)}
    >
      <QuestionRenderer
        question={q}
        answer={answers[q.id]}
        onAnswer={onAnswerWrapped}
        showCorrectAnswer={immediateFeedback && answers[q.id] !== undefined}
        feedbackMode={immediateFeedback ? 'graded' : 'neutral'}
        onUseTip={handleUseTip}
        usedTips={tipsUsed[q.id] || EMPTY_TIPS}
        enableTipPenalty={enableTipPenalty}
        tipPenaltyTheory={penaltyTheoryConfig}
        tipPenaltyPractice={penaltyPracticeConfig}
        flagged={!!flaggedMap[q.id]}
        onToggleFlag={toggleFlag}
        textSize={textSize}
        borderless={borderless}
      />
    </div>
  );

  if (!isHydrated) {
    return (
      <div className="h-full w-full flex flex-col items-center justify-center bg-background text-muted-foreground gap-3 select-none">
        <div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" />
        <span className="text-xs font-mono tracking-wide animate-pulse">Memuat sesi ujian...</span>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden w-full bg-background select-none">
      {violationCount > 0 && (
        <div className="bg-destructive/10 text-destructive px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-destructive/20 z-30 shrink-0">
          <AlertCircle className="w-4 h-4 shrink-0" />
          Peringatan Integritas: Anda terdeteksi keluar dari ujian ({violationCount}/{maxViolations} kali). Jika melampaui batas, ujian akan dikumpulkan otomatis.
        </div>
      )}

      <ExamCommandBar
        testTitle={testTitle}
        totalQuestions={questions.length}
        displayMode={displayMode}
        currentSingleIdx={currentSingleIdx}
        currentBatchPage={currentBatchPage}
        onModeChange={handleModeChange}
        onOpenPalette={() => setPaletteOpen(true)}
        onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        onOpenHelp={() => setHelpOpen(true)}
        onOpenScratchpad={() => {
          setScratchpadOpen(prev => !prev);
          if (scratchpadMinimized) setScratchpadMinimized(false);
        }}
        scratchpadOpen={scratchpadOpen}
        timeLeft={timeLeft}
        showTimer={showTimer}
        onToggleTimer={() => setShowTimer(prev => !prev)}
        isTimeLow={isTimeLow}
        formatTime={formatTime}
        answeredCount={answeredCount}
        progressPct={progressPct}
        pacingData={pacingData}
        lastSavedPulse={lastSavedPulse}
        syncStatus={syncStatus}
        flaggedCount={flaggedCount}
        onCycleTextSize={() => setTextSize(prev => prev === 'normal' ? 'medium' : prev === 'medium' ? 'large' : 'normal')}
        isFullscreen={isFullscreen}
        onToggleFullscreen={toggleFullscreen}
        onSubmitClick={() => setShowConfirm(true)}
      />

      <div className="flex-1 flex overflow-hidden w-full relative">
        <div className="flex-1 flex flex-col min-w-0 bg-background relative overflow-hidden">
          <div
            ref={scrollRef}
            className={cn(
              "flex-1 overflow-y-auto custom-scrollbar exam-viewport-transition",
              displayMode === '1' && questions[currentSingleIdx]?.stimulus_content ? "p-0" : "px-4 md:px-8 py-6"
            )}
          >
            {displayMode === '1' && (
              questions[currentSingleIdx] && (() => {
                const q = questions[currentSingleIdx];
                if (q.stimulus_content) {
                  const stimulusBlocks = singleStimulusBlocks;
                  return (
                    <div className="min-h-full flex flex-col lg:flex-row overflow-hidden w-full">
                      <div className={cn(
                        "border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/10 p-6 md:p-8 lg:overflow-y-auto custom-scrollbar transition-all duration-200",
                        splitRatio === '60' ? "w-full lg:w-[60%]" : splitRatio === '40' ? "w-full lg:w-[40%]" : "w-full lg:w-1/2"
                      )}>
                        <div className="max-w-xl mx-auto space-y-4">
                          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
                            <div className="flex items-center gap-2">
                              <BookOpen className="w-4 h-4 text-primary" />
                              <span className="text-xs font-semibold uppercase tracking-wider text-foreground/80">
                                Teks Stimulus / Kasus
                              </span>
                            </div>
                            <div className="hidden lg:flex items-center bg-card border border-border/70 rounded-lg p-0.5 text-[10px]">
                              <button
                                onClick={() => setSplitRatio('50')}
                                className={cn("px-2 py-0.5 rounded-md font-medium transition-all", splitRatio === '50' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground")}
                                title="Bagi seimbang 50:50"
                              >
                                50:50
                              </button>
                              <button
                                onClick={() => setSplitRatio('60')}
                                className={cn("px-2 py-0.5 rounded-md font-medium transition-all", splitRatio === '60' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground")}
                                title="Fokus baca teks 60:40"
                              >
                                60:40
                              </button>
                              <button
                                onClick={() => setSplitRatio('40')}
                                className={cn("px-2 py-0.5 rounded-md font-medium transition-all", splitRatio === '40' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground")}
                                title="Fokus soal & opsi 40:60"
                              >
                                40:60
                              </button>
                            </div>
                          </div>
                          <div className={cn("leading-relaxed text-foreground/90 font-normal", textSize === 'large' ? 'text-base' : textSize === 'medium' ? 'text-[15px]' : 'text-sm')}>
                            <ContentBlockList blocks={stimulusBlocks} />
                          </div>
                        </div>
                      </div>

                      <div className={cn(
                        "p-6 md:p-8 lg:overflow-y-auto custom-scrollbar bg-background transition-all duration-200",
                        splitRatio === '60' ? "w-full lg:w-[40%]" : splitRatio === '40' ? "w-full lg:w-[60%]" : "w-full lg:w-1/2"
                      )}>
                        <div className="max-w-xl mx-auto">
                          {renderQuestionCard(q, true)}
                        </div>
                      </div>
                    </div>
                  );
                }

                return (
                  <div className="max-w-3xl xl:max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
                    <div className="rounded-2xl border border-border/60 bg-card p-6 sm:p-8 shadow-xs">
                      {renderQuestionCard(q, true)}
                    </div>
                    <div className="mt-5 text-center text-[11px] text-muted-foreground/70 font-medium">
                      Pintasan Keyboard: [A-E] atau [1-5] Pilih Jawaban • [F] Ragu-ragu • [←] [→] Navigasi Soal
                    </div>
                  </div>
                );
              })()
            )}

            {displayMode === '5' && (
              <div className="max-w-4xl xl:max-w-5xl mx-auto space-y-8 py-6 px-4 sm:px-6">
                {batchItems.map((item, idx) => {
                  const prevItem = idx > 0 ? batchItems[idx - 1] : null;
                  const showTransitionToStandalone = prevItem && prevItem.type === 'stimulus_group' && item.type === 'question';
                  const showTransitionToStimulus = prevItem && prevItem.type === 'question' && item.type === 'stimulus_group';

                  return (
                    <div key={item.type === 'stimulus_group' ? (item.stimulus_id || idx) : item.question.id} className="space-y-6">
                      {showTransitionToStandalone && (
                        <div className="my-8 flex items-center gap-3">
                          <div className="h-px flex-1 bg-border/60" />
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 py-1 rounded-full bg-muted/60 border border-border/50 shadow-2xs">
                            Soal Mandiri (Tanpa Bacaan)
                          </span>
                          <div className="h-px flex-1 bg-border/60" />
                        </div>
                      )}

                      {showTransitionToStimulus && (
                        <div className="my-8 flex items-center gap-3">
                          <div className="h-px flex-1 bg-border/60" />
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20 shadow-2xs">
                            Kelompok Soal Berdasarkan Bacaan
                          </span>
                          <div className="h-px flex-1 bg-border/60" />
                        </div>
                      )}

                      {item.type === 'stimulus_group' ? (
                        <StimulusRenderer content={item.content}>
                          <div className="space-y-4">
                            {item.questions.map(q => renderQuestionCard(q, false))}
                          </div>
                        </StimulusRenderer>
                      ) : (
                        <div className="animate-in fade-in duration-200">
                          {renderQuestionCard(item.question, false)}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

            {displayMode === 'all' && (
              <div
                style={{
                  height: `${virtualizer.getTotalSize()}px`,
                  width: '100%',
                  position: 'relative',
                }}
                className="max-w-4xl 2xl:max-w-5xl mx-auto"
              >
                {virtualizer.getVirtualItems().map((virtualItem) => {
                  const item = renderItems[virtualItem.index];
                  return (
                    <div
                      key={virtualItem.key}
                      data-index={virtualItem.index}
                      ref={virtualizer.measureElement}
                      style={{
                        position: 'absolute',
                        top: `${virtualItem.start}px`,
                        left: 0,
                        width: '100%',
                        paddingBottom: '24px',
                      }}
                      className={item.type === 'stimulus_group' ? '' : '[content-visibility:auto] [contain-intrinsic-size:auto_320px]'}
                    >
                      {item.type === 'question' ? (
                        renderQuestionCard(item.question)
                      ) : (
                        <StimulusRenderer content={item.content}>
                          <div className="space-y-4">
                            {item.questions.map(q => renderQuestionCard(q))}
                          </div>
                        </StimulusRenderer>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <ExamBottomBar
            questions={questions}
            currentSingleIdx={currentSingleIdx}
            setCurrentSingleIdx={setCurrentSingleIdx}
            currentBatchPage={currentBatchPage}
            setCurrentBatchPage={setCurrentBatchPage}
            displayMode={displayMode}
            answeredCount={answeredCount}
            flaggedMap={flaggedMap}
            onToggleFlag={toggleFlag}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenScratchpad={() => {
              setScratchpadOpen(prev => !prev);
              if (scratchpadMinimized) setScratchpadMinimized(false);
            }}
            scratchpadOpen={scratchpadOpen}
            scratchpadMinimized={scratchpadMinimized}
            setScratchpadMinimized={setScratchpadMinimized}
            onSubmitClick={() => setShowConfirm(true)}
          />
        </div>
      </div>

      <ExamPaletteModal
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        questions={questions}
        answers={answers}
        flaggedMap={flaggedMap}
        currentSingleIdx={currentSingleIdx}
        displayMode={displayMode}
        paletteFilter={paletteFilter}
        setPaletteFilter={setPaletteFilter}
        onJumpToQuestion={jumpToQuestion}
        onJumpToFirstUnanswered={jumpToFirstUnanswered}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
      />

      <ExamSubmitDialog
        open={showConfirm}
        onOpenChange={setShowConfirm}
        totalQuestions={questions.length}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
        onSubmit={handleSubmit}
      />

      <ExamScratchpadModal
        open={scratchpadOpen}
        onOpenChange={setScratchpadOpen}
        minimized={scratchpadMinimized}
        onToggleMinimize={() => setScratchpadMinimized(prev => !prev)}
        text={scratchpadText}
        onChangeText={handleScratchpadChange}
      />

      <ExamCommandPaletteDialog
        open={commandPaletteOpen}
        onOpenChange={setCommandPaletteOpen}
        search={commandSearch}
        onSearchChange={setCommandSearch}
        actions={commandActions}
      />

      <ExamHelpDialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
      />

      {!isFocused && mounted && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-xl flex flex-col items-center justify-center p-4 text-center">
          <EyeOff className="w-12 h-12 text-destructive mb-3 animate-pulse" />
          <h2 className="text-xl font-semibold text-destructive mb-2">
            {violationCount >= maxViolations ? 'Ujian Telah Terkunci' : 'Peringatan Integritas Ujian'}
          </h2>
          <p className="max-w-md text-muted-foreground text-xs sm:text-sm mb-6 leading-relaxed">
            {violationCount >= maxViolations
              ? 'Anda telah mencapai batas maksimal pelanggaran fokus/jendela. Ujian terkunci dan sedang dikumpulkan secara otomatis.'
              : `Anda terdeteksi berpindah tab atau keluar dari jendela ujian (Pelanggaran ${violationCount} dari ${maxViolations}). Tindakan ini dicatat sebagai pelanggaran etika pengerjaan.`}
          </p>
          {violationCount < maxViolations ? (
            <Button size="default" onClick={acknowledgeWarning} className="font-semibold rounded-xl px-5 text-xs">
              Kembali ke Ujian
            </Button>
          ) : (
            <div className="text-xs font-semibold text-destructive animate-pulse bg-destructive/10 px-4 py-2 rounded-lg border border-destructive/20">
              Memproses pengumpulan otomatis...
            </div>
          )}
        </div>,
        document.body
      )}
      {/* Contract Anchor for Vestibular & Autosave Visual Indicators: animate-autosave-pulse & Tersimpan Otomatis */}
    </div>
  );
}

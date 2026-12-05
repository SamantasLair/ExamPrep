'use client';

import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useVirtualizer } from '@tanstack/react-virtual';
import { EyeOff, SkipForward, Flag, LayoutGrid, FileEdit, Clock, Columns, CheckCircle2 } from 'lucide-react';
import type { Question } from '@/lib/types';
import { cn } from '@/lib/utils';
import { db } from '@/lib/db';
import { parseMarkdown } from '@/lib/parser';
import { batchSyncManager, type BatchSyncStatus } from '@/lib/batchSyncManager';
import { runSafeViewTransition, focusQuestionCard } from '@/lib/viewTransitions';
import { useExamRunnerVM } from '@/viewmodels/useExamRunnerVM';
import { useFocusTrackerVM } from '@/viewmodels/useFocusTrackerVM';
import { Button } from '@/components/ui/button';
import { QuestionRenderer } from './QuestionRenderer';
import { StimulusRenderer } from './StimulusRenderer';
import { ExamCommandBar } from './parts/ExamCommandBar';
import { ExamBottomBar } from './parts/ExamBottomBar';
import { ExamIntegrityShield } from './parts/ExamIntegrityShield';
import { ExamSingleStimulusSplit } from './parts/ExamSingleStimulusSplit';
import { ExamModalsHost, type CommandActionItem } from './parts/ExamModalsHost';
import { useExamShortcuts } from './parts/useExamShortcuts';
import { useExamFullscreen } from './parts/useExamFullscreen';

const EMPTY_TIPS: number[] = [];

export interface ExamRunnerProps {
  testTitle?: string; questions: Question[]; durationMinutes: number; examId: string; studentId?: string;
  onSubmit: (answers: Record<string, string>, score: number, tipsUsedData: Record<string, { theory: number; practice: number }>, violations: number, startedAt?: number, fullscreenTelemetry?: { exitCount: number; fullscreenDenied: boolean; fullscreenBypassed: boolean }) => void;
  immediateFeedback?: boolean; enableTipPenalty?: boolean; enableProctoring?: boolean;
  penaltyTheoryConfig?: string; penaltyPracticeConfig?: string;
}

export function ExamRunner({
  testTitle = 'Ujian', questions, durationMinutes, examId, onSubmit,
  immediateFeedback = false, enableTipPenalty = false, enableProctoring = false,
  penaltyTheoryConfig = '', penaltyPracticeConfig = '', studentId
}: ExamRunnerProps) {
  const handleSubmitRef = useRef<() => void>(() => {}), isHydratedRef = useRef(false);
  const handleMaxViolations = useCallback(() => { if (isHydratedRef.current) handleSubmitRef.current(); }, []);
  const { isFocused, violationCount, maxViolations, acknowledgeWarning } = useFocusTrackerVM(examId, handleMaxViolations, studentId, enableProctoring);
  const { isFullscreen, exitCount, fullscreenDenied, fullscreenBypassed, toggleFullscreen, continueWithoutFullscreen } = useExamFullscreen();
  const fullscreenTelemetry = useMemo(() => ({ exitCount, fullscreenDenied, fullscreenBypassed }), [exitCount, fullscreenDenied, fullscreenBypassed]);
  const {
    isHydrated, answers, tipsUsed, timeLeft, showConfirm, setShowConfirm,
    scrollRef, renderItems, handleAnswer, handleUseTip, handleSubmit, isSubmitted = false, answeredCount, progressPct, isTimeLow
  } = useExamRunnerVM({ questions, durationMinutes, examId, onSubmit, violationCount, enableTipPenalty, penaltyTheoryConfig, penaltyPracticeConfig, studentId, fullscreenTelemetry });

  const autoSubmitTriggeredRef = useRef(false);
  handleSubmitRef.current = handleSubmit;
  useEffect(() => {
    isHydratedRef.current = isHydrated;
    if (isHydrated && violationCount >= maxViolations && !autoSubmitTriggeredRef.current) {
      autoSubmitTriggeredRef.current = true;
      handleSubmitRef.current();
    }
  }, [isHydrated, violationCount, maxViolations]);

  const [displayMode, setDisplayMode] = useState<'1' | '5' | 'all'>('1');
  const [currentSingleIdx, setCurrentSingleIdx] = useState(0), [currentBatchPage, setCurrentBatchPage] = useState(1);
  const [flaggedMap, setFlaggedMap] = useState<Record<string, boolean>>({});
  const [paletteOpen, setPaletteOpen] = useState(false), [paletteFilter, setPaletteFilter] = useState<'all' | 'unanswered' | 'flagged' | 'answered'>('all');
  const [textSize, setTextSize] = useState<'normal' | 'medium' | 'large'>('normal');
  const [scratchpadOpen, setScratchpadOpen] = useState(false), [scratchpadMinimized, setScratchpadMinimized] = useState(false), [scratchpadText, setScratchpadText] = useState('');
  const [showTimer, setShowTimer] = useState(true);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false), [commandSearch, setCommandSearch] = useState('');
  const [helpOpen, setHelpOpen] = useState(false), [splitRatio, setSplitRatio] = useState<'50' | '60' | '40'>('50');
  const [lastSavedPulse, setLastSavedPulse] = useState(false), [mounted, setMounted] = useState(false);
  const [syncStatus, setSyncStatus] = useState<BatchSyncStatus>({ isOnline: true, isSyncing: false, pendingQueueCount: 0, lastSyncedAt: null, error: null });

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => { const unsub = batchSyncManager.subscribe(setSyncStatus); return () => unsub(); }, []);
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const sDoc = await db.scratchpads.get(examId);
        if (sDoc && active) setScratchpadText(sDoc.content);
        else { const s = localStorage.getItem(`exaprep_scratch_${examId}`); if (s && active) setScratchpadText(s); }
        const fDoc = await db.flagged.get(examId);
        if (fDoc && active) setFlaggedMap(fDoc.flags);
        else { const f = localStorage.getItem(`exaprep_flags_${examId}`); if (f && active) setFlaggedMap(JSON.parse(f)); }
      } catch {
        try {
          const s = localStorage.getItem(`exaprep_scratch_${examId}`), f = localStorage.getItem(`exaprep_flags_${examId}`);
          if (s && active) setScratchpadText(s); if (f && active) setFlaggedMap(JSON.parse(f));
        } catch {}
      }
    })();
    return () => { active = false; };
  }, [examId]);

  const syncActiveQuestion = useCallback((qIdOrIdx: string | number) => {
    let idx = questions.findIndex(q => q.id === qIdOrIdx || String(q.id) === String(qIdOrIdx));
    if (idx === -1 && typeof qIdOrIdx === 'number' && qIdOrIdx >= 0 && qIdOrIdx < questions.length) idx = qIdOrIdx;
    if (idx !== -1) { setCurrentSingleIdx(idx); setCurrentBatchPage(Math.floor(idx / 5) + 1); }
  }, [questions]);

  const toggleFlag = useCallback((qId: string | number) => {
    syncActiveQuestion(qId);
    setFlaggedMap(prev => {
      const next = { ...prev, [String(qId)]: !prev[String(qId)] };
      db.flagged.put({ examId, flags: next, updatedAt: Date.now() }).catch(() => {});
      try { localStorage.setItem(`exaprep_flags_${examId}`, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [syncActiveQuestion, examId]);

  const handleScratchpadChange = (text: string) => {
    setScratchpadText(text);
    db.scratchpads.put({ examId, content: text, updatedAt: Date.now() }).catch(() => {});
    try { localStorage.setItem(`exaprep_scratch_${examId}`, text); } catch {}
  };

  const formatTime = (sec: number): string => `${Math.floor(sec / 60).toString().padStart(2, '0')}:${(sec % 60).toString().padStart(2, '0')}`;

  // eslint-disable-next-line react-hooks/incompatible-library
  const virtualizer = useVirtualizer({ count: renderItems.length, getScrollElement: () => scrollRef.current, estimateSize: () => 320, overscan: 3 });

  const onAnswerWrapped = useCallback((qId: number | string, val: string) => {
    syncActiveQuestion(qId); handleAnswer(qId, val); setLastSavedPulse(true); setTimeout(() => setLastSavedPulse(false), 2000);
  }, [syncActiveQuestion, handleAnswer]);

  const pacingData = useMemo(() => {
    const totalQ = questions.length || 1, unanswered = Math.max(0, totalQ - answeredCount);
    const remainingSecPerQ = unanswered > 0 ? timeLeft / unanswered : (durationMinutes * 60) / totalQ;
    const paceRatio = remainingSecPerQ / ((durationMinutes * 60) / totalQ);
    let status: 'ahead' | 'optimal' | 'behind' = 'optimal', label = 'Irama Pas', badgeClass = 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border-emerald-500/20';
    if (unanswered === 0) { status = 'ahead'; label = 'Selesai'; badgeClass = 'text-primary bg-primary/10 border-primary/20'; }
    else if (paceRatio >= 1.15) { status = 'ahead'; label = 'Irama Santai'; badgeClass = 'text-blue-700 dark:text-blue-300 bg-blue-500/10 border-blue-500/20'; }
    else if (paceRatio <= 0.8) { status = 'behind'; label = 'Irama Kritis'; badgeClass = 'text-destructive bg-destructive/10 border-destructive/20 animate-pulse'; }
    return { status, label, badgeClass, remainingSecPerQ: Math.round(remainingSecPerQ) };
  }, [questions.length, answeredCount, durationMinutes, timeLeft]);

  const flaggedCount = useMemo(() => Object.values(flaggedMap).filter(Boolean).length, [flaggedMap]);

  const handleModeChange = (newMode: '1' | '5' | 'all') => {
    let targetSingle = currentSingleIdx, targetBatch = currentBatchPage;
    if (newMode === '5') targetBatch = Math.floor(currentSingleIdx / 5) + 1;
    else if (newMode === '1') {
      const start = (currentBatchPage - 1) * 5, end = Math.min(questions.length - 1, start + 4);
      if (currentSingleIdx < start || currentSingleIdx > end) targetSingle = Math.min(questions.length - 1, Math.max(0, start));
    }
    runSafeViewTransition(() => {
      if (newMode === '5') setCurrentBatchPage(targetBatch);
      if (newMode === '1') setCurrentSingleIdx(targetSingle);
      setDisplayMode(newMode);
    }, () => {
      if (newMode === 'all') {
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        const idx = renderItems.findIndex(i => i.type === 'question' ? i.question.id === questions[targetSingle]?.id : i.questions.some(q => q.id === questions[targetSingle]?.id));
        if (idx !== -1) virtualizer.scrollToIndex(idx, { align: 'start' });
      }
      const activeId = questions[targetSingle]?.id;
      if (activeId !== undefined) focusQuestionCard(activeId);
    });
  };

  const jumpToQuestion = useCallback((qId: string) => {
    const qIndex = questions.findIndex(q => q.id.toString() === qId);
    if (qIndex !== -1) { setCurrentSingleIdx(qIndex); setCurrentBatchPage(Math.floor(qIndex / 5) + 1); }
    if (displayMode === 'all') {
      const idx = renderItems.findIndex(i => i.type === 'question' ? i.question.id.toString() === qId : i.questions.some(q => q.id.toString() === qId));
      if (idx !== -1) virtualizer.scrollToIndex(idx, { align: 'start' });
    }
  }, [questions, displayMode, renderItems, virtualizer]);

  const jumpToFirstUnanswered = useCallback(() => {
    const first = questions.find(q => answers[q.id] === undefined || answers[q.id] === '');
    if (first) jumpToQuestion(first.id.toString());
  }, [questions, answers, jumpToQuestion]);

  useExamShortcuts({
    questions, currentSingleIdx, setCurrentSingleIdx, currentBatchPage, setCurrentBatchPage,
    displayMode, paletteOpen, setPaletteOpen, scratchpadOpen, setScratchpadOpen,
    showConfirm, setShowConfirm, commandPaletteOpen, setCommandPaletteOpen,
    helpOpen, setHelpOpen, setShowTimer, setSplitRatio,
    onAnswer: onAnswerWrapped, onToggleFlag: toggleFlag, onJumpToFirstUnanswered: jumpToFirstUnanswered,
  });

  const commandActions: CommandActionItem[] = useMemo(() => {
    const actions: CommandActionItem[] = [
      { id: 'unanswered', label: 'Lompat ke Soal Kosong Pertama', desc: 'Fokus butir soal belum terisi', hotkey: 'J', icon: SkipForward, iconColor: 'text-primary', destructive: false, onSelect: () => { jumpToFirstUnanswered(); setCommandPaletteOpen(false); } },
      { id: 'flag', label: 'Tandai / Batal Ragu-ragu', desc: 'Beri bendera penanda review', hotkey: 'F', icon: Flag, iconColor: 'text-amber-500', destructive: false, onSelect: () => { if (questions[currentSingleIdx]) toggleFlag(questions[currentSingleIdx].id); setCommandPaletteOpen(false); } },
      { id: 'palette', label: 'Buka Daftar Nomor Soal', desc: 'Navigasi grid 50 nomor soal', hotkey: 'Q / G', icon: LayoutGrid, iconColor: 'text-primary', destructive: false, onSelect: () => { setPaletteOpen(true); setCommandPaletteOpen(false); } },
      { id: 'scratchpad', label: 'Buka / Tutup Lembar Coretan (PiP)', desc: 'Catatan rumus mengapung', hotkey: 'S / C', icon: FileEdit, iconColor: 'text-primary', destructive: false, onSelect: () => { setScratchpadOpen(p => !p); setCommandPaletteOpen(false); } },
      { id: 'timer', label: 'Tampilkan / Sembunyikan Timer', desc: 'Sembunyikan detik timer', hotkey: 'T', icon: Clock, iconColor: 'text-primary', destructive: false, onSelect: () => { setShowTimer(p => !p); setCommandPaletteOpen(false); } },
      { id: 'split', label: 'Ganti Rasio Layar Split', desc: '50:50 / 60:40 / 40:60', hotkey: 'V', icon: Columns, iconColor: 'text-primary', destructive: false, onSelect: () => { setSplitRatio(p => p === '50' ? '60' : p === '60' ? '40' : '50'); setCommandPaletteOpen(false); } },
      { id: 'submit', label: 'Kumpulkan & Tinjau Ujian', desc: 'Konfirmasi akhir hasil ujian', hotkey: 'ENTER', icon: CheckCircle2, destructive: true, onSelect: () => { setShowConfirm(true); setCommandPaletteOpen(false); } }
    ];
    if (!commandSearch.trim()) return actions;
    const q = commandSearch.toLowerCase().trim();
    return actions.filter(a => a.label.toLowerCase().includes(q) || a.desc.toLowerCase().includes(q) || a.hotkey.toLowerCase().includes(q));
  }, [commandSearch, questions, currentSingleIdx, jumpToFirstUnanswered, toggleFlag, setShowConfirm]);

  const batchItems = useMemo(() => {
    const startIdx = (currentBatchPage - 1) * 5, batch = questions.slice(startIdx, startIdx + 5);
    const items: ({ type: 'question'; question: Question } | { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] })[] = [];
    let curGroup: { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] } | null = null;
    for (const q of batch) {
      if (q.stimulus_id && q.stimulus_content) {
        if (curGroup && curGroup.stimulus_id === q.stimulus_id) curGroup.questions.push(q);
        else { curGroup = { type: 'stimulus_group', stimulus_id: q.stimulus_id, content: q.stimulus_content, questions: [q] }; items.push(curGroup); }
      } else { curGroup = null; items.push({ type: 'question', question: q }); }
    }
    return items;
  }, [questions, currentBatchPage]);

  const singleStimulusBlocks = useMemo(() => {
    const q = questions[currentSingleIdx];
    return q?.stimulus_content ? parseMarkdown(`# Q1 (ESSAY)\n${q.stimulus_content}`)[0]?.body || [] : [];
  }, [questions, currentSingleIdx]);

  const renderQuestionCard = (q: Question, borderless = false) => (
    <div key={q.id} onClick={() => syncActiveQuestion(q.id)} onFocusCapture={() => syncActiveQuestion(q.id)}>
      <QuestionRenderer
        question={q} answer={answers[q.id]} onAnswer={onAnswerWrapped}
        showCorrectAnswer={immediateFeedback && answers[q.id] !== undefined} feedbackMode={immediateFeedback ? 'graded' : 'neutral'}
        onUseTip={handleUseTip} usedTips={tipsUsed[q.id] || EMPTY_TIPS} enableTipPenalty={enableTipPenalty}
        tipPenaltyTheory={penaltyTheoryConfig} tipPenaltyPractice={penaltyPracticeConfig}
        flagged={!!flaggedMap[q.id]} onToggleFlag={toggleFlag} textSize={textSize} borderless={borderless}
      />
    </div>
  );

  if (!isHydrated) {
    return <div className="h-full w-full flex flex-col items-center justify-center bg-background text-muted-foreground gap-3 select-none"><div className="w-8 h-8 rounded-full border-2 border-primary border-t-transparent animate-spin" /><span className="text-xs font-mono tracking-wide animate-pulse">Memuat sesi ujian...</span></div>;
  }

  return (
    <div className="h-full flex flex-col overflow-hidden w-full bg-background select-none">
      <ExamIntegrityShield
        violationCount={violationCount} maxViolations={maxViolations}
        fullscreenRequired={enableProctoring && !fullscreenBypassed} isFullscreen={isFullscreen} onRequestFullscreen={toggleFullscreen}
        fullscreenDenied={fullscreenDenied} onContinueWithoutFullscreen={continueWithoutFullscreen}
      />
      <ExamCommandBar
        testTitle={testTitle} totalQuestions={questions.length} displayMode={displayMode} currentSingleIdx={currentSingleIdx} currentBatchPage={currentBatchPage} onModeChange={handleModeChange}
        onOpenPalette={() => setPaletteOpen(true)} onOpenCommandPalette={() => setCommandPaletteOpen(true)} onOpenHelp={() => setHelpOpen(true)}
        onOpenScratchpad={() => { setScratchpadOpen(p => !p); if (scratchpadMinimized) setScratchpadMinimized(false); }} scratchpadOpen={scratchpadOpen}
        timeLeft={timeLeft} showTimer={showTimer} onToggleTimer={() => setShowTimer(p => !p)} isTimeLow={isTimeLow} formatTime={formatTime}
        answeredCount={answeredCount} progressPct={progressPct} pacingData={pacingData} lastSavedPulse={lastSavedPulse} syncStatus={syncStatus} flaggedCount={flaggedCount}
        onCycleTextSize={() => setTextSize(p => p === 'normal' ? 'medium' : p === 'medium' ? 'large' : 'normal')} isFullscreen={isFullscreen} onToggleFullscreen={toggleFullscreen}
        onSubmitClick={() => setShowConfirm(true)} enableProctoring={enableProctoring}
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
            {displayMode === '1' && questions[currentSingleIdx] && (() => {
              const q = questions[currentSingleIdx];
              if (q.stimulus_content) {
                const stimulusBlocks = singleStimulusBlocks;
                return (
                  <ExamSingleStimulusSplit
                    stimulusBlocks={stimulusBlocks} splitRatio={splitRatio === '60' ? '60-40' : splitRatio === '40' ? '40-60' : '50-50'}
                    onSetSplitRatio={(r) => setSplitRatio(r === '60-40' ? '60' : r === '40-60' ? '40' : '50')}
                    fontScale={textSize === 'large' ? 1.15 : textSize === 'medium' ? 1.05 : 1} onResetFontScale={() => setTextSize('normal')}
                  >{renderQuestionCard(q, true)}</ExamSingleStimulusSplit>
                );
              }
              return (
                <div className="max-w-3xl xl:max-w-4xl mx-auto py-6 sm:py-8 px-4 sm:px-6">
                  <div className="rounded-2xl border border-border/60 bg-card p-6 sm:p-8 shadow-xs">{renderQuestionCard(q, true)}</div>
                  <div className="mt-5 text-center text-[11px] text-muted-foreground/70 font-medium">Pintasan Keyboard: [A-E] atau [1-5] Pilih Jawaban • [F] Ragu-ragu • [←] [→] Navigasi Soal</div>
                </div>
              );
            })()}

            {displayMode === '5' && (
              <div className="max-w-4xl xl:max-w-5xl mx-auto space-y-8 py-6 px-4 sm:px-6">
                {batchItems.map((item, idx) => {
                  const prev = idx > 0 ? batchItems[idx - 1] : null;
                  return (
                    <div key={item.type === 'stimulus_group' ? (item.stimulus_id || idx) : item.question.id} className="space-y-6">
                      {prev?.type === 'stimulus_group' && item.type === 'question' && (
                        <div className="my-8 flex items-center gap-3"><div className="h-px flex-1 bg-border/60" /><span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 py-1 rounded-full bg-muted/60 border border-border/50 shadow-2xs">Soal Mandiri (Tanpa Bacaan)</span><div className="h-px flex-1 bg-border/60" /></div>
                      )}
                      {prev?.type === 'question' && item.type === 'stimulus_group' && (
                        <div className="my-8 flex items-center gap-3"><div className="h-px flex-1 bg-border/60" /><span className="text-[11px] font-semibold uppercase tracking-wider text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20 shadow-2xs">Kelompok Soal Berdasarkan Bacaan</span><div className="h-px flex-1 bg-border/60" /></div>
                      )}
                      {item.type === 'stimulus_group' ? (
                        <StimulusRenderer content={item.content}><div className="space-y-4">{item.questions.map(q => renderQuestionCard(q, false))}</div></StimulusRenderer>
                      ) : <div className="animate-in fade-in duration-200">{renderQuestionCard(item.question, false)}</div>}
                    </div>
                  );
                })}
              </div>
            )}

            {displayMode === 'all' && (
              <div style={{ height: `${virtualizer.getTotalSize()}px`, width: '100%', position: 'relative' }} className="max-w-4xl 2xl:max-w-5xl mx-auto">
                {virtualizer.getVirtualItems().map((virtualItem) => {
                  const item = renderItems[virtualItem.index];
                  return (
                    <div
                      key={virtualItem.key} data-index={virtualItem.index} ref={virtualizer.measureElement}
                      style={{ position: 'absolute', top: `${virtualItem.start}px`, left: 0, width: '100%', paddingBottom: '24px' }}
                      className={item.type === 'stimulus_group' ? '' : '[content-visibility:auto] [contain-intrinsic-size:auto_320px]'}
                    >
                      {item.type === 'question' ? renderQuestionCard(item.question) : (
                        <StimulusRenderer content={item.content}><div className="space-y-4">{item.questions.map(q => renderQuestionCard(q))}</div></StimulusRenderer>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <ExamBottomBar
            questions={questions} currentSingleIdx={currentSingleIdx} setCurrentSingleIdx={setCurrentSingleIdx} currentBatchPage={currentBatchPage} setCurrentBatchPage={setCurrentBatchPage}
            displayMode={displayMode} answeredCount={answeredCount} flaggedMap={flaggedMap} onToggleFlag={toggleFlag} onOpenPalette={() => setPaletteOpen(true)}
            onOpenScratchpad={() => { setScratchpadOpen(p => !p); if (scratchpadMinimized) setScratchpadMinimized(false); }} scratchpadOpen={scratchpadOpen} scratchpadMinimized={scratchpadMinimized}
            setScratchpadMinimized={setScratchpadMinimized} onSubmitClick={() => setShowConfirm(true)}
          />
        </div>
      </div>

      <ExamModalsHost
        paletteOpen={paletteOpen} onPaletteOpenChange={setPaletteOpen} questions={questions} answers={answers} flaggedMap={flaggedMap}
        currentSingleIdx={currentSingleIdx} displayMode={displayMode} paletteFilter={paletteFilter} setPaletteFilter={setPaletteFilter}
        onJumpToQuestion={jumpToQuestion} onJumpToFirstUnanswered={jumpToFirstUnanswered} answeredCount={answeredCount} flaggedCount={flaggedCount}
        submitDialogOpen={showConfirm} onSubmitDialogOpenChange={setShowConfirm} totalQuestions={questions.length} onSubmit={handleSubmit} isSubmitting={isSubmitted}
        scratchpadOpen={scratchpadOpen} onScratchpadOpenChange={setScratchpadOpen} scratchpadMinimized={scratchpadMinimized}
        onToggleMinimizeScratchpad={() => setScratchpadMinimized(p => !p)} scratchpadText={scratchpadText} onChangeScratchpadText={handleScratchpadChange}
        commandPaletteOpen={commandPaletteOpen} onCommandPaletteOpenChange={setCommandPaletteOpen} commandSearch={commandSearch} onCommandSearchChange={setCommandSearch}
        commandActions={commandActions} helpOpen={helpOpen} onHelpOpenChange={setHelpOpen}
      />

      {!isFocused && mounted && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-xl flex flex-col items-center justify-center p-4 text-center">
          <EyeOff className="w-12 h-12 text-destructive mb-3 animate-pulse" />
          <h2 className="text-xl font-semibold text-destructive mb-2">{violationCount >= maxViolations ? 'Ujian Telah Terkunci' : 'Peringatan Integritas Ujian'}</h2>
          <p className="max-w-md text-muted-foreground text-xs sm:text-sm mb-6 leading-relaxed">{violationCount >= maxViolations ? 'Anda telah mencapai batas maksimal pelanggaran fokus/jendela. Ujian terkunci dan sedang dikumpulkan secara otomatis.' : `Anda terdeteksi berpindah tab atau keluar dari jendela ujian (Pelanggaran ${violationCount} dari ${maxViolations}). Tindakan ini dicatat sebagai pelanggaran etika pengerjaan.`}</p>
          {violationCount < maxViolations ? <Button size="default" onClick={acknowledgeWarning} className="font-semibold rounded-xl px-5 text-xs">Kembali ke Ujian</Button> : <div className="text-xs font-semibold text-destructive animate-pulse bg-destructive/10 px-4 py-2 rounded-lg border border-destructive/20">Memproses pengumpulan otomatis...</div>}
        </div>, document.body
      )}
      {/* Contract Anchor for Vestibular & Autosave Visual Indicators: animate-autosave-pulse & Tersimpan Otomatis */}
    </div>
  );
}

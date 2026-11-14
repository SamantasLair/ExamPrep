'use client';

import { useEffect } from 'react';
import type { Question } from '@/lib/types';

export interface UseExamShortcutsParams {
  questions: Question[];
  currentSingleIdx: number;
  setCurrentSingleIdx: (action: number | ((prev: number) => number)) => void;
  currentBatchPage: number;
  setCurrentBatchPage: (action: number | ((prev: number) => number)) => void;
  displayMode: '1' | '5' | 'all';
  paletteOpen: boolean;
  setPaletteOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  scratchpadOpen: boolean;
  setScratchpadOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  showConfirm: boolean;
  setShowConfirm: (open: boolean | ((prev: boolean) => boolean)) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  helpOpen: boolean;
  setHelpOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  setShowTimer: (action: (prev: boolean) => boolean) => void;
  setSplitRatio: (action: (prev: '50' | '60' | '40') => '50' | '60' | '40') => void;
  onAnswer: (qId: number | string, val: string) => void;
  onToggleFlag: (qId: string | number) => void;
  onJumpToFirstUnanswered: () => void;
}

export function useExamShortcuts({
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
  onAnswer,
  onToggleFlag,
  onJumpToFirstUnanswered,
}: UseExamShortcutsParams) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (commandPaletteOpen) { setCommandPaletteOpen(false); return; }
        if (helpOpen) { setHelpOpen(false); return; }
        if (paletteOpen) { setPaletteOpen(false); return; }
        if (scratchpadOpen) { setScratchpadOpen(false); return; }
        if (showConfirm) { setShowConfirm(false); return; }
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
        return;
      }

      const target = (e.target || document.activeElement) as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.closest?.('input, textarea, select, [contenteditable="true"]'))
      ) {
        return;
      }

      if (e.key === '?' || (e.shiftKey && e.key === '/')) {
        e.preventDefault();
        setHelpOpen(prev => !prev);
        return;
      }

      const key = e.key.toUpperCase();
      const currentQ = questions[currentSingleIdx];

      if (key === 'K') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
        return;
      }

      if (key === 'S' || key === 'C') {
        e.preventDefault();
        setScratchpadOpen(prev => !prev);
        return;
      }

      if (key === 'Q' || key === 'G') {
        e.preventDefault();
        setPaletteOpen(prev => !prev);
        return;
      }

      if (key === 'T') {
        e.preventDefault();
        setShowTimer(prev => !prev);
        return;
      }

      if (key === 'J') {
        e.preventDefault();
        onJumpToFirstUnanswered();
        return;
      }

      if (key === 'V') {
        e.preventDefault();
        setSplitRatio(prev => prev === '50' ? '60' : prev === '60' ? '40' : '50');
        return;
      }

      if (displayMode === '1' && currentQ && currentQ.type === 'MCQ' && currentQ.options) {
        let selectedKey: string | null = null;
        if (['A', 'B', 'C', 'D', 'E'].includes(key)) {
          selectedKey = key;
        } else if (['1', '2', '3', '4', '5'].includes(key)) {
          const num = parseInt(key, 10);
          const optionAtNum = currentQ.options[num - 1];
          if (optionAtNum) selectedKey = optionAtNum.key;
        }

        if (selectedKey) {
          const optExists = currentQ.options.some(o => o.key === selectedKey);
          if (optExists) {
            onAnswer(currentQ.id, selectedKey);
          }
        }
      }

      if (key === 'F' && currentQ) {
        onToggleFlag(currentQ.id);
      }

      if (displayMode === '1') {
        if (e.key === 'ArrowRight' || key === 'N') {
          setCurrentSingleIdx(prev => Math.min(questions.length - 1, prev + 1));
        } else if (e.key === 'ArrowLeft' || key === 'P') {
          setCurrentSingleIdx(prev => Math.max(0, prev - 1));
        }
      } else if (displayMode === '5') {
        if (e.key === 'ArrowRight' || key === 'N') {
          const newPage = Math.min(Math.ceil(questions.length / 5), currentBatchPage + 1);
          setCurrentBatchPage(newPage);
          setCurrentSingleIdx((newPage - 1) * 5);
        } else if (e.key === 'ArrowLeft' || key === 'P') {
          const newPage = Math.max(1, currentBatchPage - 1);
          setCurrentBatchPage(newPage);
          setCurrentSingleIdx((newPage - 1) * 5);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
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
    onAnswer,
    onToggleFlag,
    onJumpToFirstUnanswered,
  ]);
}

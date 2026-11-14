import { useEffect } from 'react';

interface UseReviewKeyboardShortcutsProps {
  matrixModalOpen: boolean;
  setMatrixModalOpen: React.Dispatch<React.SetStateAction<boolean>>;
  setSplitRatio: React.Dispatch<React.SetStateAction<'50' | '60' | '40'>>;
  displayMode: '1' | '5' | 'all';
  filteredQuestionsLength: number;
  totalBatchPages: number;
  currentBatchPage: number;
  setCurrentSingleIdx: React.Dispatch<React.SetStateAction<number>>;
  setCurrentBatchPage: React.Dispatch<React.SetStateAction<number>>;
}

export function useReviewKeyboardShortcuts({
  matrixModalOpen,
  setMatrixModalOpen,
  setSplitRatio,
  displayMode,
  filteredQuestionsLength,
  totalBatchPages,
  currentBatchPage,
  setCurrentSingleIdx,
  setCurrentBatchPage
}: UseReviewKeyboardShortcutsProps) {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (matrixModalOpen) setMatrixModalOpen(false);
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

      const key = e.key.toUpperCase();

      // Cycle split view ratio on desktop with 'V'
      if (key === 'V') {
        e.preventDefault();
        setSplitRatio(prev => (prev === '50' ? '60' : prev === '60' ? '40' : '50'));
        return;
      }

      // Matrix modal toggle with 'M' or 'G' (Grid)
      if (key === 'M' || key === 'G') {
        e.preventDefault();
        setMatrixModalOpen(prev => !prev);
        return;
      }

      if (displayMode === '1') {
        if (e.key === 'ArrowRight' || key === 'N') {
          setCurrentSingleIdx(prev => Math.min(filteredQuestionsLength - 1, prev + 1));
        } else if (e.key === 'ArrowLeft' || key === 'P') {
          setCurrentSingleIdx(prev => Math.max(0, prev - 1));
        }
      } else if (displayMode === '5') {
        if (e.key === 'ArrowRight' || key === 'N') {
          const newPage = Math.min(totalBatchPages, currentBatchPage + 1);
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
    filteredQuestionsLength,
    displayMode,
    matrixModalOpen,
    totalBatchPages,
    currentBatchPage,
    setCurrentSingleIdx,
    setCurrentBatchPage,
    setMatrixModalOpen,
    setSplitRatio
  ]);
}

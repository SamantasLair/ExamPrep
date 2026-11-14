'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';

export interface UseSteppedTheoryTrackerProps {
  totalPages: number;
  minDwellSeconds?: number;
  onPageChange?: (index: number) => void;
  containerRef?: React.RefObject<HTMLElement | null>;
}

export interface UseSteppedTheoryTrackerReturn {
  currentPageIndex: number;
  visitedPages: Set<number>;
  pageDwellTime: Record<number, number>;
  direction: 1 | -1;
  isAllPagesVisited: boolean;
  isFinalPage: boolean;
  canMarkComplete: boolean;
  totalDwell: number;
  remainingDwellSeconds: number;
  goToPage: (idx: number) => void;
  nextPage: () => void;
  prevPage: () => void;
}

function scrollContainerToTop(container: HTMLElement | null) {
  if (container) {
    let p: HTMLElement | null = container;
    while (p && p !== document.body) {
      const o = window.getComputedStyle(p).overflowY;
      if (o === 'auto' || o === 'scroll') {
        p.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        break;
      }
      p = p.parentElement;
    }
  }
  if (typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }
}

export function useSteppedTheoryTracker({
  totalPages,
  minDwellSeconds = 15,
  onPageChange,
  containerRef,
}: UseSteppedTheoryTrackerProps): UseSteppedTheoryTrackerReturn {
  const [currentPageIndex, setCurrentPageIndex] = useState<number>(0);
  const [visitedPages, setVisitedPages] = useState<Set<number>>(() => new Set([0]));
  const [pageDwellTime, setPageDwellTime] = useState<Record<number, number>>({});
  const [direction, setDirection] = useState<1 | -1>(1);

  const activeIndexRef = useRef(currentPageIndex);
  const onPageChangeRef = useRef(onPageChange);

  useEffect(() => {
    activeIndexRef.current = currentPageIndex;
    onPageChangeRef.current = onPageChange;
  });

  const goToPage = useCallback((idx: number) => {
    if (idx < 0 || idx >= totalPages) return;
    setDirection(idx >= activeIndexRef.current ? 1 : -1);
    setCurrentPageIndex(idx);
    activeIndexRef.current = idx;
    setVisitedPages((prev) => (prev.has(idx) ? prev : new Set(prev).add(idx)));
    onPageChangeRef.current?.(idx);
    scrollContainerToTop(containerRef?.current || null);
  }, [totalPages, containerRef]);

  const nextPage = useCallback(() => {
    if (activeIndexRef.current < totalPages - 1) goToPage(activeIndexRef.current + 1);
  }, [totalPages, goToPage]);

  const prevPage = useCallback(() => {
    if (activeIndexRef.current > 0) goToPage(activeIndexRef.current - 1);
  }, [goToPage]);

  useEffect(() => {
    const timer = setInterval(() => {
      setPageDwellTime((prev) => ({ ...prev, [currentPageIndex]: (prev[currentPageIndex] || 0) + 1 }));
    }, 1000);
    return () => clearInterval(timer);
  }, [currentPageIndex]);

  useEffect(() => {
    if (typeof window === 'undefined' || totalPages <= 1) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      const el = (document.activeElement || e.target) as HTMLElement | null;
      if (el) {
        const tag = el.tagName.toUpperCase();
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (el.getAttribute('role') === 'slider' || el.isContentEditable || el.closest?.('input, textarea, select, [contenteditable="true"], [role="slider"]')) return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        nextPage();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        prevPage();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalPages, nextPage, prevPage]);

  const totalDwell = useMemo(() => Object.values(pageDwellTime).reduce((s, d) => s + d, 0), [pageDwellTime]);
  const isAllPagesVisited = useMemo(() => (totalPages <= 1 ? true : visitedPages.size === totalPages), [visitedPages.size, totalPages]);
  const isFinalPage = totalPages <= 1 ? true : currentPageIndex === totalPages - 1;
  const canMarkComplete = totalPages <= 1 ? true : isAllPagesVisited && isFinalPage && totalDwell >= minDwellSeconds;
  const remainingDwellSeconds = Math.max(0, minDwellSeconds - totalDwell);

  return {
    currentPageIndex,
    visitedPages,
    pageDwellTime,
    direction,
    isAllPagesVisited,
    isFinalPage,
    canMarkComplete,
    totalDwell,
    remainingDwellSeconds,
    goToPage,
    nextPage,
    prevPage,
  };
}

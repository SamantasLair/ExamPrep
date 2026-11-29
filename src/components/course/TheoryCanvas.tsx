'use client';

import React, { useMemo } from 'react';
import { cn } from '@/lib/utils';
import { parseSteppedCourseMarkdown, extractReadingTimeMinutes } from '@/lib/courseParser';
import { AnimatePresence, motion } from 'framer-motion';
import type { TheoryCanvasProps } from './theory/types';
import { useTheoryReadingTracker } from './theory/useTheoryReadingTracker';
import { useSteppedTheoryTracker } from './theory/useSteppedTheoryTracker';
import { TheoryHeader } from './theory/TheoryHeader';
import { TheoryPillStepper } from './theory/TheoryPillStepper';
import { TheoryMarkdownRenderer } from './theory/TheoryMarkdownRenderer';
import { TheoryActionBar } from './theory/TheoryActionBar';

export type { TheoryCanvasProps };

export function TheoryCanvas(props: TheoryCanvasProps) {
  const { title, markdownContent, estimatedMinutes, className, settings } = props;
  const tracker = useTheoryReadingTracker(props);
  const {
    containerRef,
    scrollProgress,
    isCompleted,
    isSubmitting,
    dwellMet,
    isReadyToComplete,
    dwellSeconds,
    minScrollDepthPct,
    handleToggleCompleted,
  } = tracker;

  const steps = useMemo(() => parseSteppedCourseMarkdown(markdownContent), [markdownContent]);
  const totalPages = steps.length;

  const steppedTracker = useSteppedTheoryTracker({
    totalPages,
    minDwellSeconds: settings?.readDwellSeconds ?? 15,
    containerRef,
  });

  const { currentPageIndex, visitedPages, direction, canMarkComplete, goToPage } = steppedTracker;
  const currentStep = steps[currentPageIndex] || steps[0] || { blocks: [] };

  const readingTime = useMemo(() => {
    if (estimatedMinutes && estimatedMinutes > 0) return estimatedMinutes;
    const totalStepMinutes = steps.reduce((sum, s) => sum + s.estimatedMinutes, 0);
    return totalStepMinutes > 0 ? totalStepMinutes : extractReadingTimeMinutes(markdownContent);
  }, [estimatedMinutes, steps, markdownContent]);

  const effectiveReadyToComplete = totalPages > 1 ? canMarkComplete : isReadyToComplete;

  return (
    <div ref={containerRef} className={cn('relative w-full pb-16', className)}>
      <div className="sticky top-0 left-0 right-0 h-1 bg-primary/20 z-40 pointer-events-none overflow-hidden" aria-hidden="true">
        <div
          className="h-full w-full bg-primary origin-left will-change-transform"
          style={{ transform: `scaleX(${Math.max(0, Math.min(100, scrollProgress)) / 100})` }}
        />
      </div>

      <article className="mx-auto max-w-[75ch] px-4 sm:px-6 lg:px-8 py-6">
        <TheoryHeader
          title={title}
          readingTime={readingTime}
          isCompleted={isCompleted}
          isReadyToComplete={effectiveReadyToComplete}
          dwellMet={dwellMet}
          scrollProgress={scrollProgress}
          dwellSeconds={dwellSeconds}
          minScrollDepthPct={minScrollDepthPct}
          isSubmitting={isSubmitting}
          onToggleCompleted={handleToggleCompleted}
        />

        {totalPages > 1 && (
          <div className="mb-6">
            <TheoryPillStepper
              steps={steps}
              activeIndex={currentPageIndex}
              visitedPages={visitedPages}
              onSelectPage={goToPage}
            />
          </div>
        )}

        <div className="relative min-h-[200px]">
          <AnimatePresence mode="wait" initial={false} custom={direction}>
            <motion.div
              key={currentPageIndex}
              custom={direction}
              initial={{ opacity: 0, x: direction > 0 ? 16 : -16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: direction > 0 ? -16 : 16 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <TheoryMarkdownRenderer blocks={currentStep.blocks} />
            </motion.div>
          </AnimatePresence>
        </div>

        <TheoryActionBar
          tracker={tracker}
          steppedTracker={steppedTracker}
          totalPages={totalPages}
          settings={settings}
        />
      </article>
    </div>
  );
}

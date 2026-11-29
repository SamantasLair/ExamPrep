'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { CheckCircle2, BookOpen, Check, ChevronLeft, ChevronRight } from 'lucide-react';
import type { useTheoryReadingTracker } from './useTheoryReadingTracker';
import type { useSteppedTheoryTracker } from './useSteppedTheoryTracker';
import type { CourseLearningSettings } from '@/lib/types';

export interface TheoryActionBarProps {
  tracker: ReturnType<typeof useTheoryReadingTracker>;
  steppedTracker: ReturnType<typeof useSteppedTheoryTracker>;
  totalPages: number;
  settings?: CourseLearningSettings;
}

export function TheoryActionBar({ tracker, steppedTracker, totalPages, settings }: TheoryActionBarProps) {
  const { isCompleted, isSubmitting, isReadyToComplete, dwellSeconds, minScrollDepthPct, handleToggleCompleted } = tracker;
  const { currentPageIndex, visitedPages, isFinalPage, canMarkComplete, remainingDwellSeconds, prevPage, nextPage } = steppedTracker;
  const effectiveReadyToComplete = totalPages > 1 ? canMarkComplete : isReadyToComplete;
  const isAllPagesVisited = visitedPages.size === totalPages;
  const canBypassTimer = Boolean(settings?.gatingPolicy && settings.gatingPolicy !== 'strict_linear');

  return (
    <footer className="mt-12 pt-6 border-t border-border/60">
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 rounded-xl bg-card border border-border/70 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className={cn(
              'size-10 rounded-full flex items-center justify-center border shrink-0',
              isCompleted
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-400'
                : 'bg-muted border-border text-muted-foreground'
            )}
          >
            {isCompleted ? <CheckCircle2 className="size-5" /> : <BookOpen className="size-5" />}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-foreground">
                {isCompleted
                  ? 'Materi telah selesai dipelajari'
                  : totalPages > 1
                    ? (isFinalPage ? (canMarkComplete ? 'Semua halaman telah dipelajari' : 'Halaman Terakhir') : `Halaman ${currentPageIndex + 1} dari ${totalPages}`)
                    : 'Sudah memahami materi ini?'}
              </p>
              {!isCompleted && effectiveReadyToComplete && (
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                  Siap Ditandai
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              {isCompleted
                ? 'Kemajuan Anda tersimpan ke sistem luring dan daring.'
                : totalPages > 1
                  ? isFinalPage
                    ? canMarkComplete
                      ? 'Tandai materi selesai untuk memperbarui progres kurikulum.'
                      : !isAllPagesVisited
                        ? `Kunjungi seluruh ${totalPages} halaman materi sebelum menyelesaikan (${visitedPages.size}/${totalPages} terbaca).`
                        : `Pelajari materi setidaknya ${remainingDwellSeconds} detik lagi untuk menyelesaikan.`
                    : 'Gunakan tombol di samping atau tombol panah keyboard (←/→) untuk berpindah halaman.'
                  : !isReadyToComplete
                    ? `Baca hingga tuntas (min. ${dwellSeconds}s & gulir ${minScrollDepthPct}%) untuk kesiapan pemahaman optimal.`
                    : 'Tandai materi selesai untuk memperbarui progres kurikulum.'}
            </p>
          </div>
        </div>

        {totalPages > 1 ? (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPageIndex === 0}
              onClick={prevPage}
              className="flex-1 sm:flex-none border-border/80"
            >
              <ChevronLeft className="size-4 mr-1" />
              <span>Halaman Sebelumnya</span>
            </Button>

            {currentPageIndex < totalPages - 1 ? (
              <Button
                variant="default"
                size="sm"
                onClick={nextPage}
                className="flex-1 sm:flex-none bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <span>Halaman Berikutnya</span>
                <ChevronRight className="size-4 ml-1" />
              </Button>
            ) : (
              <div
                className="relative flex items-center gap-2 flex-1 sm:flex-none"
                title={
                  !isCompleted && !canMarkComplete
                    ? !isAllPagesVisited
                      ? `Kunjungi seluruh ${totalPages} halaman terlebih dahulu (${visitedPages.size}/${totalPages})`
                      : `Pelajari materi ${remainingDwellSeconds} detik lagi`
                    : undefined
                }
              >
                {!isCompleted && !canMarkComplete && canBypassTimer && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleToggleCompleted(true)}
                    className="text-xs text-[#1F5138] hover:bg-[#E6F2EC] rounded-lg font-medium"
                  >
                    Lewati Timer (Mode Mandiri)
                  </Button>
                )}
                <Button
                  variant={isCompleted ? 'outline' : 'default'}
                  size="sm"
                  disabled={isSubmitting || (!isCompleted && !canMarkComplete)}
                  onClick={() => handleToggleCompleted(totalPages > 1 ? canMarkComplete : undefined)}
                  className={cn(
                    'w-full sm:w-auto font-medium transition-all shadow-xs',
                    isCompleted
                      ? 'border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                      : canMarkComplete
                        ? 'bg-primary text-primary-foreground hover:bg-primary/90 ring-2 ring-primary/20'
                        : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
                  )}
                >
                  {isCompleted ? (
                    <>
                      <CheckCircle2 className="size-4 mr-1.5" />
                      <span>Selesai (Klik untuk Batal)</span>
                    </>
                  ) : (
                    <>
                      <Check className="size-4 mr-1.5" />
                      <span>{canMarkComplete ? 'Tandai Selesai Dibaca' : 'Belum Selesai'}</span>
                    </>
                  )}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {!isCompleted && !isReadyToComplete && canBypassTimer && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => handleToggleCompleted(true)}
                className="text-xs text-[#1F5138] hover:bg-[#E6F2EC] rounded-lg font-medium"
              >
                Lewati Timer (Mode Mandiri)
              </Button>
            )}
            <Button
              variant={isCompleted ? 'outline' : 'default'}
              size="sm"
              disabled={isSubmitting || (!isCompleted && !isReadyToComplete)}
              onClick={() => handleToggleCompleted()}
              className={cn(
                'w-full sm:w-auto font-medium transition-all shadow-xs',
                isCompleted
                  ? 'border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                  : isReadyToComplete
                    ? 'bg-primary text-primary-foreground hover:bg-primary/90 ring-2 ring-primary/20'
                    : 'bg-muted text-muted-foreground cursor-not-allowed opacity-60'
              )}
            >
              {isCompleted ? (
                <>
                  <CheckCircle2 className="size-4 mr-1.5" />
                  <span>Selesai (Klik untuk Batal)</span>
                </>
              ) : (
                <>
                  <Check className="size-4 mr-1.5" />
                  <span>{isReadyToComplete ? 'Tandai Selesai Dibaca' : 'Belum Selesai Dibaca'}</span>
                </>
              )}
            </Button>
          </div>
        )}
      </div>
    </footer>
  );
}

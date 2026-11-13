'use client';

import { Button } from '@/components/ui/button';
import {
  ChevronLeft, ChevronRight, CheckCircle2, FileEdit,
  LayoutGrid, Flag
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Question } from '@/lib/types';

export interface ExamBottomBarProps {
  questions: Question[];
  currentSingleIdx: number;
  setCurrentSingleIdx: (action: number | ((prev: number) => number)) => void;
  currentBatchPage: number;
  setCurrentBatchPage: (action: number | ((prev: number) => number)) => void;
  displayMode: '1' | '5' | 'all';
  answeredCount: number;
  flaggedMap: Record<string, boolean>;
  onToggleFlag: (qId: string | number) => void;
  onOpenPalette: () => void;
  onOpenScratchpad: () => void;
  scratchpadOpen: boolean;
  scratchpadMinimized: boolean;
  setScratchpadMinimized: (action: boolean | ((prev: boolean) => boolean)) => void;
  onSubmitClick: () => void;
}

export function ExamBottomBar({
  questions,
  currentSingleIdx,
  setCurrentSingleIdx,
  currentBatchPage,
  setCurrentBatchPage,
  displayMode,
  answeredCount,
  flaggedMap,
  onToggleFlag,
  onOpenPalette,
  onOpenScratchpad,
  scratchpadOpen,
  scratchpadMinimized,
  setScratchpadMinimized,
  onSubmitClick,
}: ExamBottomBarProps) {
  const currentQ = questions[currentSingleIdx];

  return (
    <div className="h-14 border-t border-border/60 bg-card/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shadow-2xs shrink-0 z-10">
      {/* Left: Always the Question Palette Button */}
      <Button
        variant="outline"
        size="sm"
        onClick={onOpenPalette}
        className="h-9 px-3 sm:px-4 rounded-xl text-xs font-semibold border-border/80 hover:bg-muted gap-2 shrink-0"
      >
        <LayoutGrid className="w-4 h-4 text-primary" />
        <span>Daftar Soal</span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-muted font-bold tabular-nums text-foreground">
          {answeredCount}/{questions.length}
        </span>
      </Button>

      {/* Center: Mode-specific info/actions */}
      <div className="flex items-center gap-3">
        {displayMode === '1' && currentQ && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => onToggleFlag(currentQ.id)}
              className={cn(
                "h-9 px-3.5 rounded-xl text-xs font-semibold border transition-all gap-1.5",
                flaggedMap[currentQ.id]
                  ? "bg-amber-500/15 border-amber-500/50 text-amber-800 dark:text-amber-200 hover:bg-amber-500/25"
                  : "border-border/80 text-muted-foreground hover:text-foreground hover:bg-muted"
              )}
              title="Beri tanda ragu-ragu pada butir soal ini (Tekan 'F')"
            >
              <Flag className={cn("w-3.5 h-3.5", flaggedMap[currentQ.id] ? "fill-amber-500 text-amber-500" : "text-muted-foreground")} />
              <span className="hidden sm:inline">
                {flaggedMap[currentQ.id] ? 'Batal Ragu-ragu' : 'Tandai Ragu-ragu'}
              </span>
              <span className="text-[10px] opacity-60 font-mono hidden md:inline">[F]</span>
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                onOpenScratchpad();
                if (scratchpadMinimized) setScratchpadMinimized(false);
              }}
              className={cn(
                "h-9 px-3 rounded-xl text-xs font-semibold border border-dashed transition-all gap-1.5 hidden md:flex",
                scratchpadOpen ? "bg-primary/10 border-primary text-primary" : "border-border/80 text-muted-foreground hover:text-foreground"
              )}
              title="Buka / Tutup Lembar Coretan Mengapung (Tekan 'S' / 'C')"
            >
              <FileEdit className="w-3.5 h-3.5" />
              <span>Coretan</span>
              <span className="text-[10px] opacity-60 font-mono">[S]</span>
            </Button>
          </div>
        )}

        {displayMode === '5' && (
          <div className="text-xs font-semibold text-muted-foreground hidden sm:block">
            Halaman <span className="text-foreground font-bold tabular-nums">{currentBatchPage}</span> dari {Math.ceil(questions.length / 5)} (Soal {(currentBatchPage - 1) * 5 + 1}–{Math.min(currentBatchPage * 5, questions.length)})
          </div>
        )}

        {displayMode === 'all' && (
          <div className="text-xs font-semibold text-muted-foreground hidden sm:block">
            Menampilkan Semua <span className="text-foreground font-bold tabular-nums">{questions.length}</span> Soal
          </div>
        )}
      </div>

      {/* Right: Navigation / Submit Action */}
      <div className="flex items-center gap-2 shrink-0">
        {displayMode === '1' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={currentSingleIdx === 0}
              onClick={() => setCurrentSingleIdx(prev => Math.max(0, prev - 1))}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Sebelumnya</span>
            </Button>

            {currentSingleIdx >= questions.length - 1 ? (
              <Button
                size="sm"
                onClick={onSubmitClick}
                className="font-semibold gap-1.5 rounded-xl h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs text-xs"
              >
                <span>Tinjau & Kumpulkan</span>
                <CheckCircle2 className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentSingleIdx(prev => Math.min(questions.length - 1, prev + 1))}
                className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
              >
                <span className="hidden sm:inline">Selanjutnya</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </>
        )}

        {displayMode === '5' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={currentBatchPage === 1}
              onClick={() => {
                const newPage = Math.max(1, currentBatchPage - 1);
                setCurrentBatchPage(newPage);
                setCurrentSingleIdx((newPage - 1) * 5);
              }}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Hal Sebelumnya</span>
            </Button>

            {currentBatchPage >= Math.ceil(questions.length / 5) ? (
              <Button
                size="sm"
                onClick={onSubmitClick}
                className="font-semibold gap-1.5 rounded-xl h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs text-xs"
              >
                <span>Tinjau & Kumpulkan</span>
                <CheckCircle2 className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const newPage = Math.min(Math.ceil(questions.length / 5), currentBatchPage + 1);
                  setCurrentBatchPage(newPage);
                  setCurrentSingleIdx((newPage - 1) * 5);
                }}
                className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
              >
                <span className="hidden sm:inline">Hal Selanjutnya</span>
                <ChevronRight className="w-4 h-4" />
              </Button>
            )}
          </>
        )}

        {displayMode === 'all' && (
          <Button
            size="sm"
            onClick={onSubmitClick}
            className="font-semibold gap-1.5 rounded-xl h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs text-xs"
          >
            <span>Tinjau & Kumpulkan Ujian</span>
            <CheckCircle2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

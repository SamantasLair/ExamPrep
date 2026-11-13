'use client';

import { useMemo } from 'react';
import type { Question } from '@/lib/types';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { LayoutGrid, ChevronDown, SkipForward } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ExamPaletteModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questions: Question[];
  answers: Record<string | number, string>;
  flaggedMap: Record<string, boolean>;
  currentSingleIdx: number;
  displayMode: '1' | '5' | 'all';
  paletteFilter: 'all' | 'unanswered' | 'flagged' | 'answered';
  setPaletteFilter: (filter: 'all' | 'unanswered' | 'flagged' | 'answered') => void;
  onJumpToQuestion: (qId: string) => void;
  onJumpToFirstUnanswered: () => void;
  answeredCount: number;
  flaggedCount: number;
}

export function ExamPaletteModal({
  open,
  onOpenChange,
  questions,
  answers,
  flaggedMap,
  currentSingleIdx,
  displayMode,
  paletteFilter,
  setPaletteFilter,
  onJumpToQuestion,
  onJumpToFirstUnanswered,
  answeredCount,
  flaggedCount,
}: ExamPaletteModalProps) {
  const filteredPaletteQuestions = useMemo(() => {
    return questions.filter(q => {
      const isAns = answers[q.id] !== undefined && answers[q.id] !== '';
      const isFlag = !!flaggedMap[q.id];
      if (paletteFilter === 'unanswered') return !isAns;
      if (paletteFilter === 'flagged') return isFlag;
      if (paletteFilter === 'answered') return isAns;
      return true;
    });
  }, [questions, answers, flaggedMap, paletteFilter]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        showCloseButton={false}
        overlayClassName="bg-background/40 backdrop-blur-xs"
        className="max-w-3xl max-h-[90vh] flex flex-col p-0 rounded-2xl overflow-hidden border-border/80 shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-muted/20 shrink-0">
          <div className="space-y-0.5">
            <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
              <LayoutGrid className="w-4 h-4 text-primary" />
              Daftar Nomor Soal ({questions.length} Butir)
            </h2>
            <p className="text-xs text-muted-foreground">
              Pilih nomor soal untuk melompat langsung ke soal tersebut.
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-3 rounded-xl text-xs font-semibold border-border/80 hover:bg-muted gap-1.5"
          >
            <ChevronDown className="w-4 h-4" />
            <span>Tutup Navigasi</span>
          </Button>
        </div>

        <div className="px-6 py-3 border-b border-border/50 bg-card/60 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 text-[11px] text-muted-foreground font-medium flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-primary" />
              <span>Terjawab ({answeredCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-amber-500/20 border border-amber-500/50 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
              </span>
              <span>Ragu-ragu ({flaggedCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border border-border/80 bg-muted/40" />
              <span>Belum Dijawab ({questions.length - answeredCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border-2 border-primary bg-primary/10" />
              <span>Sedang Dibuka</span>
            </span>
          </div>

          <div className="flex items-center bg-muted/50 p-0.5 rounded-lg border border-border/60 text-xs">
            <button
              onClick={() => setPaletteFilter('all')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", paletteFilter === 'all' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            >
              Semua
            </button>
            <button
              onClick={() => setPaletteFilter('unanswered')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", paletteFilter === 'unanswered' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            >
              Belum ({questions.length - answeredCount})
            </button>
            <button
              onClick={() => setPaletteFilter('flagged')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", paletteFilter === 'flagged' ? "bg-amber-500/20 text-amber-700 dark:text-amber-300 shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            >
              Ragu ({flaggedCount})
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
            {filteredPaletteQuestions.map((q) => {
              const originalIndex = questions.findIndex(item => item.id === q.id);
              const isAnswered = answers[q.id] !== undefined && answers[q.id] !== '';
              const isFlag = !!flaggedMap[q.id];
              const isCurrent = displayMode === '1' && currentSingleIdx === originalIndex;

              return (
                <button
                  key={q.id}
                  onClick={() => {
                    onJumpToQuestion(q.id.toString());
                    onOpenChange(false);
                  }}
                  className={cn(
                    "h-10 w-full text-xs font-semibold tabular-nums rounded-xl flex items-center justify-center relative transition-all border cursor-pointer select-none",
                    isCurrent && "ring-2 ring-primary ring-offset-2 dark:ring-offset-card scale-[1.03] z-10",
                    isFlag
                      ? "border-amber-500 bg-amber-500/15 text-amber-800 dark:text-amber-200"
                      : isAnswered
                        ? "bg-primary text-primary-foreground border-transparent shadow-2xs"
                        : "bg-card border-border/70 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                  )}
                  title={`Soal #${originalIndex + 1}`}
                >
                  <span>{originalIndex + 1}</span>
                  {isFlag && (
                    <span className="w-2 h-2 rounded-full bg-amber-500 absolute top-1.5 right-1.5 shadow-2xs" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3 shrink-0">
          <div>
            {questions.some(q => answers[q.id] === undefined || answers[q.id] === '') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onJumpToFirstUnanswered();
                  onOpenChange(false);
                }}
                className="h-8 text-xs font-medium border-border/80 rounded-xl gap-1.5"
              >
                <SkipForward className="w-3.5 h-3.5 text-primary" />
                <span>Lompat ke Soal Kosong Pertama</span>
              </Button>
            )}
          </div>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Kembali ke Soal
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

import { LayoutGrid, XCircle, ChevronLeft, ChevronRight, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ReviewBottomToolbarProps {
  displayMode: '1' | '5' | 'all';
  correctCount: number;
  totalQuestions: number;
  wrongCount: number;
  currentSingleIdx: number;
  filteredQuestionsLength: number;
  currentBatchPage: number;
  totalBatchPages: number;
  onOpenMatrix: () => void;
  onJumpToNextWrong: () => void;
  onSinglePrev: () => void;
  onSingleNext: () => void;
  onBatchPrev: () => void;
  onBatchNext: () => void;
  onFinish: () => void;
}

export function ReviewBottomToolbar({
  displayMode,
  correctCount,
  totalQuestions,
  wrongCount,
  currentSingleIdx,
  filteredQuestionsLength,
  currentBatchPage,
  totalBatchPages,
  onOpenMatrix,
  onJumpToNextWrong,
  onSinglePrev,
  onSingleNext,
  onBatchPrev,
  onBatchNext,
  onFinish
}: ReviewBottomToolbarProps) {
  return (
    <div className="h-14 border-t border-border/60 bg-card/95 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between shadow-2xs shrink-0 z-10">
      <Button
        variant="outline"
        size="sm"
        onClick={onOpenMatrix}
        className="h-9 px-3 sm:px-4 rounded-xl text-xs font-semibold border-border/80 hover:bg-muted gap-2 shrink-0"
      >
        <LayoutGrid className="w-4 h-4 text-primary" />
        <span>Matriks Evaluasi</span>
        <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-bold tabular-nums">
          {correctCount}/{totalQuestions}
        </span>
      </Button>

      <div className="flex items-center gap-3">
        {wrongCount > 0 && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onJumpToNextWrong}
            className="h-8 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-xl gap-1.5"
            title="Lompat ke butir soal salah berikutnya"
          >
            <XCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Soal Salah Berikutnya</span>
          </Button>
        )}

        {displayMode === '5' && (
          <div className="text-xs font-semibold text-muted-foreground hidden sm:block">
            Halaman <span className="text-foreground font-bold tabular-nums">{currentBatchPage}</span> dari {totalBatchPages}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 shrink-0">
        {displayMode === '1' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={currentSingleIdx === 0}
              onClick={onSinglePrev}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span className="hidden sm:inline">Sebelumnya</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={currentSingleIdx >= filteredQuestionsLength - 1}
              onClick={onSingleNext}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <span className="hidden sm:inline">Selanjutnya</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </>
        )}

        {displayMode === '5' && (
          <>
            <Button
              variant="outline"
              size="sm"
              disabled={currentBatchPage === 1}
              onClick={onBatchPrev}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Hal Sebelumnya</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              disabled={currentBatchPage >= totalBatchPages}
              onClick={onBatchNext}
              className="font-semibold gap-1.5 rounded-xl h-9 px-3.5 border-border/80 hover:bg-muted text-xs"
            >
              <span>Hal Selanjutnya</span>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </>
        )}

        {displayMode === 'all' && (
          <Button
            size="sm"
            onClick={onFinish}
            className="font-semibold gap-1.5 rounded-xl h-9 px-4 bg-primary text-primary-foreground hover:bg-primary/90 shadow-xs text-xs"
          >
            <span>Selesai Tinjau</span>
            <CheckCircle2 className="w-4 h-4" />
          </Button>
        )}
      </div>
    </div>
  );
}

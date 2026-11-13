import { ArrowLeft, LayoutGrid, CheckCircle2, XCircle, Type } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TestRow, AttemptRow } from '@/lib/types';

interface ReviewCommandBarProps {
  test: TestRow;
  attempt: AttemptRow | null;
  displayMode: '1' | '5' | 'all';
  currentSingleIdx: number;
  filteredQuestionsLength: number;
  currentBatchPage: number;
  totalBatchPages: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  textSize: 'normal' | 'medium' | 'large';
  onBack: () => void;
  onOpenMatrix: () => void;
  onModeChange: (mode: '1' | '5' | 'all') => void;
  onToggleTextSize: () => void;
  onFinish: () => void;
}

export function ReviewCommandBar({
  test,
  attempt,
  displayMode,
  currentSingleIdx,
  filteredQuestionsLength,
  currentBatchPage,
  totalBatchPages,
  correctCount,
  wrongCount,
  unansweredCount,
  onBack,
  onOpenMatrix,
  onModeChange,
  onToggleTextSize,
  onFinish
}: ReviewCommandBarProps) {
  return (
    <header className="h-14 border-b border-border/60 bg-card/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-20 shadow-2xs">
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="outline"
          size="sm"
          onClick={onBack}
          className="h-8 px-2.5 rounded-xl text-xs font-semibold border-border/70 text-foreground hover:bg-muted gap-1.5 shrink-0"
          title="Kembali ke Beranda Siswa"
        >
          <ArrowLeft className="w-4 h-4" />
          <span className="hidden sm:inline">Beranda</span>
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenMatrix}
          className="h-8 px-2.5 rounded-xl text-xs font-semibold border-border/70 text-foreground hover:bg-muted gap-1.5 shrink-0"
          title="Buka matriks 50 soal"
        >
          <LayoutGrid className="w-4 h-4 text-primary" />
          <span className="hidden sm:inline">Matriks Soal</span>
        </Button>

        <div className="h-4 w-px bg-border/60 hidden sm:block" />

        <div className="flex items-center gap-2 min-w-0">
          <h1 className="text-xs sm:text-sm font-semibold tracking-tight truncate max-w-[150px] sm:max-w-xs md:max-w-sm text-foreground">
            {test.title}
          </h1>
          {attempt && (
            <span className="text-[11px] px-2 py-0.5 rounded-md bg-primary/10 text-primary font-bold shrink-0 hidden md:inline tabular-nums">
              Skor: {attempt.score}
            </span>
          )}
          {displayMode === '1' ? (
            <span className="text-[11px] font-medium text-muted-foreground hidden lg:inline shrink-0 tabular-nums">
              • Soal #{currentSingleIdx + 1} dari {filteredQuestionsLength}
            </span>
          ) : displayMode === '5' ? (
            <span className="text-[11px] font-medium text-muted-foreground hidden lg:inline shrink-0 tabular-nums">
              • Halaman {currentBatchPage} dari {totalBatchPages}
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground hidden lg:inline shrink-0 tabular-nums">
              • Semua Soal
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 bg-muted/40 border border-border/60 rounded-xl px-3 py-1 shrink-0 text-xs">
        <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300 font-semibold tabular-nums">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>{correctCount}</span>
          <span className="hidden sm:inline text-[11px] font-normal text-muted-foreground">Benar</span>
        </span>
        <span className="text-muted-foreground/40">•</span>
        <span className="flex items-center gap-1 text-destructive font-semibold tabular-nums">
          <XCircle className="w-3.5 h-3.5" />
          <span>{wrongCount}</span>
          <span className="hidden sm:inline text-[11px] font-normal text-muted-foreground">Salah</span>
        </span>
        <span className="text-muted-foreground/40 hidden sm:inline">•</span>
        <span className="hidden sm:flex items-center gap-1 text-muted-foreground font-semibold tabular-nums">
          <span>{unansweredCount}</span>
          <span className="text-[11px] font-normal">Kosong</span>
        </span>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <div className="hidden md:flex items-center bg-muted/40 border border-border/60 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => onModeChange('1')}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
              displayMode === '1' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
            )}
            title="1 Soal per layar"
          >
            1 Soal
          </button>
          <button
            onClick={() => onModeChange('5')}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
              displayMode === '5' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
            )}
            title="5 Soal per halaman"
          >
            5 Soal
          </button>
          <button
            onClick={() => onModeChange('all')}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-all",
              displayMode === 'all' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
            )}
            title="Semua Soal"
          >
            Semua
          </button>
        </div>

        <Button
          size="sm"
          variant="ghost"
          onClick={onToggleTextSize}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg"
          title="Ubah ukuran teks (Normal / Sedang / Besar)"
        >
          <Type className="w-4 h-4" />
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onFinish}
          className="h-8 px-3 text-xs font-semibold rounded-lg border-border/80 hover:bg-muted"
        >
          Selesai
        </Button>
      </div>
    </header>
  );
}

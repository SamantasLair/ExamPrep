import { LayoutGrid, Layers, Brain, ChevronDown, AlertTriangle, XCircle } from 'lucide-react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Question } from '@/lib/types';
import type { TopicCluster } from './useReviewTopicClusters';

interface ReviewMatrixDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  questions: Question[];
  filteredQuestions: Question[];
  currentSingleIdx: number;
  displayMode: '1' | '5' | 'all';
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  questionStatusMap: Record<string, 'correct' | 'wrong' | 'unanswered'>;
  topicClusters: TopicCluster[];
  matrixViewMode: 'grid' | 'clusters';
  setMatrixViewMode: (mode: 'grid' | 'clusters') => void;
  activeFilter: 'all' | 'correct' | 'wrong' | 'unanswered';
  onFilterChange: (filter: 'all' | 'correct' | 'wrong' | 'unanswered') => void;
  onNavigateToQuestion: (qId: string | number) => void;
  onJumpToFirstWrong: () => void;
}

export function ReviewMatrixDialog({
  open,
  onOpenChange,
  questions,
  filteredQuestions,
  currentSingleIdx,
  displayMode,
  correctCount,
  wrongCount,
  unansweredCount,
  questionStatusMap,
  topicClusters,
  matrixViewMode,
  setMatrixViewMode,
  activeFilter,
  onFilterChange,
  onNavigateToQuestion,
  onJumpToFirstWrong
}: ReviewMatrixDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-3xl max-h-[90vh] flex flex-col p-0 rounded-2xl overflow-hidden border-border/80 shadow-2xl">
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-muted/20 shrink-0">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-semibold tracking-tight text-foreground flex items-center gap-2">
                <LayoutGrid className="w-4 h-4 text-primary" />
                Matriks Evaluasi Jawaban ({questions.length} Butir)
              </h2>
              <div className="flex items-center bg-muted/70 p-0.5 rounded-lg border border-border/60 ml-2">
                <button
                  onClick={() => setMatrixViewMode('grid')}
                  className={cn(
                    "px-2.5 py-0.5 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5",
                    matrixViewMode === 'grid' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Layers className="w-3 h-3" />
                  <span>Grid Nomor</span>
                </button>
                <button
                  onClick={() => setMatrixViewMode('clusters')}
                  className={cn(
                    "px-2.5 py-0.5 rounded-md text-[11px] font-medium transition-all flex items-center gap-1.5",
                    matrixViewMode === 'clusters' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Brain className="w-3 h-3 text-primary" />
                  <span>Klaster Kognitif ({topicClusters.length})</span>
                </button>
              </div>
            </div>
            <p className="text-xs text-muted-foreground">
              {matrixViewMode === 'grid'
                ? 'Pilih nomor soal untuk meninjau detail pembahasan dan kunci jawaban.'
                : 'Diagnosis kelemahan per topik/taksonomi materi dan jalur pembenahan kognitif.'}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-3 rounded-xl text-xs font-semibold border-border/80 hover:bg-muted gap-1.5"
          >
            <ChevronDown className="w-4 h-4" />
            <span>Tutup Matriks</span>
          </Button>
        </div>

        <div className="px-6 py-3 border-b border-border/50 bg-card/60 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          <div className="flex items-center gap-3 sm:gap-4 text-[11px] text-muted-foreground font-medium flex-wrap">
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500/20 border border-emerald-500/50 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              </span>
              <span>Benar ({correctCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-destructive/20 border border-destructive/50 flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-destructive" />
              </span>
              <span>Salah ({wrongCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border border-border/80 bg-muted/40" />
              <span>Kosong ({unansweredCount})</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm border-2 border-primary bg-primary/10" />
              <span>Sedang Ditinjau</span>
            </span>
          </div>

          <div className="flex items-center bg-muted/50 p-0.5 rounded-lg border border-border/60 text-xs">
            <button
              onClick={() => onFilterChange('all')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", activeFilter === 'all' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            >
              Semua
            </button>
            <button
              onClick={() => onFilterChange('wrong')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", activeFilter === 'wrong' ? "bg-destructive/15 text-destructive font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground")}
            >
              Salah ({wrongCount})
            </button>
            <button
              onClick={() => onFilterChange('correct')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", activeFilter === 'correct' ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground")}
            >
              Benar ({correctCount})
            </button>
            <button
              onClick={() => onFilterChange('unanswered')}
              className={cn("px-2.5 py-1 rounded-md text-[11px] font-medium transition-all", activeFilter === 'unanswered' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            >
              Kosong ({unansweredCount})
            </button>
          </div>
        </div>

        {matrixViewMode === 'grid' ? (
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2.5">
              {questions.map((q, idx) => {
                const status = questionStatusMap[q.id];
                const isCurrentInSingle = displayMode === '1' && filteredQuestions[currentSingleIdx]?.id === q.id;

                return (
                  <button
                    key={q.id}
                    onClick={() => {
                      onNavigateToQuestion(q.id);
                      onOpenChange(false);
                    }}
                    className={cn(
                      "h-10 w-full text-xs font-semibold tabular-nums rounded-xl flex items-center justify-center relative transition-all border cursor-pointer select-none",
                      isCurrentInSingle && "ring-2 ring-primary ring-offset-2 dark:ring-offset-card scale-[1.03] z-10",
                      status === 'correct'
                        ? "bg-emerald-500/15 border-emerald-500/40 text-emerald-800 dark:text-emerald-200 hover:bg-emerald-500/25"
                        : status === 'wrong'
                          ? "bg-destructive/15 border-destructive/40 text-destructive hover:bg-destructive/25"
                          : "bg-card border-border/70 text-muted-foreground hover:border-primary/50 hover:text-foreground"
                    )}
                    title={`Soal #${idx + 1}: ${status === 'correct' ? 'Benar' : status === 'wrong' ? 'Salah' : 'Tidak Dijawab'}`}
                  >
                    <span>{idx + 1}</span>
                    {status === 'correct' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 absolute top-1.5 right-1.5" />
                    )}
                    {status === 'wrong' && (
                      <span className="w-1.5 h-1.5 rounded-full bg-destructive absolute top-1.5 right-1.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-4">
            <div className="flex items-center gap-2 p-3 bg-primary/10 rounded-xl border border-primary/20 text-xs text-primary font-medium">
              <Brain className="w-4 h-4 shrink-0 text-primary" />
              <span>
                <strong>Peta Jalur Kognisi:</strong> Analisis pola kesalahan per topik. Butir soal dengan rasio kesalahan tertinggi diprioritaskan di atas untuk peninjauan remedial terarah.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {topicClusters.map((cluster) => {
                const accuracyPct = Math.round((cluster.correct / cluster.total) * 100);
                const isCritical = cluster.wrong > 0 && accuracyPct < 60;

                return (
                  <div
                    key={cluster.topic}
                    className={cn(
                      "rounded-xl border p-4 transition-all flex flex-col justify-between gap-3 bg-card/60",
                      isCritical ? "border-destructive/30 bg-destructive/[0.02]" : "border-border/70"
                    )}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-semibold text-xs tracking-tight text-foreground flex items-center gap-1.5 truncate">
                          {isCritical && <AlertTriangle className="w-3.5 h-3.5 text-destructive shrink-0" />}
                          <span className="truncate">{cluster.topic}</span>
                        </h4>
                        <span className={cn(
                          "text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums shrink-0",
                          accuracyPct >= 80 
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" 
                            : accuracyPct >= 50 
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-300" 
                              : "bg-destructive/15 text-destructive"
                        )}>
                          Akurasi: {accuracyPct}%
                        </span>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        {cluster.correct} benar • {cluster.wrong} salah • {cluster.total - cluster.correct - cluster.wrong} kosong (Total {cluster.total} soal)
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {cluster.questions.map(({ q, index, status }) => (
                        <button
                          key={q.id}
                          onClick={() => {
                            onNavigateToQuestion(q.id);
                            onOpenChange(false);
                          }}
                          className={cn(
                            "h-7 min-w-7 px-2 text-[11px] font-semibold tabular-nums rounded-lg border transition-all cursor-pointer flex items-center justify-center gap-1",
                            status === 'correct' 
                              ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20" 
                              : status === 'wrong'
                                ? "bg-destructive/15 border-destructive/40 text-destructive hover:bg-destructive/25"
                                : "bg-muted border-border/80 text-muted-foreground hover:text-foreground"
                          )}
                          title={`Soal #${index}: ${status === 'correct' ? 'Benar' : status === 'wrong' ? 'Salah' : 'Kosong'}`}
                        >
                          <span>#{index}</span>
                          {status === 'wrong' && <span className="w-1.5 h-1.5 rounded-full bg-destructive shrink-0" />}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="px-6 py-3.5 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-3 shrink-0">
          <div>
            {wrongCount > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  onJumpToFirstWrong();
                  onOpenChange(false);
                }}
                className="h-8 text-xs font-medium border-border/80 rounded-xl gap-1.5 text-destructive hover:bg-destructive/10"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Lompat ke Soal Salah Pertama</span>
              </Button>
            )}
          </div>
          <Button
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90"
          >
            Kembali ke Pembahasan
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

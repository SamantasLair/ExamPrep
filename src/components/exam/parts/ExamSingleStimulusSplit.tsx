import React from 'react';
import { BookOpen, RotateCcw } from 'lucide-react';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { cn } from '@/lib/utils';
import type { ContentBlock } from '@/lib/types';

export interface ExamSingleStimulusSplitProps {
  stimulusBlocks: ContentBlock[];
  splitRatio: '50-50' | '60-40' | '40-60';
  onSetSplitRatio: (ratio: '50-50' | '60-40' | '40-60') => void;
  children: React.ReactNode;
  fontScale: number;
  onResetFontScale?: () => void;
}

export function ExamSingleStimulusSplit({
  stimulusBlocks,
  splitRatio,
  onSetSplitRatio,
  children,
  fontScale,
  onResetFontScale,
}: ExamSingleStimulusSplitProps): React.JSX.Element {
  const leftPaneWidthClass =
    splitRatio === '60-40'
      ? 'w-full lg:w-[60%]'
      : splitRatio === '40-60'
      ? 'w-full lg:w-[40%]'
      : 'w-full lg:w-1/2';

  const rightPaneWidthClass =
    splitRatio === '60-40'
      ? 'w-full lg:w-[40%]'
      : splitRatio === '40-60'
      ? 'w-full lg:w-[60%]'
      : 'w-full lg:w-1/2';

  return (
    <div className="min-h-full flex flex-col lg:flex-row overflow-hidden w-full">
      <div
        className={cn(
          "border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/10 p-6 md:p-8 pb-20 lg:overflow-y-auto custom-scrollbar transition-all duration-200",
          leftPaneWidthClass
        )}
      >
        <div className="max-w-xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-border/60">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-primary" />
              <span className="text-xs font-semibold uppercase tracking-wider text-foreground/80">
                Teks Stimulus / Kasus
              </span>
            </div>

            <div className="flex items-center gap-2">
              {onResetFontScale && (
                <button
                  type="button"
                  onClick={onResetFontScale}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-0.5 rounded-md border border-border/70 bg-card hover:bg-accent"
                  title="Reset ukuran font teks stimulus"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Reset Font</span>
                </button>
              )}

              <div className="hidden lg:flex items-center bg-card border border-border/70 rounded-lg p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => onSetSplitRatio('50-50')}
                  className={cn(
                    "px-2 py-0.5 rounded-md font-medium transition-all",
                    splitRatio === '50-50'
                      ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Bagi seimbang 50:50"
                >
                  50:50
                </button>
                <button
                  type="button"
                  onClick={() => onSetSplitRatio('60-40')}
                  className={cn(
                    "px-2 py-0.5 rounded-md font-medium transition-all",
                    splitRatio === '60-40'
                      ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Fokus baca teks 60:40"
                >
                  60:40
                </button>
                <button
                  type="button"
                  onClick={() => onSetSplitRatio('40-60')}
                  className={cn(
                    "px-2 py-0.5 rounded-md font-medium transition-all",
                    splitRatio === '40-60'
                      ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Fokus soal & opsi 40:60"
                >
                  40:60
                </button>
              </div>
            </div>
          </div>

          <div
            className="leading-relaxed text-foreground/90 font-normal"
            style={fontScale && fontScale !== 1 ? { fontSize: fontScale > 10 ? `${fontScale}%` : `${fontScale}rem` } : undefined}
          >
            <ContentBlockList blocks={stimulusBlocks} />
          </div>
        </div>
      </div>

      <div
        className={cn(
          "p-6 md:p-8 pb-20 lg:overflow-y-auto custom-scrollbar bg-background transition-all duration-200",
          rightPaneWidthClass
        )}
      >
        <div className="max-w-xl mx-auto">
          {children}
        </div>
      </div>
    </div>
  );
}

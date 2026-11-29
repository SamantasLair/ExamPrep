import { BookOpen } from 'lucide-react';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { cn } from '@/lib/utils';
import type { ContentBlock } from '@/lib/types';

interface ReviewStimulusPaneProps {
  stimulusBlocks: ContentBlock[];
  splitRatio: '50' | '60' | '40';
  setSplitRatio: (ratio: '50' | '60' | '40') => void;
  textSize: 'normal' | 'medium' | 'large';
}

export function ReviewStimulusPane({
  stimulusBlocks,
  splitRatio,
  setSplitRatio,
  textSize
}: ReviewStimulusPaneProps) {
  return (
    <div
      className={cn(
        "border-b lg:border-b-0 lg:border-r border-border/60 bg-muted/10 p-6 md:p-8 pb-20 lg:overflow-y-auto custom-scrollbar transition-all duration-200",
        splitRatio === '60' ? "w-full lg:w-[60%]" : splitRatio === '40' ? "w-full lg:w-[40%]" : "w-full lg:w-1/2"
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

          <div className="hidden lg:flex items-center bg-card border border-border/70 rounded-lg p-0.5 text-[10px]">
            <button
              onClick={() => setSplitRatio('50')}
              className={cn(
                "px-2 py-0.5 rounded-md font-medium transition-all",
                splitRatio === '50' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
              title="Bagi seimbang 50:50"
            >
              50:50
            </button>
            <button
              onClick={() => setSplitRatio('60')}
              className={cn(
                "px-2 py-0.5 rounded-md font-medium transition-all",
                splitRatio === '60' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
              title="Fokus baca teks 60:40"
            >
              60:40
            </button>
            <button
              onClick={() => setSplitRatio('40')}
              className={cn(
                "px-2 py-0.5 rounded-md font-medium transition-all",
                splitRatio === '40' ? "bg-primary text-primary-foreground font-semibold shadow-2xs" : "text-muted-foreground hover:text-foreground"
              )}
              title="Fokus pembahasan 40:60"
            >
              40:60
            </button>
          </div>
        </div>
        <div className={cn("leading-relaxed text-foreground/90 font-normal", textSize === 'large' ? 'text-base' : textSize === 'medium' ? 'text-[15px]' : 'text-sm')}>
          <ContentBlockList blocks={stimulusBlocks} />
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { Button } from '@/components/ui/button';
import { BookOpen, Sparkles, SplitSquareVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface LearnCommandBarControlsProps {
  activeTab: 'theory' | 'practice';
  setActiveTab: (tab: 'theory' | 'practice') => void;
  layoutMode: 'focus' | 'split';
  setLayoutMode: React.Dispatch<React.SetStateAction<'focus' | 'split'>>;
  practiceMode: 'openbook' | 'quiz';
  setPracticeMode: (mode: 'openbook' | 'quiz') => void;
  totalPracticeUnits: number;
  hasExercises: boolean;
  hasQuizzes: boolean;
  isQuizLocked?: boolean;
}

export function LearnCommandBarControls({
  activeTab,
  setActiveTab,
  layoutMode,
  setLayoutMode,
  practiceMode,
  setPracticeMode,
  totalPracticeUnits,
  hasExercises,
  hasQuizzes,
  isQuizLocked = false
}: LearnCommandBarControlsProps) {
  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center bg-muted/40 border border-border/60 rounded-xl p-1 shadow-2xs">
        <button
          type="button"
          onClick={() => setActiveTab('theory')}
          className={cn(
            'h-7 px-3 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
            activeTab === 'theory' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <BookOpen className="size-3.5 text-primary" />
          <span>Materi Teori</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('practice')}
          className={cn(
            'h-7 px-3 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer',
            activeTab === 'practice' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
          )}
        >
          <Sparkles className="size-3.5 text-amber-500" />
          <span>Latihan & Kuis</span>
          {totalPracticeUnits > 0 ? (
            <span className="ml-0.5 text-[10px] font-bold px-1.5 py-0.2 bg-amber-500/15 text-amber-600 dark:text-amber-400 rounded-full">
              {totalPracticeUnits}
            </span>
          ) : (
            <span className="ml-0.5 text-[10px] font-medium text-muted-foreground/60">(Kosong)</span>
          )}
        </button>
      </div>

      {activeTab === 'practice' && layoutMode === 'focus' && (
        <div className="hidden sm:flex items-center bg-muted/40 border border-border/60 rounded-xl p-1 text-xs gap-0.5">
          <button
            type="button"
            onClick={() => setPracticeMode('openbook')}
            className={cn(
              'h-7 px-2.5 rounded-lg font-semibold transition-all cursor-pointer flex items-center gap-1',
              practiceMode === 'openbook' ? 'bg-background text-foreground shadow-2xs' : 'text-muted-foreground hover:text-foreground'
            )}
          >
            <span>Latihan</span>
            {hasExercises ? <span className="w-1.5 h-1.5 rounded-full bg-amber-500" /> : <span className="text-[10px] text-muted-foreground/50">-</span>}
          </button>
          <button
            type="button"
            onClick={() => {
              if (isQuizLocked) return;
              setPracticeMode('quiz');
            }}
            disabled={isQuizLocked}
            className={cn(
              'h-7 px-2.5 rounded-lg font-semibold transition-all flex items-center gap-1',
              isQuizLocked
                ? 'opacity-40 cursor-not-allowed text-muted-foreground'
                : practiceMode === 'quiz'
                ? 'bg-background text-foreground shadow-2xs cursor-pointer'
                : 'text-muted-foreground hover:text-foreground cursor-pointer'
            )}
            title={isQuizLocked ? 'Selesaikan membaca materi teori terlebih dahulu untuk membuka kuis' : 'Kuis Evaluasi'}
          >
            <span>Kuis</span>
            {hasQuizzes ? (
              <span className={cn('w-1.5 h-1.5 rounded-full', isQuizLocked ? 'bg-muted-foreground/40' : 'bg-emerald-500')} />
            ) : (
              <span className="text-[10px] text-muted-foreground/50">-</span>
            )}
          </button>
        </div>
      )}

      <Button
        type="button"
        variant={layoutMode === 'split' ? 'default' : 'outline'}
        size="sm"
        onClick={() => setLayoutMode((prev) => (prev === 'focus' ? 'split' : 'focus'))}
        className="hidden lg:inline-flex h-8 px-2.5 text-xs font-medium rounded-xl gap-1.5 cursor-pointer border-border/70"
      >
        <SplitSquareVertical className="size-3.5" />
        <span>{layoutMode === 'split' ? 'Mode Fokus' : 'Bagi Layar'}</span>
      </Button>
    </div>
  );
}

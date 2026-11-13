'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { OpenBookNavigationProps } from './types';

export function OpenBookNavigation({
  questions,
  currentIndex,
  onSelectIndex,
  answers,
  submittedStatus,
  onPrev,
  onNext,
  onReset,
  className,
}: OpenBookNavigationProps) {
  const totalQuestions = questions.length;

  return (
    <div
      className={cn(
        'h-11 px-4 border-b border-border/60 bg-card flex items-center justify-between gap-3 shrink-0 select-none',
        className
      )}
    >
      {/* Horizontal Question Index Matrix */}
      <div className="flex items-center gap-1.5 overflow-x-auto py-1">
        {questions.map((q, idx) => {
          const isSelected = idx === currentIndex;
          const isAnswered = !!answers[String(q.id)];
          const isGraded = !!submittedStatus[String(q.id)];
          const isCorrect = isGraded && answers[String(q.id)] === q.correctAnswer;

          return (
            <button
              key={q.id}
              type="button"
              onClick={() => onSelectIndex(idx)}
              className={cn(
                'w-7 h-7 rounded-md text-xs font-semibold flex items-center justify-center transition-all shrink-0 border',
                isSelected && 'ring-2 ring-primary ring-offset-1',
                isGraded
                  ? isCorrect
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-rose-600 text-white border-rose-600'
                  : isAnswered
                  ? 'bg-primary/15 text-primary border-primary/40'
                  : 'bg-muted/40 text-muted-foreground border-border/70 hover:bg-muted'
              )}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Navigation & Action Controls */}
      <div className="flex items-center gap-1 shrink-0">
        {onReset && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
            onClick={onReset}
            title="Ulangi Latihan dari Awal"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </Button>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          disabled={currentIndex === 0}
          onClick={onPrev}
          title="Soal Sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        <span className="text-xs font-semibold px-1 text-muted-foreground">
          {currentIndex + 1}/{Math.max(1, totalQuestions)}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="h-7 w-7 p-0"
          disabled={currentIndex >= totalQuestions - 1}
          onClick={onNext}
          title="Soal Berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}

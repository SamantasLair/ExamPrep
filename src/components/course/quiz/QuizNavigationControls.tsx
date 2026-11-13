'use client';

import React from 'react';
import { ChevronLeft, ChevronRight, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { QuizNavigationControlsProps } from './types';

export function QuizNavigationControls({
  currentIndex,
  totalQuestions,
  isSubmitting,
  onPrevious,
  onNext,
  onSubmit,
}: QuizNavigationControlsProps) {
  return (
    <div className="flex items-center justify-between pt-4 border-t border-border/60">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={onPrevious}
        disabled={currentIndex === 0}
        className="text-xs font-semibold gap-1.5 h-8 px-3 border-border/80"
      >
        <ChevronLeft className="w-3.5 h-3.5" />
        Sebelumnya
      </Button>

      <span className="hidden sm:inline text-xs text-muted-foreground font-medium">
        Navigasi Keyboard: [A - E] & [Panah Kiri/Kanan]
      </span>

      {currentIndex === totalQuestions - 1 ? (
        <Button
          type="button"
          size="sm"
          onClick={onSubmit}
          disabled={isSubmitting || totalQuestions === 0}
          className="text-xs font-semibold gap-1.5 h-8 px-3 shadow-xs"
        >
          <Send className="w-3.5 h-3.5" />
          Kumpulkan Kuis
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onNext}
          className="text-xs font-semibold gap-1.5 h-8 px-3 border-border/80"
        >
          Selanjutnya
          <ChevronRight className="w-3.5 h-3.5" />
        </Button>
      )}
    </div>
  );
}

'use client';

import React from 'react';
import { HelpCircle, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { QuizHeaderProps } from './types';

export function QuizHeader({
  title,
  passingScore,
  answeredCount,
  totalQuestions,
  progressPercentage,
  hideHeader = false,
  isSubmitting,
  onOpenSubmitDialog,
  className,
}: QuizHeaderProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {!hideHeader && (
        <div className="h-14 border border-border/80 bg-card rounded-2xl px-4 sm:px-6 flex items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <HelpCircle className="w-4 h-4 text-primary" />
            </div>
            <div className="truncate">
              <h2 className="text-sm font-semibold text-foreground truncate">
                {title || 'Kuis Penentu Progres'}
              </h2>
              <p className="text-[11px] text-muted-foreground truncate">
                Batas Kelulusan: {passingScore}%
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="hidden sm:flex items-center gap-2 px-3 py-1 rounded-lg bg-muted/50 border border-border/70 text-xs">
              <span className="text-muted-foreground font-medium">Terjawab:</span>
              <span className="font-semibold text-foreground">
                {answeredCount} / {totalQuestions}
              </span>
            </div>

            <Button
              size="sm"
              onClick={onOpenSubmitDialog}
              disabled={isSubmitting || totalQuestions === 0}
              className="text-xs font-semibold h-8 px-3 gap-1.5 shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kumpulkan Kuis</span>
            </Button>
          </div>
        </div>
      )}

      <div className="space-y-1.5 px-1">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>Progres Pengerjaan</span>
          <span className="font-semibold text-foreground">{progressPercentage}%</span>
        </div>
        <Progress value={progressPercentage} className="h-1.5" />
      </div>
    </div>
  );
}

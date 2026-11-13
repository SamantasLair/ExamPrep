'use client';

import React from 'react';
import { Clock, CheckCircle2, BookOpen, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { TheoryHeaderProps } from './types';

export function TheoryHeader({
  title,
  readingTime,
  isCompleted,
  isReadyToComplete = false,
  scrollProgress = 0,
  isSubmitting = false,
  onToggleCompleted,
  className,
}: TheoryHeaderProps) {
  return (
    <header className={cn('mb-8 border-b border-border/60 pb-5', className)}>
      <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-muted-foreground mb-3 font-medium">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 bg-muted/50 px-2.5 py-1 rounded-full border border-border/40">
            <Clock className="size-3.5" />
            <span>{readingTime} menit baca</span>
          </div>
          {isCompleted ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs">
              <CheckCircle2 className="size-3.5" />
              Selesai Dipelajari
            </span>
          ) : isReadyToComplete ? (
            <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-semibold bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-0.5 rounded-full text-xs">
              <Check className="size-3.5" />
              Siap Ditandai ({Math.round(scrollProgress)}%)
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-muted-foreground bg-muted/40 border border-border/40 px-2.5 py-0.5 rounded-full text-xs">
              <BookOpen className="size-3.5" />
              <span>{Math.round(scrollProgress)}% terbaca</span>
            </span>
          )}
        </div>

        {onToggleCompleted && (
          <Button
            variant={isCompleted ? 'outline' : 'default'}
            size="xs"
            disabled={isSubmitting || (!isCompleted && !isReadyToComplete)}
            onClick={onToggleCompleted}
            className={cn(
              'h-7 px-2.5 text-xs font-medium transition-all shadow-xs',
              isCompleted
                ? 'border-emerald-600/30 text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30'
                : isReadyToComplete
                  ? 'bg-primary text-primary-foreground hover:bg-primary/90'
                  : 'bg-muted text-muted-foreground opacity-60 cursor-not-allowed'
            )}
          >
            {isCompleted ? (
              <>
                <CheckCircle2 className="size-3 mr-1" />
                <span>Selesai</span>
              </>
            ) : (
              <>
                <Check className="size-3 mr-1" />
                <span>{isReadyToComplete ? 'Tandai Selesai' : 'Belum Selesai'}</span>
              </>
            )}
          </Button>
        )}
      </div>

      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground leading-tight">
        {title}
      </h1>
    </header>
  );
}

'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';
import { Send } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuizQuestionMatrixHUDProps } from './types';

export function QuizQuestionMatrixHUD({
  questions,
  currentIndex,
  answers,
  answeredCount,
  totalQuestions,
  isSubmitting,
  onSelectIndex,
  onSubmit,
}: QuizQuestionMatrixHUDProps) {
  return (
    <Card className="border-border/80 shadow-2xs">
      <CardContent className="p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between border-b border-border/60 pb-2.5">
          <span className="text-xs font-semibold text-foreground">Daftar Soal</span>
          <span className="text-xs text-muted-foreground">
            {answeredCount} / {totalQuestions} Terisi
          </span>
        </div>

        {/* Number Grid Matrix */}
        <div className="grid grid-cols-5 gap-2">
          {questions.map((q, idx) => {
            const isCurrent = idx === currentIndex;
            const isAnswered = !!answers[String(q.id)];

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onSelectIndex(idx)}
                className={cn(
                  'h-9 rounded-lg text-xs font-semibold flex items-center justify-center border transition-all cursor-pointer select-none',
                  isCurrent && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
                  isAnswered
                    ? 'bg-primary text-primary-foreground border-primary font-bold shadow-2xs'
                    : 'bg-card border-border/70 text-foreground hover:bg-muted'
                )}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>

        <Separator />

        {/* Information Legend */}
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-primary border border-primary shrink-0" />
            <span>Sudah Terjawab</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-card border border-border/70 shrink-0" />
            <span>Belum Terjawab</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded border-2 border-primary shrink-0" />
            <span>Posisi Saat Ini</span>
          </div>
        </div>

        <Separator />

        {/* Complete Confirmation Button */}
        <Button
          type="button"
          onClick={onSubmit}
          disabled={isSubmitting || totalQuestions === 0}
          className="w-full text-xs font-semibold h-9 gap-2 shadow-xs"
        >
          <Send className="w-3.5 h-3.5" />
          Selesaikan dan Kumpulkan
        </Button>
      </CardContent>
    </Card>
  );
}

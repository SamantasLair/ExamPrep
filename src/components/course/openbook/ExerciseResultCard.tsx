'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  CheckCircle2,
  XCircle,
  HelpCircle,
  RotateCcw,
  ArrowRight,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ExerciseResultCardProps {
  score: number;
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  onRetry: () => void;
  onSwitchToQuiz?: () => void;
  onNextSubChapter?: () => void;
  onNextMaterial?: () => void;
  onBackToTheory?: () => void;
  hasNextMaterial?: boolean;
  hasQuizzes?: boolean;
  className?: string;
}

export function ExerciseResultCard({
  score,
  totalQuestions,
  correctCount,
  incorrectCount,
  onRetry,
  onSwitchToQuiz,
  onNextSubChapter,
  onNextMaterial,
  onBackToTheory,
  hasNextMaterial,
  hasQuizzes,
  className,
}: ExerciseResultCardProps) {
  const isPerfect = score === 100;
  const isGood = score >= 70;
  const hasQuizContent = hasQuizzes !== undefined ? hasQuizzes : Boolean(onSwitchToQuiz);

  return (
    <Card className={cn('border-border/80 bg-card shadow-xs max-w-2xl mx-auto', className)}>
      <CardContent className="p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            {isGood ? (
              <CheckCircle2 className="w-7 h-7 text-primary" />
            ) : (
              <Sparkles className="w-7 h-7 text-primary" />
            )}
          </div>

          <div className="space-y-1">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              Latihan Selesai!
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              {isPerfect
                ? 'Luar biasa! Seluruh soal dijawab dengan tepat.'
                : isGood
                ? 'Kerja bagus! Pemahaman konsep sudah mantap.'
                : 'Terus berlatih untuk menguatkan pemahaman konsep.'}
            </p>
          </div>

          <Badge
            variant={isGood ? 'default' : 'secondary'}
            className="text-xs px-3 py-1 font-semibold"
          >
            Akurasi {score}%
          </Badge>
        </div>

        {/* Score & Metrics Matrix */}
        <div className="grid grid-cols-3 gap-3">
          <div className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-muted/40 border border-border/70 text-center">
            <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
              <HelpCircle className="w-3.5 h-3.5" /> Total
            </span>
            <span className="text-lg font-bold text-foreground mt-0.5">{totalQuestions}</span>
          </div>

          <div className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-primary/5 border border-primary/20 text-center">
            <span className="text-[11px] font-medium text-primary flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" /> Benar
            </span>
            <span className="text-lg font-bold text-primary mt-0.5">{correctCount}</span>
          </div>

          <div className="flex flex-col items-center justify-center p-3.5 rounded-xl bg-destructive/5 border border-destructive/20 text-center">
            <span className="text-[11px] font-medium text-destructive flex items-center gap-1">
              <XCircle className="w-3.5 h-3.5" /> Salah
            </span>
            <span className="text-lg font-bold text-destructive mt-0.5">{incorrectCount}</span>
          </div>
        </div>

        <Separator className="bg-border/60" />

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={onRetry}
            className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 border-border/80"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Ulangi Latihan
          </Button>

          {onBackToTheory && (
            <Button
              type="button"
              variant="outline"
              onClick={onBackToTheory}
              className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 border-border/80"
            >
              <BookOpen className="w-3.5 h-3.5 text-primary" />
              Kembali ke Materi Teori
            </Button>
          )}

          {hasQuizContent && (
            <Button
              type="button"
              variant="default"
              onClick={onSwitchToQuiz}
              className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 shadow-xs"
            >
              Lanjut ke Kuis Evaluasi
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}

          {hasNextMaterial && onNextMaterial && (
            <Button
              type="button"
              variant={hasQuizContent ? 'outline' : 'default'}
              onClick={onNextMaterial}
              className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 shadow-xs"
            >
              Lanjut ke Materi Berikutnya
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}

          {!hasQuizContent && onNextSubChapter && (
            <Button
              type="button"
              variant="default"
              onClick={onNextSubChapter}
              className="w-full sm:w-auto text-xs font-semibold gap-2 h-9 shadow-xs"
            >
              Lanjut ke Sub-Bab Berikutnya
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

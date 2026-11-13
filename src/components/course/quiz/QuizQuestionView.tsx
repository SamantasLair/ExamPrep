'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { cn } from '@/lib/utils';
import type { QuizQuestionViewProps } from './types';

export function QuizQuestionView({
  question,
  questionNumber,
  totalQuestions,
  selectedAnswer,
  onSelectAnswer,
  children,
}: QuizQuestionViewProps) {
  if (!question) {
    return (
      <div className="py-12 text-center text-muted-foreground text-xs">
        Tidak ada soal yang tersedia untuk kuis ini.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Question Header & Type */}
      <div className="flex items-center justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs font-semibold px-2.5 py-0.5 border-border/80">
            Soal {questionNumber} / {totalQuestions}
          </Badge>
          <span className="text-xs text-muted-foreground font-medium">
            {question.type === 'MCQ' ? 'Pilihan Ganda' : 'Pertanyaan Terbuka'}
          </span>
        </div>

        {selectedAnswer ? (
          <Badge variant="secondary" className="text-xs font-medium px-2 py-0.5">
            Dipilih: {selectedAnswer}
          </Badge>
        ) : (
          <Badge variant="outline" className="text-xs text-muted-foreground px-2 py-0.5 border-dashed">
            Belum Dijawab
          </Badge>
        )}
      </div>

      {/* Question Content */}
      <div className="text-sm font-normal leading-relaxed text-foreground/95 max-w-[75ch]">
        <ContentBlockList blocks={question.body} />
      </div>

      {/* Multiple Choice Options with Tactile Keycaps (Rule #11 / Rule K) */}
      {question.type === 'MCQ' && question.options && (
        <div className="space-y-2.5 pt-1 max-w-[75ch]">
          {question.options.map((opt) => {
            const isSelected = selectedAnswer === opt.key;

            return (
              <div
                key={opt.key}
                onClick={() => onSelectAnswer(question.id, opt.key)}
                className={cn(
                  'group relative flex items-start gap-3.5 p-3.5 sm:p-4 rounded-xl border transition-all duration-150 cursor-pointer select-none text-sm',
                  'hover:border-foreground/30 hover:bg-muted/30',
                  isSelected
                    ? 'border-primary bg-primary/[0.04] ring-1 ring-primary/25 shadow-2xs'
                    : 'border-border/70 bg-card'
                )}
              >
                {/* Tactile Keycap Badge */}
                <div
                  className={cn(
                    'w-8 h-8 rounded-xl font-mono text-xs font-bold flex items-center justify-center shrink-0 border transition-all mt-0.5 shadow-2xs',
                    isSelected
                      ? 'bg-primary text-primary-foreground border-primary scale-105 animate-keycap-pop'
                      : 'bg-muted/60 text-muted-foreground border-border/80 group-hover:border-foreground/30 group-hover:text-foreground'
                  )}
                >
                  {opt.key}
                </div>

                {/* Option Content */}
                <div className="flex-1 text-sm font-normal leading-relaxed text-foreground/90 pt-0.5">
                  <ContentBlockList blocks={opt.body} />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {children}
    </div>
  );
}

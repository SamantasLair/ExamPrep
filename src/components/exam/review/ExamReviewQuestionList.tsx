'use client';

import React, { useMemo } from 'react';
import type { Question } from '@/lib/types';
import { QuestionRenderer } from '@/components/exam/QuestionRenderer';
import { StimulusRenderer } from '@/components/exam/StimulusRenderer';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type BatchReviewItem =
  | { type: 'question'; question: Question }
  | { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] };

export function buildBatchReviewItems(
  filteredQuestions: Question[],
  currentBatchPage: number,
  batchSize: number = 5
): BatchReviewItem[] {
  const startIdx = (currentBatchPage - 1) * batchSize;
  const batch = filteredQuestions.slice(startIdx, startIdx + batchSize);
  const items: BatchReviewItem[] = [];
  let currentGroup: { type: 'stimulus_group'; stimulus_id: string; content: string; questions: Question[] } | null = null;

  for (const q of batch) {
    if (q.stimulus_id && q.stimulus_content) {
      if (currentGroup && currentGroup.stimulus_id === q.stimulus_id) {
        currentGroup.questions.push(q);
      } else {
        currentGroup = { type: 'stimulus_group', stimulus_id: q.stimulus_id, content: q.stimulus_content, questions: [q] };
        items.push(currentGroup);
      }
    } else {
      currentGroup = null;
      items.push({ type: 'question', question: q });
    }
  }
  return items;
}

export interface ExamReviewBatchModeProps {
  filteredQuestions: Question[];
  currentBatchPage: number;
  responses: Record<string, string>;
  feedbackMode: 'graded' | 'neutral';
  textSize: 'normal' | 'medium' | 'large';
  syncActiveQuestion: (qId: string | number) => void;
  batchReviewItems?: BatchReviewItem[];
  totalBatchPages?: number;
  onBatchPrev?: () => void;
  onBatchNext?: () => void;
}

export function ExamReviewBatchMode({
  filteredQuestions,
  currentBatchPage,
  responses,
  feedbackMode,
  textSize,
  syncActiveQuestion,
  batchReviewItems: initialBatchItems,
  totalBatchPages,
  onBatchPrev,
  onBatchNext
}: ExamReviewBatchModeProps): React.JSX.Element {
  const batchReviewItems = useMemo(() => {
    if (initialBatchItems) return initialBatchItems;
    return buildBatchReviewItems(filteredQuestions, currentBatchPage);
  }, [initialBatchItems, filteredQuestions, currentBatchPage]);

  return (
    <div className="max-w-4xl xl:max-w-5xl mx-auto space-y-8 py-6 pb-24 px-4 sm:px-6">
      {batchReviewItems.map((item, idx) => {
        const prevItem = idx > 0 ? batchReviewItems[idx - 1] : null;
        const showTransitionToStandalone = prevItem && prevItem.type === 'stimulus_group' && item.type === 'question';
        const showTransitionToStimulus = prevItem && prevItem.type === 'question' && item.type === 'stimulus_group';

        return (
          <div key={item.type === 'stimulus_group' ? (item.stimulus_id || idx) : item.question.id} className="space-y-6">
            {showTransitionToStandalone && (
              <div className="my-8 flex items-center gap-3">
                <div className="h-px flex-1 bg-border/60" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-3 py-1 rounded-full bg-muted/60 border border-border/50 shadow-2xs">
                  Soal Mandiri (Tanpa Bacaan)
                </span>
                <div className="h-px flex-1 bg-border/60" />
              </div>
            )}

            {showTransitionToStimulus && (
              <div className="my-8 flex items-center gap-3">
                <div className="h-px flex-1 bg-border/60" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-primary px-3 py-1 rounded-full bg-primary/10 border border-primary/20 shadow-2xs">
                  Kelompok Soal Berdasarkan Bacaan
                </span>
                <div className="h-px flex-1 bg-border/60" />
              </div>
            )}

            {item.type === 'stimulus_group' ? (
              <StimulusRenderer content={item.content}>
                <div className="space-y-4">
                  {item.questions.map((q) => (
                    <div
                      key={q.id}
                      onClick={() => syncActiveQuestion(q.id)}
                      onFocusCapture={() => syncActiveQuestion(q.id)}
                    >
                      <QuestionRenderer
                        question={q}
                        answer={responses[q.id]}
                        showDiscussion
                        showCorrectAnswer
                        feedbackMode={feedbackMode}
                        disabled
                        textSize={textSize}
                      />
                    </div>
                  ))}
                </div>
              </StimulusRenderer>
            ) : (
              <div
                className="animate-in fade-in duration-200"
                onClick={() => syncActiveQuestion(item.question.id)}
                onFocusCapture={() => syncActiveQuestion(item.question.id)}
              >
                <QuestionRenderer
                  question={item.question}
                  answer={responses[item.question.id]}
                  showDiscussion
                  showCorrectAnswer
                  feedbackMode={feedbackMode}
                  disabled
                  textSize={textSize}
                />
              </div>
            )}
          </div>
        );
      })}

      {totalBatchPages !== undefined && totalBatchPages > 1 && onBatchPrev && onBatchNext && (
        <div className="flex items-center justify-between pt-6 border-t border-border/60">
          <Button
            variant="outline"
            size="sm"
            disabled={currentBatchPage <= 1}
            onClick={onBatchPrev}
            className="rounded-xl border-border/80 hover:bg-muted text-xs font-semibold gap-1.5"
          >
            <ChevronLeft className="w-4 h-4" />
            <span>Hal Sebelumnya</span>
          </Button>
          <span className="text-xs text-muted-foreground font-medium">
            Halaman <span className="font-semibold text-foreground tabular-nums">{currentBatchPage}</span> dari {totalBatchPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={currentBatchPage >= totalBatchPages}
            onClick={onBatchNext}
            className="rounded-xl border-border/80 hover:bg-muted text-xs font-semibold gap-1.5"
          >
            <span>Hal Selanjutnya</span>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

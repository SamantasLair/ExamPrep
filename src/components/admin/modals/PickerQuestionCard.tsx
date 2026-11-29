'use client';

import React, { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { parseQuestionFromRow, getPromptSnippet, getDifficultyColor } from '@/components/admin/bankSoal/bankSoalUtils';
import { InlineMathText } from '@/components/exam/MathRenderer';
import type { QuestionRow } from '@/lib/types';
import { cn } from '@/lib/utils';

interface PickerQuestionCardProps {
  question: QuestionRow;
  isSelected: boolean;
  isExisting: boolean;
  onToggle: (id: string) => void;
}

export function PickerQuestionCard({
  question,
  isSelected,
  isExisting,
  onToggle,
}: PickerQuestionCardProps) {
  const parsedQuestion = useMemo(() => parseQuestionFromRow(question), [question]);
  const snippet = useMemo(() => getPromptSnippet(parsedQuestion.body, 280), [parsedQuestion.body]);
  const difficulty = question.labels?.difficulty?.[0];
  const diffColor = useMemo(() => getDifficultyColor(difficulty), [difficulty]);

  return (
    <div
      onClick={() => onToggle(question.id)}
      className={`group flex gap-3.5 p-3.5 rounded-xl border transition-all cursor-pointer text-left select-none ${
        isSelected
          ? 'bg-[#23533B]/5 border-[#23533B]/60 ring-1 ring-[#23533B]/20 shadow-xs'
          : 'bg-card border-[#E6E4DD] hover:border-[#23533B]/40 hover:bg-[#F8F7F4]/60'
      }`}
    >
      <div className="pt-0.5 shrink-0">
        <input
          type="checkbox"
          checked={isSelected}
          onChange={() => onToggle(question.id)}
          className="w-4 h-4 rounded-md accent-[#23533B] cursor-pointer"
        />
      </div>

      <div className="flex-1 min-w-0 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              <Badge variant="outline" className="rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 bg-background border-[#E6E4DD]">
                {question.type || 'MCQ'}
              </Badge>
              {difficulty && (
                <span className={cn('rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 border', diffColor.bg, diffColor.text, diffColor.border)}>
                  {difficulty}
                </span>
              )}
              {isExisting && (
                <span className="rounded-md text-[10px] font-mono font-semibold uppercase tracking-wider px-1.5 py-0.5 bg-[#E6F2EC] text-[#1F5138] border border-[#23533B]/20">
                  Terpasang
                </span>
              )}
            </div>
            <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
              {new Date(question.created_at).toLocaleDateString('id-ID')}
            </span>
          </div>

          <div className="text-[13.5px] leading-relaxed text-zinc-800 dark:text-zinc-200 font-normal line-clamp-4 mb-2.5 [&_.katex]:text-[0.95em] [&_.katex-display]:my-1.5 [&_.katex-display]:overflow-x-auto">
            <InlineMathText text={snippet || 'Butir pertanyaan tanpa pratinjau teks.'} />
          </div>
        </div>

        <div className="flex flex-wrap gap-1 mt-auto pt-2 border-t border-[#E6E4DD]/60">
          {Object.entries(question.labels || {}).map(([category, values]) => (
            category !== 'difficulty' && Array.isArray(values) && values.map(v => (
              <span key={`${category}-${v}`} className="rounded-md bg-[#F8F7F4] border border-[#E6E4DD] text-zinc-600 text-[11px] font-medium px-2 py-0.5">
                {v}
              </span>
            ))
          ))}
        </div>
      </div>
    </div>
  );
}

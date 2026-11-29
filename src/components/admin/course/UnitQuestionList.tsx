'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { resolveQuestionsFromIds } from '@/lib/questionResolver';
import { getPromptSnippet } from '@/components/admin/bankSoal/bankSoalUtils';
import { InlineMathText } from '@/components/exam/MathRenderer';
import type { Question } from '@/lib/types';
import { ArrowUp, ArrowDown, Trash2, AlertCircle } from 'lucide-react';

interface UnitQuestionListProps {
  questionIds: string[];
  onReorder: (newIds: string[]) => void;
  onRemove: (id: string) => void;
}

export function UnitQuestionList({ questionIds, onReorder, onRemove }: UnitQuestionListProps) {
  const [resolvedQuestions, setResolvedQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!questionIds || questionIds.length === 0) {
      return;
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsLoading(true);
    resolveQuestionsFromIds(questionIds)
      .then(res => {
        if (active) setResolvedQuestions(res);
      })
      .catch(() => {
        if (active) setResolvedQuestions([]);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [questionIds]);

  const qMap = useMemo(() => {
    const list = (!questionIds || questionIds.length === 0) ? [] : resolvedQuestions;
    return new Map(list.map(q => [q.id, q]));
  }, [questionIds, resolvedQuestions]);

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= questionIds.length) return;
    const copy = [...questionIds];
    const temp = copy[index];
    copy[index] = copy[target];
    copy[target] = temp;
    onReorder(copy);
  };

  if (!questionIds || questionIds.length === 0) {
    return (
      <div className="flex items-center gap-2 p-3 text-xs text-amber-700 bg-amber-500/10 rounded-lg border border-amber-500/20">
        <AlertCircle className="size-4 shrink-0" />
        <span>Belum ada butir soal terpilih. Klik tombol di atas untuk memilih dari Bank Soal.</span>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {isLoading && resolvedQuestions.length === 0 && (
        <p className="text-[11px] text-muted-foreground animate-pulse">Memuat data pratinjau butir soal...</p>
      )}
      <div className="flex flex-col gap-2">
        {questionIds.map((qid, idx) => {
          const q = qMap.get(qid);
          const type = q?.type || 'MCQ';
          const snippet = q ? getPromptSnippet(q.body, 160) : `ID: ${qid}`;

          return (
            <div
              key={qid}
              className="flex items-center gap-3 p-2.5 rounded-lg bg-background border border-[#E6E4DD] text-xs hover:border-[#23533B]/30 transition-colors"
            >
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#F1EFEA] text-foreground border border-[#E6E4DD] shrink-0">
                #{idx + 1}
              </span>

              <Badge variant="outline" className="text-[10px] font-mono rounded-md px-1.5 py-0 h-4.5 bg-background border-[#E6E4DD] shrink-0">
                {type}
              </Badge>

              <div className="flex-1 min-w-0 text-xs text-foreground/90 font-medium line-clamp-1 [&_.katex]:text-[0.95em] [&_.katex-display]:inline [&_.katex-display]:my-0">
                <InlineMathText text={snippet} />
              </div>

              <div className="flex items-center gap-1 shrink-0">
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={idx === 0}
                  onClick={() => handleMove(idx, -1)}
                  title="Pindah ke Atas"
                  className="h-6 w-6 p-0 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-20"
                >
                  <ArrowUp className="size-3" />
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  disabled={idx === questionIds.length - 1}
                  onClick={() => handleMove(idx, 1)}
                  title="Pindah ke Bawah"
                  className="h-6 w-6 p-0 rounded-md text-muted-foreground hover:text-foreground disabled:opacity-20"
                >
                  <ArrowDown className="size-3" />
                </Button>
                <Button
                  type="button"
                  size="xs"
                  variant="ghost"
                  onClick={() => onRemove(qid)}
                  title="Hapus dari daftar"
                  className="h-6 w-6 p-0 rounded-md text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="size-3" />
                </Button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

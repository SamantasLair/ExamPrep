'use client';

import React from 'react';
import type { QuestionRow } from '@/lib/types';
import { parseQuestionFromRow } from '../bankSoalUtils';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, CheckCircle2, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface BankSoalPreviewPaneProps {
  activeQuestionRow: QuestionRow;
  onDeleteActive: (id: string) => void;
}

export function BankSoalPreviewPane({
  activeQuestionRow,
  onDeleteActive,
}: BankSoalPreviewPaneProps) {
  const parsed = parseQuestionFromRow(activeQuestionRow);

  return (
    <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {activeQuestionRow.stimulus_id && (
          <div className="p-3 rounded-lg border border-blue-500/30 bg-blue-50/40 dark:bg-blue-950/20 text-xs text-blue-900 dark:text-blue-200 space-y-1">
            <div className="font-semibold flex items-center gap-1.5 text-blue-700 dark:text-blue-300">
              <BookOpen className="w-3.5 h-3.5" />
              <span>Grup Kasus / Stimulus #{activeQuestionRow.stimulus_id}</span>
              {activeQuestionRow.chain_index !== null && (
                <span className="font-mono text-[10px] bg-blue-200/50 dark:bg-blue-900/50 px-1.5 py-0.2 rounded">
                  Urutan #{activeQuestionRow.chain_index}
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Soal ini terikat pada teks stimulus kasus bersama sesuai kaidah Relational Taxonomy.
            </p>
          </div>
        )}

        <div className="text-sm text-foreground leading-relaxed font-normal">
          <ContentBlockList blocks={parsed.body} />
        </div>

        {parsed.options && parsed.options.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-border/40">
            <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
              Daftar Opsi Jawaban ({parsed.options.length} Pilihan)
            </span>
            {parsed.options.map((opt) => {
              const isAnswer = parsed.correctAnswer === opt.key;
              return (
                <div
                  key={opt.key}
                  className={cn(
                    'flex items-start gap-3 p-2.5 rounded-xl border transition-colors',
                    isAnswer
                      ? 'bg-emerald-500/[0.08] border-emerald-500/40 text-emerald-950 dark:text-emerald-100 ring-1 ring-emerald-500/20'
                      : 'bg-muted/10 border-border/60 hover:bg-muted/20'
                  )}
                >
                  <span
                    className={cn(
                      'w-8 h-8 rounded-xl flex items-center justify-center font-mono text-xs font-bold shrink-0 mt-0.5 shadow-xs transition-transform',
                      isAnswer
                        ? 'bg-emerald-600 text-white animate-keycap-pop'
                        : 'bg-background border border-border/80 text-muted-foreground'
                    )}
                  >
                    {opt.key}
                  </span>

                  <div className="flex-1 min-w-0 text-xs text-foreground/90 leading-relaxed pt-1">
                    <ContentBlockList blocks={opt.body} compactLayout />
                  </div>

                  {isAnswer && (
                    <Badge
                      variant="outline"
                      className="bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-[10px] px-2 py-0 h-5 shrink-0 self-center font-semibold"
                    >
                      Kunci Jawaban
                    </Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {parsed.discussion && parsed.discussion.length > 0 && (
          <div className="my-3 rounded-xl border border-primary/20 bg-primary/[0.03] p-3.5 text-xs space-y-2">
            <div className="flex items-center gap-1.5 font-semibold text-primary text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span>Pembahasan Resmi:</span>
            </div>
            <div className="text-muted-foreground leading-relaxed pl-5">
              <ContentBlockList blocks={parsed.discussion} compactLayout />
            </div>
          </div>
        )}

        <div className="pt-2 border-t border-border/40 space-y-2">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Metadata Taksonomi
          </span>
          <div className="flex flex-wrap gap-1.5">
            {activeQuestionRow.labels &&
              Object.entries(activeQuestionRow.labels).map(([cat, vals]) =>
                Array.isArray(vals)
                  ? vals.map((val) => (
                      <Badge
                        key={`${cat}-${val}`}
                        variant="outline"
                        className="text-[11px] px-2 py-0.5 rounded-lg bg-background border-border/60"
                      >
                        <span className="text-muted-foreground mr-1 capitalize">{cat}:</span>
                        <span className="font-semibold text-foreground">{val}</span>
                      </Badge>
                    ))
                  : null
              )}
          </div>
        </div>
      </div>

      <div className="p-3 border-t border-border/60 bg-muted/10 flex items-center justify-between text-xs shrink-0">
        <span className="text-muted-foreground font-mono text-[10px]">
          Dibuat: {new Date(activeQuestionRow.created_at).toLocaleDateString('id-ID')}
        </span>
        <Button
          variant="destructive"
          size="xs"
          onClick={() => {
            if (confirm(`Hapus butir soal #${activeQuestionRow.id}?`)) {
              onDeleteActive(activeQuestionRow.id);
            }
          }}
          className="rounded-lg h-7 gap-1 text-xs"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Hapus Soal</span>
        </Button>
      </div>
    </div>
  );
}

'use client';

import React from 'react';
import type { QuestionRow } from '@/lib/types';
import { getDifficultyColor } from './bankSoalUtils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { X, Copy, Check, Edit3 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BankSoalOverviewPane } from './inspector/BankSoalOverviewPane';
import { BankSoalPreviewPane } from './inspector/BankSoalPreviewPane';

interface BankSoalInspectorProps {
  activeQuestionRow: QuestionRow | null;
  onCloseActive: () => void;
  onDeleteActive: (id: string) => void;
  onEditActive?: (row: QuestionRow) => void;
  totalQuestions: number;
  selectedCount: number;
  filterLabels: Record<string, string[]>;
  onRemoveFilterLabel: (cat: string, val: string) => void;
  onOpenTaxonomyModal: () => void;
  onOpenBulkModal: () => void;
  onBulkDelete: () => void;
}

export function BankSoalInspector({
  activeQuestionRow,
  onCloseActive,
  onDeleteActive,
  onEditActive,
  totalQuestions,
  selectedCount,
  filterLabels,
  onRemoveFilterLabel,
  onOpenTaxonomyModal,
  onOpenBulkModal,
  onBulkDelete,
}: BankSoalInspectorProps) {
  const [copied, setCopied] = React.useState(false);

  if (!activeQuestionRow) {
    return (
      <BankSoalOverviewPane
        totalQuestions={totalQuestions}
        selectedCount={selectedCount}
        filterLabels={filterLabels}
        onRemoveFilterLabel={onRemoveFilterLabel}
        onOpenTaxonomyModal={onOpenTaxonomyModal}
        onOpenBulkModal={onOpenBulkModal}
        onBulkDelete={onBulkDelete}
      />
    );
  }

  const difficulty = activeQuestionRow.labels?.difficulty?.[0] || 'Sedang';
  const diffColor = getDifficultyColor(difficulty);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(activeQuestionRow.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full flex flex-col bg-card border border-border/70 rounded-xl shadow-xs overflow-hidden text-left">
      <div className="flex items-center justify-between px-4 py-3 border-b border-border/60 bg-muted/20 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="font-mono text-xs font-bold text-foreground truncate">
            #{activeQuestionRow.id}
          </span>
          <Badge
            variant="outline"
            className={cn(
              'text-[10px] font-semibold uppercase px-2 py-0 h-5 font-mono',
              activeQuestionRow.type === 'MCQ'
                ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30'
                : 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30'
            )}
          >
            {activeQuestionRow.type === 'MCQ' ? 'Pilihan Ganda' : 'Esai'}
          </Badge>
          <span
            className={cn(
              'text-[10px] font-semibold px-2 py-0.5 rounded-md border',
              diffColor.bg,
              diffColor.text,
              diffColor.border
            )}
          >
            {difficulty}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onEditActive && (
            <Button
              variant="outline"
              size="xs"
              onClick={() => onEditActive(activeQuestionRow)}
              className="h-7 px-2 text-xs rounded-lg gap-1 border-border/70 hover:text-primary"
              title="Edit Butir Soal"
            >
              <Edit3 className="w-3.5 h-3.5 text-primary" />
              <span>Edit Soal</span>
            </Button>
          )}
          <Button
            variant="ghost"
            size="xs"
            onClick={handleCopyMarkdown}
            className="h-7 px-2 text-xs rounded-lg gap-1 text-muted-foreground hover:text-foreground"
            title="Salin Markdown Soal"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Tersalin' : 'Salin'}</span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            onClick={onCloseActive}
            className="h-7 w-7 rounded-lg text-muted-foreground hover:text-foreground"
            title="Tutup Inspektor"
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      </div>

      <BankSoalPreviewPane
        activeQuestionRow={activeQuestionRow}
        onDeleteActive={onDeleteActive}
      />
    </div>
  );
}

import React from 'react';
import type { QuestionRow } from '@/lib/types';
import { parseQuestionFromRow, getPromptSnippet, getDifficultyColor } from './bankSoalUtils';
import { InlineMathText } from '@/components/exam/MathRenderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { BookOpen, Check, Eye, Trash2, Edit3 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankSoalQuestionCardProps {
  questionRow: QuestionRow;
  isSelected: boolean;
  isActive: boolean;
  onToggleSelect: (id: string) => void;
  onSelectActive: (id: string) => void;
  onDelete: (id: string) => void;
  onEdit?: (row: QuestionRow) => void;
}

export function BankSoalQuestionCard({
  questionRow,
  isSelected,
  isActive,
  onToggleSelect,
  onSelectActive,
  onDelete,
  onEdit,
}: BankSoalQuestionCardProps) {
  const parsed = parseQuestionFromRow(questionRow);
  const snippet = getPromptSnippet(parsed.body, 280);

  const difficulty = (questionRow.labels?.difficulty?.[0]) || 'Sedang';
  const diffColor = getDifficultyColor(difficulty);
  const subjects = questionRow.labels?.subject || [];
  const ageRanges = questionRow.labels?.ageRange || [];

  return (
    <div
      onClick={() => onSelectActive(questionRow.id)}
      className={cn(
        'group relative flex gap-3.5 p-3.5 rounded-xl border transition-all duration-200 cursor-pointer text-left select-none',
        isActive
          ? 'bg-primary/[0.04] border-primary shadow-xs ring-1 ring-primary/20'
          : isSelected
          ? 'bg-primary/5 border-primary/40 shadow-xs'
          : 'bg-card border-border/70 hover:border-border hover:bg-accent/30'
      )}
    >
      {/* Checkbox with click propagation guard */}
      <div
        className="pt-0.5 shrink-0"
        onClick={(e) => {
          e.stopPropagation();
          onToggleSelect(questionRow.id);
        }}
      >
        <div
          className={cn(
            'w-4.5 h-4.5 rounded-md border flex items-center justify-center transition-colors',
            isSelected
              ? 'bg-primary border-primary text-primary-foreground'
              : 'border-muted-foreground/40 hover:border-primary bg-background'
          )}
        >
          {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
        </div>
      </div>

      <div className="flex-1 min-w-0 space-y-2">
        {/* Top Badges Header */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <span className="font-mono text-[11px] font-semibold text-muted-foreground tracking-tight">
            #{questionRow.id}
          </span>

          <Badge
            variant="outline"
            className={cn(
              'text-[10px] font-semibold px-2 py-0 h-5 rounded-md uppercase font-mono tracking-wider',
              questionRow.type === 'MCQ'
                ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30'
                : 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/30'
            )}
          >
            {questionRow.type === 'MCQ' ? 'Pilgan' : 'Esai'}
          </Badge>

          <span
            className={cn(
              'text-[10px] font-semibold px-2 py-0.5 rounded-md border inline-flex items-center',
              diffColor.bg,
              diffColor.text,
              diffColor.border
            )}
          >
            {difficulty}
          </span>

          {questionRow.stimulus_id && (
            <Badge
              variant="outline"
              className="text-[10px] px-2 py-0 h-5 rounded-md bg-blue-50/50 dark:bg-blue-950/20 text-blue-700 dark:text-blue-300 border-blue-400/40 inline-flex items-center gap-1"
            >
              <BookOpen className="w-3 h-3" />
              <span>Kasus #{questionRow.stimulus_id}</span>
            </Badge>
          )}

          {subjects.map((sub) => (
            <Badge
              key={sub}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-5 rounded-md text-foreground/80 font-normal bg-muted/60 border border-border/40"
            >
              {sub}
            </Badge>
          ))}
          {ageRanges.map((age) => (
            <Badge
              key={age}
              variant="secondary"
              className="text-[10px] px-1.5 py-0 h-5 rounded-md text-muted-foreground font-normal bg-muted/40 border border-border/30"
            >
              {age}
            </Badge>
          ))}
        </div>

        {/* Clean Rendered Question Stem Snippet */}
        <div className="text-xs text-foreground/90 leading-relaxed font-normal line-clamp-2 pr-1">
          <InlineMathText text={snippet} />
        </div>

        {/* Bottom Metadata & Quick Actions */}
        <div className="flex items-center justify-between pt-1 text-[11px] text-muted-foreground border-t border-border/40">
          <div className="flex items-center gap-2">
            {parsed.options && parsed.options.length > 0 && (
              <span className="font-mono text-[10px] bg-muted/50 px-1.5 py-0.5 rounded border border-border/40">
                {parsed.options.length} Opsi
              </span>
            )}
            {parsed.correctAnswer && (
              <span className="font-mono text-[10px] text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 font-semibold">
                Kunci: [{parsed.correctAnswer}]
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                onSelectActive(questionRow.id);
              }}
              className="h-6 px-2 text-[10px] rounded-md gap-1 text-primary hover:bg-primary/10"
              title="Pratinjau Lengkap"
            >
              <Eye className="w-3 h-3" />
              <span>Inspeksi</span>
            </Button>
            <Button
              variant="ghost"
              size="icon"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(questionRow);
              }}
              className="h-7 w-7 text-muted-foreground hover:text-foreground"
              title="Edit Soal"
            >
              <Edit3 className="w-3.5 h-3.5" />
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={(e) => {
                e.stopPropagation();
                if (confirm(`Hapus soal #${questionRow.id}?`)) {
                  onDelete(questionRow.id);
                }
              }}
              className="h-6 w-6 p-0 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10"
              title="Hapus Soal"
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

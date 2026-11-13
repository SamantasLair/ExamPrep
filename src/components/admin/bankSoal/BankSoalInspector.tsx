import React from 'react';
import type { QuestionRow } from '@/lib/types';
import { parseQuestionFromRow, getDifficultyColor } from './bankSoalUtils';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  X,
  CheckCircle2,
  Copy,
  BookOpen,
  Tag,
  Trash2,
  BarChart,
  Filter,
  Check,
  Edit3,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankSoalInspectorProps {
  activeQuestionRow: QuestionRow | null;
  onCloseActive: () => void;
  onDeleteActive: (id: string) => void;
  onEditActive?: (row: QuestionRow) => void;
  // Fallback / Overview props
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
    const hasActiveFilters = Object.values(filterLabels).some((arr) => arr.length > 0);

    return (
      <div className="h-full flex flex-col gap-4 overflow-y-auto custom-scrollbar p-1">
        {/* Cockpit Summary */}
        <div className="bg-card border border-border/70 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <BarChart className="w-4 h-4 text-primary" /> Statistik Bank Soal
            </h3>
            <span className="text-[11px] text-muted-foreground font-mono">Live Sync</span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-muted/30 p-3.5 rounded-xl border border-border/50 text-center">
              <span className="block text-2xl font-bold tracking-tight text-foreground font-mono">
                {totalQuestions}
              </span>
              <span className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium mt-0.5 block">
                Total Terfilter
              </span>
            </div>
            <div className="bg-primary/5 border-primary/20 p-3.5 rounded-xl border text-center">
              <span className="block text-2xl font-bold tracking-tight text-primary font-mono">
                {selectedCount}
              </span>
              <span className="text-[10px] text-primary/80 uppercase tracking-wider font-semibold mt-0.5 block">
                Centang Terpilih
              </span>
            </div>
          </div>
        </div>

        {/* Taxonomy Filters Quick Hub */}
        <div className="bg-card border border-border/70 rounded-xl p-5 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
              <Filter className="w-4 h-4 text-primary" /> Filter Taksonomi
            </h3>
            <Button
              variant="outline"
              size="xs"
              onClick={onOpenTaxonomyModal}
              className="text-xs h-7 rounded-lg font-medium"
            >
              Atur Filter
            </Button>
          </div>

          <div className="flex flex-wrap gap-1.5 min-h-[36px]">
            {Object.entries(filterLabels).flatMap(([cat, vals]) =>
              vals.map((val) => (
                <Badge
                  key={`${cat}-${val}`}
                  variant="secondary"
                  className="flex items-center gap-1 text-[11px] pr-1 border-primary/20 bg-primary/5 text-primary rounded-lg font-medium"
                >
                  <span className="capitalize">{val}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveFilterLabel(cat, val)}
                    className="hover:bg-primary/20 rounded p-0.5"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </Badge>
              ))
            )}
            {!hasActiveFilters && (
              <span className="text-xs text-muted-foreground italic py-1">
                Semua filter aktif (menampilkan seluruh butir soal).
              </span>
            )}
          </div>
        </div>

        {/* Bulk Actions Panel */}
        <div className="bg-card border border-border/70 rounded-xl p-5 shadow-xs space-y-3">
          <h3 className="font-semibold text-sm text-foreground flex items-center gap-2">
            <Tag className="w-4 h-4 text-primary" /> Aksi Massal
          </h3>
          <div className="space-y-2">
            <Button
              className="w-full font-semibold shadow-xs flex items-center justify-between rounded-xl h-9"
              disabled={selectedCount === 0}
              onClick={onOpenBulkModal}
            >
              <span className="flex items-center gap-2 text-xs">
                <Tag className="w-3.5 h-3.5" /> Injeksi Label Massal
              </span>
              <Badge variant="secondary" className="bg-white/20 text-white rounded-md text-[10px]">
                {selectedCount} soal
              </Badge>
            </Button>

            {selectedCount > 0 && (
              <Button
                variant="destructive"
                size="sm"
                className="w-full text-xs font-semibold rounded-xl h-8 gap-1.5"
                onClick={() => {
                  if (confirm(`Hapus permanen ${selectedCount} butir soal yang dicentang?`)) {
                    onBulkDelete();
                  }
                }}
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Hapus {selectedCount} Soal Terpilih</span>
              </Button>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground text-center leading-relaxed">
            Klik butir soal di sisi kiri untuk membuka live preview & inspeksi detail.
          </p>
        </div>
      </div>
    );
  }

  // Active Question Inspector View
  const parsed = parseQuestionFromRow(activeQuestionRow);
  const difficulty = activeQuestionRow.labels?.difficulty?.[0] || 'Sedang';
  const diffColor = getDifficultyColor(difficulty);

  const handleCopyMarkdown = () => {
    navigator.clipboard.writeText(activeQuestionRow.body);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="h-full flex flex-col bg-card border border-border/70 rounded-xl shadow-xs overflow-hidden text-left">
      {/* Inspector Top Command Bar */}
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

      {/* Scrollable Live Authentic Question Preview */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
        {/* Stimulus Context if Present */}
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

        {/* Question Prompt Stem (Full Rich Typography & KaTeX) */}
        <div className="text-sm text-foreground leading-relaxed font-normal">
          <ContentBlockList blocks={parsed.body} />
        </div>

        {/* Tactile Keycap Options List (Playful Clean UI Section 5) */}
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
                  {/* Tactile Keycap Badge */}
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

        {/* Discussion / Pembahasan Callout */}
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

        {/* Labels / Taxonomy Metadata Summary */}
        <div className="pt-2 border-t border-border/40 space-y-2">
          <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
            Metadata Taksonomi
          </span>
          <div className="flex flex-wrap gap-1.5">
            {activeQuestionRow.labels &&
              Object.entries(activeQuestionRow.labels).map(([cat, vals]) =>
                vals.map((val) => (
                  <Badge
                    key={`${cat}-${val}`}
                    variant="outline"
                    className="text-[11px] px-2 py-0.5 rounded-lg bg-background border-border/60"
                  >
                    <span className="text-muted-foreground mr-1 capitalize">{cat}:</span>
                    <span className="font-semibold text-foreground">{val}</span>
                  </Badge>
                ))
              )}
          </div>
        </div>
      </div>

      {/* Bottom Footer Actions */}
      <div className="p-3 border-t border-border/60 bg-muted/10 flex items-center justify-between text-xs">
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

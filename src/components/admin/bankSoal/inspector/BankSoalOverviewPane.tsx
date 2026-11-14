'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BarChart, Filter, Tag, Trash2, X } from 'lucide-react';

export interface BankSoalOverviewPaneProps {
  totalQuestions: number;
  selectedCount: number;
  filterLabels: Record<string, string[]>;
  onRemoveFilterLabel: (cat: string, val: string) => void;
  onOpenTaxonomyModal: () => void;
  onOpenBulkModal: () => void;
  onBulkDelete: () => void;
}

export function BankSoalOverviewPane({
  totalQuestions,
  selectedCount,
  filterLabels,
  onRemoveFilterLabel,
  onOpenTaxonomyModal,
  onOpenBulkModal,
  onBulkDelete,
}: BankSoalOverviewPaneProps) {
  const hasActiveFilters = Object.values(filterLabels).some((arr) => arr.length > 0);

  return (
    <div className="h-full flex flex-col gap-4 overflow-y-auto custom-scrollbar p-1">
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

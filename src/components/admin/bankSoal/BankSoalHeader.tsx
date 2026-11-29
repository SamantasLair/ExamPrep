import React from 'react';
import { Button } from '@/components/ui/button';
import { Plus, Upload, Filter, Layers, Trash2 } from 'lucide-react';

interface BankSoalHeaderProps {
  totalQuestions: number;
  selectedCount: number;
  onOpenCreateModal: () => void;
  onOpenImportModal: () => void;
  onOpenTaxonomyModal: () => void;
  onOpenBulkModal: () => void;
  onBulkDelete: () => void;
}

export function BankSoalHeader({
  totalQuestions,
  selectedCount,
  onOpenCreateModal,
  onOpenImportModal,
  onOpenTaxonomyModal,
  onOpenBulkModal,
  onBulkDelete,
}: BankSoalHeaderProps) {
  return (
    <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
      <div className="flex items-center">
        <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
          Pustaka Bank Soal Terpusat
        </h1>
        <span className="font-mono text-xs text-muted-foreground ml-2">
          ({totalQuestions} Butir Soal)
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {selectedCount > 0 && (
          <div className="flex items-center gap-1.5 mr-1">
            <Button
              size="sm"
              variant="outline"
              onClick={onOpenBulkModal}
              className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-[#1F5138]"
            >
              <Layers className="w-3.5 h-3.5" /> Label ({selectedCount})
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={onBulkDelete}
              title="Hapus Soal Terpilih"
              className="h-8 px-2 text-rose-600 hover:text-rose-700 hover:bg-rose-50 rounded-lg text-xs"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        )}

        <Button
          size="sm"
          variant="outline"
          onClick={onOpenTaxonomyModal}
          className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-foreground"
        >
          <Filter className="w-3.5 h-3.5" /> Filter Taksonomi
        </Button>

        <Button
          size="sm"
          variant="outline"
          onClick={onOpenImportModal}
          className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-[#1F5138]"
        >
          <Upload className="w-3.5 h-3.5" /> Impor Batch AI
        </Button>

        <Button
          size="sm"
          onClick={onOpenCreateModal}
          className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Buat Soal
        </Button>
      </div>
    </div>
  );
}

import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, Tag, Trash2, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankSoalToolbarProps {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  filterType: 'ALL' | 'MCQ' | 'ESSAY';
  onFilterTypeChange: (val: 'ALL' | 'MCQ' | 'ESSAY') => void;
  selectedCount: number;
  totalVisible?: number;
  isAllVisibleSelected: boolean;
  onSelectAllVisible: () => void;
  onOpenCreateModal?: () => void;
  onOpenImportModal?: () => void;
  onOpenTaxonomyModal?: () => void;
  onOpenBulkModal?: () => void;
  onBulkDelete?: () => void;
}

export function BankSoalToolbar({
  searchTerm,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  selectedCount,
  isAllVisibleSelected,
  onSelectAllVisible,
  onOpenBulkModal,
  onBulkDelete,
}: BankSoalToolbarProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-card p-2.5 rounded-xl border border-[#E6E4DD]">
      <div className="flex items-center gap-2.5 flex-1 min-w-[260px]">
        <div
          onClick={onSelectAllVisible}
          className="flex items-center gap-2 cursor-pointer px-2 py-1 rounded-lg hover:bg-muted/50 select-none text-xs text-muted-foreground"
          title="Pilih seluruh butir soal di halaman ini"
        >
          <div
            className={cn(
              'w-4 h-4 rounded border flex items-center justify-center transition-colors',
              isAllVisibleSelected
                ? 'bg-[#23533B] border-[#23533B] text-white'
                : 'border-muted-foreground/40 bg-background'
            )}
          >
            {isAllVisibleSelected && <Check className="w-3 h-3 stroke-[3]" />}
          </div>
          <span className="font-medium hidden sm:inline">Pilih Semua</span>
        </div>

        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari teks soal, rumus, atau kata kunci..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-8 pr-7 h-8 text-xs rounded-lg border-[#E6E4DD] bg-background"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1 bg-[#F8F7F4] p-0.5 rounded-lg border border-[#E6E4DD] text-xs shrink-0">
        {(['ALL', 'MCQ', 'ESSAY'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onFilterTypeChange(t)}
            className={cn(
              'px-2.5 py-1 rounded-md text-xs font-semibold transition-all',
              filterType === t
                ? 'bg-[#23533B] text-white shadow-2xs'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t === 'ALL' ? 'Semua Tipe' : t === 'MCQ' ? 'Pilgan' : 'Esai'}
          </button>
        ))}
      </div>

      {selectedCount > 0 && onOpenBulkModal && onBulkDelete && (
        <div className="flex items-center gap-1.5 shrink-0 animate-in fade-in duration-200">
          <Badge variant="secondary" className="text-xs px-2 py-0.5 font-mono rounded-md">
            {selectedCount} Terpilih
          </Badge>
          <Button
            size="xs"
            onClick={onOpenBulkModal}
            className="text-xs font-semibold rounded-lg h-7 gap-1 bg-[#23533B] hover:bg-[#1A3E2C] text-white"
          >
            <Tag className="w-3 h-3" />
            <span>Label Massal</span>
          </Button>
          <Button
            variant="destructive"
            size="xs"
            onClick={onBulkDelete}
            className="text-xs font-semibold rounded-lg h-7 gap-1"
          >
            <Trash2 className="w-3 h-3" />
            <span>Hapus</span>
          </Button>
        </div>
      )}
    </div>
  );
}

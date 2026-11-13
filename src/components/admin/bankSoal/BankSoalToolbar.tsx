import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Database,
  Search,
  Plus,
  PlusCircle,
  Filter,
  Tag,
  Trash2,
  X,
  Check,
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface BankSoalToolbarProps {
  searchTerm: string;
  onSearchChange: (val: string) => void;
  filterType: 'ALL' | 'MCQ' | 'ESSAY';
  onFilterTypeChange: (val: 'ALL' | 'MCQ' | 'ESSAY') => void;
  selectedCount: number;
  totalVisible: number;
  isAllVisibleSelected: boolean;
  onSelectAllVisible: () => void;
  onOpenCreateModal?: () => void;
  onOpenImportModal: () => void;
  onOpenTaxonomyModal: () => void;
  onOpenBulkModal: () => void;
  onBulkDelete: () => void;
}

export function BankSoalToolbar({
  searchTerm,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  selectedCount,
  totalVisible,
  isAllVisibleSelected,
  onSelectAllVisible,
  onOpenCreateModal,
  onOpenImportModal,
  onOpenTaxonomyModal,
  onOpenBulkModal,
  onBulkDelete,
}: BankSoalToolbarProps) {
  return (
    <div className="space-y-3">
      {/* Upper Main Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-xl border border-border/70 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold tracking-tight text-foreground flex items-center gap-2">
              Bank Soal Terpusat
              <Badge variant="secondary" className="text-xs px-2 py-0 h-5 font-mono">
                {totalVisible} Soal
              </Badge>
            </h2>
            <p className="text-xs text-muted-foreground">
              Manajemen butir soal terstruktur, inspeksi formula KaTeX, dan taksonomi relasional M2M.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Button
            size="sm"
            onClick={onOpenCreateModal}
            className="text-xs font-semibold rounded-xl gap-1.5 h-8"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tambah Soal</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={onOpenTaxonomyModal}
            className="text-xs font-semibold rounded-xl border-border/70 gap-1.5 h-8"
          >
            <Filter className="w-3.5 h-3.5 text-primary" />
            <span>Filter Taksonomi</span>
          </Button>

          <Button
            size="sm"
            onClick={onOpenImportModal}
            className="text-xs font-semibold rounded-xl shadow-xs gap-1.5 h-8"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Import Markdown (M2M)</span>
          </Button>
        </div>
      </div>

      {/* Lower Filter & Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-card/60 p-2.5 rounded-xl border border-border/60">
        {/* Left: Select All & Search */}
        <div className="flex items-center gap-2.5 flex-1 min-w-[280px]">
          <div
            onClick={onSelectAllVisible}
            className="flex items-center gap-2 cursor-pointer px-2 py-1 rounded-lg hover:bg-muted/50 select-none text-xs text-muted-foreground"
            title="Pilih seluruh butir soal di halaman ini"
          >
            <div
              className={cn(
                'w-4 h-4 rounded border flex items-center justify-center transition-colors',
                isAllVisibleSelected
                  ? 'bg-primary border-primary text-primary-foreground'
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
              placeholder="Cari teks soal atau kata kunci..."
              value={searchTerm}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-8 pr-7 h-8 text-xs rounded-lg border-border/60 bg-background"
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

        {/* Center: Segmented Type Filter Chips */}
        <div className="flex items-center gap-1 bg-muted/40 p-0.5 rounded-lg border border-border/50 text-xs shrink-0">
          {(['ALL', 'MCQ', 'ESSAY'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => onFilterTypeChange(t)}
              className={cn(
                'px-2.5 py-1 rounded-md text-xs font-semibold transition-all',
                filterType === t
                  ? 'bg-background text-foreground shadow-xs'
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              {t === 'ALL' ? 'Semua Tipe' : t === 'MCQ' ? 'Pilgan' : 'Esai'}
            </button>
          ))}
        </div>

        {/* Right: Cart Actions */}
        {selectedCount > 0 && (
          <div className="flex items-center gap-1.5 shrink-0 animate-in fade-in duration-200">
            <Badge variant="secondary" className="text-xs px-2 py-0.5 font-mono rounded-md">
              {selectedCount} Terpilih
            </Badge>

            <Button
              size="xs"
              onClick={onOpenBulkModal}
              className="text-xs font-semibold rounded-lg h-7 gap-1"
            >
              <Tag className="w-3 h-3" />
              <span>Injeksi Label</span>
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
    </div>
  );
}

'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, CheckCircle2, Filter, Shuffle } from 'lucide-react';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';

interface PickerBrowseToolbarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  isAllSelected: boolean;
  onSelectAllVisible: () => void;
  onOpenFilter: () => void;
  filterLabels: LabelTaxonomy;
  filterDate: string;
  randomCount: string;
  setRandomCount: (count: string) => void;
  isRandomizing: boolean;
  totalQuestions: number;
  onRandomInject: () => void;
  selectedCount: number;
  onAddSelected: () => void;
}

export function PickerBrowseToolbar({
  searchTerm,
  setSearchTerm,
  isAllSelected,
  onSelectAllVisible,
  onOpenFilter,
  filterLabels,
  filterDate,
  randomCount,
  setRandomCount,
  isRandomizing,
  totalQuestions,
  onRandomInject,
  selectedCount,
  onAddSelected,
}: PickerBrowseToolbarProps) {
  const hasActiveFilter = Boolean(
    filterLabels.difficulty.length > 0 ||
    filterLabels.ageRange.length > 0 ||
    filterLabels.subject.length > 0 ||
    filterDate
  );

  return (
    <div className="p-3.5 border-b border-[#E6E4DD] bg-background flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0">
      <div className="flex items-center gap-2.5 flex-1 w-full">
        <input
          type="checkbox"
          onChange={onSelectAllVisible}
          checked={isAllSelected}
          className="w-4 h-4 rounded-md accent-[#23533B] cursor-pointer shrink-0"
          title="Pilih Semua di Halaman Ini"
        />
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari kata kunci, rumus, atau topik soal..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-8.5 h-8.5 w-full bg-[#F8F7F4] border-[#E6E4DD] text-xs rounded-lg focus-visible:ring-[#23533B]/40"
          />
        </div>
        <Button variant="outline" size="sm" onClick={onOpenFilter} className="h-8.5 rounded-lg border-[#E6E4DD] gap-1.5 text-xs font-medium">
          <Filter className="w-3.5 h-3.5" /> Filter
          {hasActiveFilter && (
            <span className="ml-0.5 px-1.5 py-0 h-4 rounded-md bg-[#23533B] text-white text-[10px] font-semibold flex items-center justify-center">
              Aktif
            </span>
          )}
        </Button>
      </div>

      <div className="flex gap-2 w-full sm:w-auto items-center sm:border-l sm:pl-3 border-[#E6E4DD]">
        <div className="flex items-center gap-1.5 bg-[#F8F7F4] p-1 rounded-lg border border-[#E6E4DD]">
          <Input
            type="number"
            value={randomCount}
            onChange={(e) => setRandomCount(e.target.value)}
            className="w-16 h-7 px-2 text-center font-mono text-xs font-semibold tabular-nums bg-background rounded-md border-[#E6E4DD] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
            title="Jumlah butir soal yang ingin diacak"
          />
          <Button
            onClick={onRandomInject}
            disabled={isRandomizing || totalQuestions === 0}
            variant="ghost"
            title={hasActiveFilter ? "Acak butir soal sesuai filter & kata kunci yang aktif" : "Acak butir soal dari seluruh pustaka bank soal"}
            className="h-7 px-2.5 font-medium text-xs gap-1 text-[#1F5138] hover:bg-background rounded-md"
          >
            <Shuffle className={`w-3.5 h-3.5 ${isRandomizing ? 'animate-spin' : ''}`} />
            {isRandomizing ? 'Mengacak...' : 'Auto-Acak'}
          </Button>
        </div>
        <Button
          onClick={onAddSelected}
          disabled={selectedCount === 0}
          className="h-8.5 px-4 font-semibold text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs gap-1.5"
        >
          <CheckCircle2 className="w-3.5 h-3.5" /> Masukkan ({selectedCount})
        </Button>
      </div>
    </div>
  );
}

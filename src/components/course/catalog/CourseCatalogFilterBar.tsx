'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Search, Layers, GraduationCap, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';

export type AssignmentFilter = 'ALL' | 'ASSIGNED' | 'ELECTIVE';

export const SCIENTIFIC_CATEGORIES = [
  'Semua Kategori',
  'Geometri',
  'Aljabar',
  'Kalkulus',
  'Fisika',
  'Logika',
  'Statistika',
  'Teori Bilangan',
  'Bahasa Inggris'
] as const;

export interface CourseCatalogFilterBarProps {
  assignmentFilter: AssignmentFilter;
  setAssignmentFilter: (filter: AssignmentFilter) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  selectedLevel: string;
  setSelectedLevel: (level: string) => void;
  selectedCategory: string;
  setSelectedCategory: (cat: string) => void;
}

export function CourseCatalogFilterBar({
  assignmentFilter,
  setAssignmentFilter,
  searchQuery,
  setSearchQuery,
  selectedLevel,
  setSelectedLevel,
  selectedCategory,
  setSelectedCategory,
}: CourseCatalogFilterBarProps) {
  return (
    <div className="p-4 rounded-xl border border-[#E6E4DD] bg-white space-y-3.5 shadow-2xs">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-[#E6E4DD] scrollbar-none">
        <span className="text-[11px] font-sans font-medium text-zinc-500 px-2 flex items-center gap-1 shrink-0">
          <Layers className="w-3.5 h-3.5 text-[#23533B]" />
          Tampilan:
        </span>
        {[
          { key: 'ALL', label: 'Semua Kursus' },
          { key: 'ASSIGNED', label: 'Ditugaskan ke Saya' },
          { key: 'ELECTIVE', label: 'Kursus Pilihan' }
        ].map((tab) => {
          const isActive = assignmentFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setAssignmentFilter(tab.key as AssignmentFilter)}
              className={cn(
                'px-3 py-1 text-xs rounded-lg transition-all shrink-0 cursor-pointer border font-sans',
                isActive
                  ? 'bg-[#23533B] text-white font-semibold border-[#23533B] shadow-2xs'
                  : 'bg-[#F1EFEA] text-zinc-600 border-transparent hover:bg-[#E6E4DD] hover:text-zinc-900 font-medium'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kursus berdasarkan topik, konsep, atau kata kunci..."
            className="h-9 pl-9 text-xs rounded-lg border-[#E6E4DD] bg-[#F8F7F4] text-zinc-900 placeholder:text-zinc-400 focus:border-[#23533B] focus:bg-white shadow-2xs font-sans"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-[11px] font-sans font-medium text-zinc-500 px-2 flex items-center gap-1 shrink-0">
            <GraduationCap className="w-3.5 h-3.5 text-[#23533B]" />
            Tingkat:
          </span>
          {(['ALL', 'SMA', 'UTBK', 'OLIMPIADE'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setSelectedLevel(lvl)}
              className={cn(
                'px-2.5 py-1 text-[11px] rounded-md transition-all shrink-0 cursor-pointer font-mono font-medium',
                selectedLevel === lvl
                  ? 'bg-[#23533B] text-white font-semibold shadow-2xs'
                  : 'bg-[#F1EFEA] text-zinc-600 hover:bg-[#E6E4DD] hover:text-zinc-900'
              )}
            >
              {lvl === 'ALL' ? 'Semua Tingkat' : lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-[#E6E4DD] scrollbar-none">
        <div className="flex items-center gap-1 text-[11px] font-sans font-medium text-zinc-500 pr-2 shrink-0">
          <Filter className="w-3 h-3 text-[#23533B]" />
          <span>Kategori:</span>
        </div>
        {SCIENTIFIC_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-2.5 py-1 text-[11px] rounded-md transition-all shrink-0 cursor-pointer font-sans',
                isActive
                  ? 'bg-[#E6F2EC] text-[#1F5138] font-semibold border border-[#23533B]/20'
                  : 'text-zinc-600 hover:bg-[#F1EFEA] hover:text-zinc-900 font-medium'
              )}
            >
              {cat}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
    <div className="p-4 rounded-xl border border-border/70 bg-card/60 backdrop-blur-sm space-y-4">
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 border-b border-border/40 scrollbar-none">
        <span className="text-[11px] font-medium text-muted-foreground px-2 flex items-center gap-1 shrink-0">
          <Layers className="w-3.5 h-3.5" />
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
              onClick={() => setAssignmentFilter(tab.key as AssignmentFilter)}
              className={cn(
                'px-3 py-1 text-xs font-medium rounded-lg transition-all shrink-0 cursor-pointer border',
                isActive
                  ? 'bg-primary text-primary-foreground font-semibold border-primary shadow-2xs'
                  : 'bg-muted/40 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari kursus berdasarkan topik, konsep, atau kata kunci..."
            className="h-9 pl-9 text-xs rounded-lg border-border/70 bg-background focus:border-primary shadow-2xs"
          />
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <span className="text-[11px] font-medium text-muted-foreground px-2 flex items-center gap-1 shrink-0">
            <GraduationCap className="w-3.5 h-3.5" />
            Tingkat:
          </span>
          {(['ALL', 'SMA', 'UTBK', 'OLIMPIADE'] as const).map((lvl) => (
            <button
              key={lvl}
              onClick={() => setSelectedLevel(lvl)}
              className={cn(
                'px-2.5 py-1 text-[11px] font-medium rounded-md transition-all shrink-0 cursor-pointer',
                selectedLevel === lvl
                  ? 'bg-primary text-primary-foreground font-semibold shadow-2xs'
                  : 'bg-muted/50 text-muted-foreground hover:bg-muted hover:text-foreground'
              )}
            >
              {lvl === 'ALL' ? 'Semua Tingkat' : lvl}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pt-2 border-t border-border/40 scrollbar-none">
        <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground pr-2 shrink-0">
          <Filter className="w-3 h-3" />
          <span>Kategori:</span>
        </div>
        {SCIENTIFIC_CATEGORIES.map((cat) => {
          const isActive = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                'px-2.5 py-1 text-[11px] rounded-md transition-all shrink-0 cursor-pointer',
                isActive
                  ? 'bg-secondary text-secondary-foreground font-medium border border-border/80'
                  : 'text-muted-foreground hover:bg-muted/40 hover:text-foreground'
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

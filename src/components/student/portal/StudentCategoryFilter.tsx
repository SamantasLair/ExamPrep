'use client';

import React from 'react';
import { Search, Filter } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { StudentPortalTab } from './types';

interface StudentCategoryFilterProps {
  activeTab: StudentPortalTab;
  onTabChange: (tab: StudentPortalTab) => void;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  counts: Record<StudentPortalTab, number>;
}

const TABS: { id: StudentPortalTab; label: string }[] = [
  { id: 'all', label: 'Semua Paket' },
  { id: 'daily', label: 'Hari Ini' },
  { id: 'practice', label: 'Latihan Mandiri' },
  { id: 'upcoming', label: 'Mendatang' },
  { id: 'completed', label: 'Arsip / Selesai' },
];

export function StudentCategoryFilter({
  activeTab,
  onTabChange,
  searchQuery,
  onSearchChange,
  counts,
}: StudentCategoryFilterProps) {
  return (
    <div className="space-y-4 pt-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl font-bold tracking-tight text-zinc-900">
            Semua Paket Ujian
          </h1>
          <p className="text-xs text-zinc-600 mt-1">
            Daftar simulasi dan latihan terdaftar untuk persiapan studi akademik Anda
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Cari paket ujian..."
              className="w-48 sm:w-56 pl-8 pr-3 py-1.5 text-xs bg-white border border-[#E6E4DD] rounded-lg text-zinc-800 placeholder:text-zinc-400 focus:outline-hidden focus:border-[#23533B] transition-colors"
            />
          </div>
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-700 bg-white border border-[#E6E4DD] rounded-lg hover:bg-[#F1EFEA] transition-colors cursor-pointer"
          >
            <Filter className="w-3.5 h-3.5 text-zinc-500" />
            <span>Filter</span>
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto pb-1 custom-scrollbar">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const count = counts[tab.id] ?? 0;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={cn(
                "flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 cursor-pointer",
                isActive
                  ? "bg-[#E6F2EC] text-[#1F5138] border border-[#23533B]/20 font-bold shadow-2xs"
                  : "bg-white text-zinc-600 border border-[#E6E4DD] hover:bg-[#F1EFEA]"
              )}
            >
              <span>{tab.label}</span>
              <span className={cn("px-1.5 py-0.2 rounded-md font-mono text-[10px] tabular-nums", isActive ? "bg-[#23533B] text-white" : "bg-[#F1EFEA] text-zinc-500")}>
                {count}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

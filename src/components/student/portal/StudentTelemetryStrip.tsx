'use client';

import React from 'react';
import { TrendingUp } from 'lucide-react';

interface StudentTelemetryStripProps {
  activeCount?: number;
  practiceCount?: number;
  completedCount?: number;
  progressPercent?: number;
  completedPackagesText?: string;
  averageScore?: number;
  scoreTrendText?: string;
}

export function StudentTelemetryStrip({
  activeCount = 0,
  practiceCount = 2,
  completedCount = 1,
  progressPercent = 45,
  completedPackagesText = '1 dari 2 paket latihan telah diselesaikan',
  averageScore = 74.5,
  scoreTrendText = '+3.2 pt tren positif dari pekan lalu',
}: StudentTelemetryStripProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      <div className="bg-white border border-[#E6E4DD] rounded-xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between">
        <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">
          Status Paket
        </span>
        <div className="grid grid-cols-3 gap-2 mt-3 pt-2 border-t border-[#F1EFEA] text-center">
          <div className="p-2 rounded-md bg-[#F8F7F4]">
            <p className="text-[10px] text-zinc-500 font-medium">Aktif</p>
            <p className="text-base font-mono font-bold text-zinc-900 tabular-nums">{activeCount}</p>
          </div>
          <div className="p-2 rounded-md bg-[#F8F7F4]">
            <p className="text-[10px] text-zinc-500 font-medium">Latihan</p>
            <p className="text-base font-mono font-bold text-[#23533B] tabular-nums">{practiceCount}</p>
          </div>
          <div className="p-2 rounded-md bg-[#F8F7F4]">
            <p className="text-[10px] text-zinc-500 font-medium">Selesai</p>
            <p className="text-base font-mono font-bold text-zinc-900 tabular-nums">{completedCount}</p>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DD] rounded-xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Progres Persiapan</span>
          <span className="font-mono text-base font-bold text-zinc-900 tabular-nums">{progressPercent}%</span>
        </div>
        <div className="space-y-2 mt-3">
          <div className="w-full bg-[#E6E4DD] h-1.5 rounded-full overflow-hidden">
            <div className="h-full bg-[#23533B] rounded-full transition-all duration-300" style={{ width: `${progressPercent}%` }} />
          </div>
          <p className="text-xs text-zinc-500">{completedPackagesText}</p>
        </div>
      </div>

      <div className="bg-white border border-[#E6E4DD] rounded-xl p-4 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="text-[10px] uppercase font-bold tracking-wider text-zinc-400">Capaian & Grafik IRT</span>
          <span className="bg-[#E6F2EC] text-[#1F5138] text-[11px] font-semibold px-2 py-0.5 rounded-md">(Di atas KKM)</span>
        </div>
        <div className="space-y-1.5 mt-2">
          <div className="flex items-baseline gap-2">
            <span className="text-xs text-zinc-500">Rata-rata Skor:</span>
            <span className="font-mono text-xl font-bold text-zinc-900 tabular-nums">{averageScore.toFixed(1)}</span>
          </div>
          <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-medium">
            <TrendingUp className="w-3.5 h-3.5" />
            <span>{scoreTrendText}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

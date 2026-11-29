'use client';

import React from 'react';
import { Compass } from 'lucide-react';

// NOTE: Study Compass is currently in development; remove this placeholder
// and wire real student goal/progress data from Supabase when ready.
export function StudentStudyCompass() {
  return (
    <div className="p-3.5 rounded-xl bg-[#F1EFEA] border border-[#E6E4DD] font-sans">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider font-semibold text-zinc-600">
        <span className="flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-[#23533B]" />
          KOMPAS STUDI
        </span>
        <span className="font-mono text-[10px] text-zinc-500">In Development</span>
      </div>
      <p className="mt-2 text-xs text-zinc-500 leading-relaxed">
        Fitur rekomendasi belajar sedang dalam tahap pengembangan.
      </p>
    </div>
  );
}
'use client';

import React from 'react';
import Link from 'next/link';
import { Zap } from 'lucide-react';

interface StudentAdaptiveBannerProps {
  studentId?: string;
  recommendationTopic?: string;
}

export function StudentAdaptiveBanner({
  studentId = 'SEM',
  recommendationTopic = 'Penalaran Matematika sub-bab Aljabar Linier',
}: StudentAdaptiveBannerProps) {
  return (
    <div className="bg-white border border-[#E6E4DD] rounded-xl p-4 sm:p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <div className="w-10 h-10 rounded-lg bg-[#FFF3E6] text-[#B45309] flex items-center justify-center shrink-0 border border-[#B45309]/15">
          <Zap className="w-5 h-5 fill-current" />
        </div>
        <div>
          <h2 className="font-serif font-bold text-sm text-zinc-900 leading-snug">
            Rekomendasi Latihan Adaptif IRT
          </h2>
          <p className="text-xs text-zinc-600 mt-0.5 leading-relaxed">
            Berdasarkan hasil kuis sebelumnya, tingkatkan penguasaan materi pada{' '}
            <span className="text-zinc-800">{recommendationTopic}</span>.
          </p>
        </div>
      </div>

      <Link href={`/student/${studentId}`} className="shrink-0">
        <button
          type="button"
          className="w-full sm:w-auto px-4 py-2 rounded-lg bg-[#F1EFEA] hover:bg-[#E6E4DD] text-zinc-800 text-xs font-semibold transition-colors cursor-pointer"
        >
          <span>Lihat Analisis Rapor</span>
        </button>
      </Link>
    </div>
  );
}

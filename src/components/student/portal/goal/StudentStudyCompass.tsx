'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Compass, SlidersHorizontal, RefreshCw, ArrowRight } from 'lucide-react';
import {
  useStudyCompassStore,
  updateStudyCompass,
  GOAL_PRESETS,
  PACE_LABELS,
  STEPPING_STONES,
  PaceMode,
} from './studyCompassConfig';

export function StudentStudyCompass() {
  const compass = useStudyCompassStore();
  const [isEditing, setIsEditing] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) setIsEditing(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsEditing(false);
    };
    if (isEditing) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isEditing]);

  const handleCycleStep = (e: React.MouseEvent) => {
    e.stopPropagation();
    updateStudyCompass({ stepIndex: (compass.stepIndex + 1) % STEPPING_STONES.length });
  };

  const currentStep = STEPPING_STONES[compass.stepIndex % STEPPING_STONES.length] || STEPPING_STONES[0];
  const paceLabel = PACE_LABELS[compass.pace] || 'Fokus • 25m';

  return (
    <div className="p-3.5 rounded-xl bg-[#F1EFEA] border border-[#E6E4DD] relative font-sans">
      <div className="space-y-2">
        <div className="flex items-center justify-between text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5 uppercase tracking-wider font-semibold text-[10px] text-zinc-600">
            <Compass className="w-3.5 h-3.5 text-[#23533B]" />
            KOMPAS STUDI • 2026
          </span>
          <div className="flex items-center gap-1.5">
            <span className="font-mono font-bold text-[#1F5138]">{compass.readinessPct}%</span>
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              title="Sesuaikan Target & Ritme"
              className="p-1 -mr-1 text-zinc-400 hover:text-zinc-700 hover:bg-[#E6E4DD]/70 rounded-md transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3" />
            </button>
          </div>
        </div>

        <h3 className="font-serif font-bold text-sm text-zinc-900 leading-snug truncate">
          {compass.goalTitle}
        </h3>

        <div className="space-y-1">
          <div className="w-full bg-[#E2DFD7] h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-[#23533B] rounded-full transition-all duration-300"
              style={{ width: `${Math.min(100, Math.max(5, compass.readinessPct))}%` }}
            />
          </div>
          <div className="flex justify-between text-[10px] text-zinc-500">
            <span>Kesiapan Materi</span>
            <span className="font-mono">Target Skor: {compass.targetScore}</span>
          </div>
        </div>
      </div>

      <div className="my-2.5 border-t border-dashed border-[#DAD7CD]" />

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span className="font-semibold uppercase tracking-wider text-zinc-600 truncate">
            Langkah Optimal ({paceLabel})
          </span>
          <button
            type="button"
            onClick={handleCycleStep}
            title="Saran pembelajaran berikutnya"
            className="p-0.5 text-zinc-400 hover:text-zinc-700 hover:bg-[#E6E4DD]/70 rounded-md transition-colors cursor-pointer shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
          </button>
        </div>

        <Link
          href={currentStep.href}
          className="group flex items-center justify-between gap-2 p-2 -mx-1 rounded-lg hover:bg-[#E6E4DD]/60 transition-colors"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-zinc-800 group-hover:text-zinc-900 truncate">
              {currentStep.title}
            </p>
            <div className="flex items-center gap-1.5 mt-0.5">
              {currentStep.isAdminRecommended && <span className="w-1.5 h-1.5 rounded-full bg-[#23533B] shrink-0" />}
              <span className="text-[10px] font-mono text-[#1F5138] truncate">{currentStep.impactLabel}</span>
            </div>
          </div>
          <ArrowRight className="w-3.5 h-3.5 text-zinc-400 group-hover:translate-x-0.5 group-hover:text-[#23533B] transition-all shrink-0" />
        </Link>
      </div>

      {isEditing && (
        <div
          ref={popoverRef}
          className="absolute left-0 top-full mt-2 w-64 rounded-xl border border-[#E6E4DD] bg-white p-3 shadow-xl z-40 space-y-3 animate-in fade-in zoom-in-95 duration-100"
        >
          <div>
            <div className="flex items-center justify-between text-xs font-bold text-zinc-900 mb-1.5">
              <span>Target PTN / Impian</span>
              <span className="text-[10px] font-mono text-zinc-400">Preset</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 mb-2">
              {GOAL_PRESETS.map((p) => {
                const isSelected = compass.goalTitle === p.title;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => updateStudyCompass({ goalTitle: p.title, targetScore: p.targetScore, readinessPct: p.readinessPct })}
                    className={`px-2 py-1.5 rounded-md text-[11px] font-medium text-left truncate transition-colors cursor-pointer border ${
                      isSelected ? 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/30 font-bold' : 'bg-[#FBFBF9] text-zinc-700 border-[#E6E4DD] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    <span className="truncate block">{p.badge} • {p.title.split(' ')[0]}</span>
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={compass.goalTitle}
              onChange={(e) => updateStudyCompass({ goalTitle: e.target.value })}
              placeholder="Atau ketik target kustom..."
              className="w-full px-2.5 py-1 text-xs bg-[#F8F7F4] border border-[#E6E4DD] rounded-lg text-zinc-800 placeholder:text-zinc-400 focus:outline-hidden focus:border-[#23533B]"
            />
          </div>

          <div className="border-t border-[#E6E4DD] pt-2">
            <p className="text-xs font-bold text-zinc-900 mb-1.5">Ritme Belajar</p>
            <div className="grid grid-cols-3 gap-1">
              {(['light', 'focus', 'deep'] as PaceMode[]).map((mode) => {
                const isSelected = compass.pace === mode;
                const shortLabel = mode === 'light' ? 'Ringan' : mode === 'focus' ? 'Fokus' : 'Simulasi';
                return (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => updateStudyCompass({ pace: mode })}
                    className={`py-1 px-1.5 text-center text-[10px] font-medium rounded-md border transition-colors cursor-pointer ${
                      isSelected ? 'bg-[#23533B] text-white border-[#23533B] font-bold' : 'bg-[#F8F7F4] text-zinc-600 border-[#E6E4DD] hover:bg-[#F1EFEA]'
                    }`}
                  >
                    {shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
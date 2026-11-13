'use client';

import React from 'react';
import { GraduationCap, FileText, Sparkles, Award } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import type { SyllabusMetrics } from './types';

export interface SyllabusMetricsBarProps {
  metrics: SyllabusMetrics;
  className?: string;
}

export function SyllabusMetricsBar({ metrics, className }: SyllabusMetricsBarProps) {
  return (
    <div
      className={cn(
        'p-4 md:p-6 bg-card/60 grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-border/40',
        className
      )}
    >
      <div className="space-y-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <GraduationCap className="w-3.5 h-3.5 text-primary" />
          <span>Progres Silabus</span>
        </span>
        <div className="flex items-baseline gap-1.5">
          <span className="text-lg font-bold tabular-nums text-foreground">
            {metrics.progressPercentage}%
          </span>
          <span className="text-[11px] text-muted-foreground">
            ({metrics.completedSubChapters}/{metrics.totalSubChapters} Sub-bab)
          </span>
        </div>
        <Progress value={metrics.progressPercentage} className="h-1.5 rounded-full" />
      </div>

      <div className="space-y-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <FileText className="w-3.5 h-3.5 text-blue-500" />
          <span>Unit Teori & Materi</span>
        </span>
        <div className="text-lg font-bold tabular-nums text-foreground">
          {metrics.totalMaterialsCount}{' '}
          <span className="text-xs font-normal text-muted-foreground">Unit Bacaan</span>
        </div>
        <p className="text-[10px] text-muted-foreground">Dilengkapi Math & Grafik Interaktif</p>
      </div>

      <div className="space-y-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-amber-500" />
          <span>Latihan OpenBook</span>
        </span>
        <div className="text-lg font-bold tabular-nums text-foreground">
          {metrics.totalExercisesCount}{' '}
          <span className="text-xs font-normal text-muted-foreground">Sesi Latihan</span>
        </div>
        <p className="text-[10px] text-muted-foreground">Panduan Terpandu & Petunjuk Teori</p>
      </div>

      <div className="space-y-1">
        <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1.5">
          <Award className="w-3.5 h-3.5 text-emerald-500" />
          <span>Evaluasi Kuis</span>
        </span>
        <div className="text-lg font-bold tabular-nums text-foreground">
          {metrics.totalQuizzesCount}{' '}
          <span className="text-xs font-normal text-muted-foreground">Asesmen Kuis</span>
        </div>
        <p className="text-[10px] text-muted-foreground">Passing grade kelulusan 70%</p>
      </div>
    </div>
  );
}

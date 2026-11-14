'use client';

import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { BookOpen, Award, CheckCircle2 } from 'lucide-react';

export interface CourseBentoSummaryCardsProps {
  totalCoursesEnrolled: number;
  averageMasteryScore: number;
  totalCompletedUnits: number;
}

export function CourseBentoSummaryCards({
  totalCoursesEnrolled,
  averageMasteryScore,
  totalCompletedUnits,
}: CourseBentoSummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
      <Card className="shadow-2xs border-border/70 hover:border-primary/40 transition-all rounded-xl">
        <CardContent className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider truncate">Total Kursus Diikuti</p>
            <p className="text-xl font-semibold tabular-nums leading-tight text-foreground">
              {totalCoursesEnrolled}
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-2xs border-border/70 hover:border-primary/40 transition-all rounded-xl">
        <CardContent className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider truncate">Rata-Rata Mastery Score</p>
            <p className="text-xl font-semibold tabular-nums leading-tight text-foreground">
              {averageMasteryScore}
              <span className="text-xs text-muted-foreground font-normal ml-1 font-mono">/ 100</span>
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="shadow-2xs border-border/70 hover:border-primary/40 transition-all rounded-xl">
        <CardContent className="p-4 flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground font-medium uppercase tracking-wider truncate">Unit Materi Tuntas</p>
            <p className="text-xl font-semibold tabular-nums leading-tight text-foreground">
              {totalCompletedUnits}
              <span className="text-xs text-muted-foreground font-normal ml-1">Unit</span>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

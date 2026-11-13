'use client';

import React from 'react';
import Link from 'next/link';
import {
  Clock,
  Users,
  Target,
  GraduationCap,
  PlayCircle,
  RotateCcw,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { Course } from '@/lib/types';
import { InlineMathText } from '@/components/exam/MathRenderer';
import { LEVEL_CONFIG, TARGET_AUDIENCES } from './types';

export interface SyllabusHeroBannerProps {
  course: Course;
  activeSubChapterId: string | null;
  isAllCompleted: boolean;
}

export function SyllabusHeroBanner({
  course,
  activeSubChapterId,
  isAllCompleted,
}: SyllabusHeroBannerProps) {
  const levelStyle = LEVEL_CONFIG[course.level] || LEVEL_CONFIG.UMUM;

  return (
    <div className={cn('relative p-6 md:p-8 bg-linear-to-br border-b border-border/40', levelStyle.bgClass)}>
      <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

      <div className="relative z-10 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className={cn('text-[11px] font-semibold uppercase tracking-wider px-2.5 py-0.5', levelStyle.badgeClass)}
            >
              {levelStyle.label}
            </Badge>

            <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground bg-background/80 backdrop-blur-xs px-2.5 py-0.5 rounded-md border border-border/50">
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
              <span>Estimasi {course.estimated_hours} Jam Belajar</span>
            </div>

            <div className="flex items-center gap-1 text-xs font-medium text-muted-foreground bg-background/80 backdrop-blur-xs px-2.5 py-0.5 rounded-md border border-border/50">
              <GraduationCap className="w-3.5 h-3.5 text-primary" />
              <span>Instruktur: Tim Kurikulum</span>
            </div>
          </div>

          {activeSubChapterId && (
            <div className="flex items-center gap-2">
              {isAllCompleted && (
                <Badge
                  variant="outline"
                  className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 rounded-lg shadow-2xs"
                >
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
                  <span>Kurikulum Tuntas 100%!</span>
                </Badge>
              )}
              <Link href={`/course/${course.id}/learn/${activeSubChapterId}`}>
                <Button
                  size="sm"
                  variant={isAllCompleted ? 'secondary' : 'default'}
                  className={cn(
                    'h-9 px-4 text-xs font-medium rounded-lg gap-2 shadow-2xs cursor-pointer active:scale-[0.98] transition-all',
                    isAllCompleted &&
                      'border border-emerald-500/30 bg-card hover:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                  )}
                >
                  {isAllCompleted ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                      <span>Tinjau Materi & Ulangi Latihan</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  ) : (
                    <>
                      <PlayCircle className="w-4 h-4" />
                      <span>Lanjut Belajar ke Sub-bab Aktif</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </Button>
              </Link>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h1 className="text-xl md:text-2xl font-bold tracking-tight text-foreground">
            {course.title}
          </h1>
          <p className="text-xs md:text-sm text-muted-foreground leading-relaxed max-w-4xl">
            <InlineMathText text={course.description} />
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-background/70 border border-border/60">
            <Users className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <span className="text-[11px] font-semibold text-foreground tracking-tight block">
                Target Audiens
              </span>
              <p className="text-[11px] text-muted-foreground leading-snug">
                {TARGET_AUDIENCES[course.level] || 'Pelajar dan pembelajar mandiri.'}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-background/70 border border-border/60">
            <Target className="w-4 h-4 text-primary shrink-0 mt-0.5" />
            <div className="space-y-0.5 min-w-0">
              <span className="text-[11px] font-semibold text-foreground tracking-tight block">
                Lingkup Kompetensi
              </span>
              <div className="flex flex-wrap gap-1 mt-0.5">
                {(course.tags || []).map((tag) => (
                  <span
                    key={tag}
                    className="text-[10px] px-2 py-0.5 rounded-md bg-muted/70 text-muted-foreground font-medium"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

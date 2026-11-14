'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BookOpen, Clock, Layers, Sparkles, CheckCircle2, Play, ArrowRight, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Course, CourseLevel } from '@/lib/types';
import type { CourseEnrollmentRecord } from '@/lib/db';

export const LEVEL_COLORS: Record<CourseLevel, { badge: string; border: string; bg: string }> = {
  SD: {
    badge: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20',
    border: 'border-emerald-500/30',
    bg: 'from-emerald-500/10 to-transparent'
  },
  SMP: {
    badge: 'bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/20',
    border: 'border-blue-500/30',
    bg: 'from-blue-500/10 to-transparent'
  },
  SMA: {
    badge: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/20',
    border: 'border-indigo-500/30',
    bg: 'from-indigo-500/10 to-transparent'
  },
  UTBK: {
    badge: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20',
    border: 'border-amber-500/30',
    bg: 'from-amber-500/10 to-transparent'
  },
  OLIMPIADE: {
    badge: 'bg-purple-500/10 text-purple-700 dark:text-purple-300 border-purple-500/20',
    border: 'border-purple-500/30',
    bg: 'from-purple-500/10 to-transparent'
  },
  UMUM: {
    badge: 'bg-muted text-muted-foreground border-border',
    border: 'border-border',
    bg: 'from-muted/40 to-transparent'
  },
  KULIAH: {
    badge: 'bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20',
    border: 'border-violet-500/30',
    bg: 'from-violet-500/10 to-transparent'
  }
};

export interface CourseCatalogCardProps {
  course: Course;
  progress: number;
  enrollment?: CourseEnrollmentRecord;
}

export function CourseCatalogCard({ course, progress, enrollment }: CourseCatalogCardProps) {
  const isEnrolled = progress > 0;
  const levelStyle = LEVEL_COLORS[course.level] || LEVEL_COLORS.UMUM;
  const isMandatory = enrollment?.policy === 'mandatory';

  return (
    <Card className="rounded-xl border border-border/70 bg-card hover:border-primary/50 transition-all flex flex-col justify-between overflow-hidden group shadow-2xs hover:shadow-xs">
      <div>
        <div className={cn('h-28 relative p-4 flex flex-col justify-between overflow-hidden bg-linear-to-br border-b border-border/40', levelStyle.bg)}>
          <div className="absolute inset-0 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:16px_16px] opacity-10 pointer-events-none" />

          <div className="flex items-center justify-between relative z-10">
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className={cn('text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5', levelStyle.badge)}>
                {course.level}
              </Badge>
              {isMandatory && (
                <Badge variant="outline" className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10 flex items-center gap-1">
                  <AlertCircle className="w-2.5 h-2.5" />
                  <span>Tugas Wajib</span>
                </Badge>
              )}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-muted-foreground bg-background/80 backdrop-blur-xs px-2 py-0.5 rounded-md border border-border/50">
              <Clock className="w-3 h-3 text-muted-foreground" />
              <span>{course.estimated_hours} Jam</span>
            </div>
          </div>

          <div className="flex items-center gap-2 relative z-10">
            <div className="w-7 h-7 rounded-lg bg-background/90 border border-border/60 flex items-center justify-center text-primary shadow-2xs">
              <BookOpen className="w-3.5 h-3.5" />
            </div>
            <span className="text-xs font-medium text-foreground tracking-tight line-clamp-1">
              {course.tags[0] || 'Modul Pembelajaran'}
            </span>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <h3 className="text-sm font-semibold text-foreground group-hover:text-primary transition-colors leading-snug line-clamp-2">
            {course.title}
          </h3>
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {course.description}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {course.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-[10px] px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground font-medium">
                #{tag}
              </span>
            ))}
            {course.tags.length > 3 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-md text-muted-foreground/60">
                +{course.tags.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 pt-3 border-t border-border/50 bg-muted/10 space-y-3">
        {isEnrolled ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-muted-foreground flex items-center gap-1 font-medium">
                {progress >= 100 ? (
                  <>
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>Selesai Dipelajari</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    <span>Sedang Berjalan</span>
                  </>
                )}
              </span>
              <span className="font-semibold tabular-nums text-foreground">{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5 rounded-full" />
          </div>
        ) : (
          <div className="flex items-center justify-between text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1">
              <Layers className="w-3 h-3" />
              <span>Kurikulum Terstruktur</span>
            </span>
            <span className="text-[10px] font-mono text-muted-foreground/70">Belum Dimulai</span>
          </div>
        )}

        <Link href={`/course/${course.id}`} className="block w-full">
          <Button
            size="sm"
            variant={isEnrolled ? 'default' : 'outline'}
            className="w-full h-8 text-xs font-medium rounded-lg gap-1.5 shadow-2xs cursor-pointer group-hover:border-primary/50"
          >
            {isEnrolled ? (
              <>
                <Play className="w-3 h-3 fill-current" />
                <span>Lanjutkan Belajar</span>
              </>
            ) : (
              <>
                <span>Mulai Belajar</span>
                <ArrowRight className="w-3 h-3" />
              </>
            )}
          </Button>
        </Link>
      </div>
    </Card>
  );
}

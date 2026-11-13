'use client';

import React from 'react';
import Link from 'next/link';
import { CheckCircle2, PlayCircle, Lock, FileText, Sparkles, Award, Clock, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type { CourseSubChapter } from '@/lib/types';
import { InlineMathText } from '@/components/exam/MathRenderer';
import type { SubChapterStatus } from './types';

export interface SyllabusSubChapterRowProps {
  subChapter: CourseSubChapter;
  subIdx: number;
  chapIdx: number;
  courseId: string;
  isActive: boolean;
  isLocked: boolean;
  status: SubChapterStatus;
  targetMaterialId?: string;
}

export const SyllabusSubChapterRow = React.memo(function SyllabusSubChapterRow({
  subChapter,
  subIdx,
  chapIdx,
  courseId,
  isActive,
  isLocked,
  status,
  targetMaterialId,
}: SyllabusSubChapterRowProps) {
  const { isCompleted, completedUnits, totalUnits } = status;
  const materials = subChapter.materials || [];
  const exercises = subChapter.exercises || [];
  const quizzes = subChapter.quizzes || [];

  const subEstMinutes = materials.reduce((acc, m) => acc + (m.estimated_read_minutes || 10), 0) + exercises.length * 15 + quizzes.length * 20;
  const targetMaterial = targetMaterialId ? materials.find((m) => m.id === targetMaterialId) || materials[0] : materials[0];
  const learnHref = targetMaterial ? `/course/${courseId}/learn/${subChapter.id}?m=${targetMaterial.id}` : `/course/${courseId}/learn/${subChapter.id}`;

  return (
    <div
      className={cn(
        'p-3 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3',
        isActive
          ? 'bg-linear-to-r from-primary/[0.08] to-transparent border-l-2 border-primary'
          : 'bg-linear-to-r from-muted/20 via-background/40 to-transparent hover:from-muted/40',
        isLocked && 'opacity-60 bg-muted/10'
      )}
    >
      <div className="space-y-1.5 min-w-0 flex-1">
        <div className="flex items-center gap-2">
          {isLocked ? (
            <div className="w-5 h-5 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center text-destructive/80 shrink-0">
              <Lock className="w-3 h-3" />
            </div>
          ) : isCompleted ? (
            <div className="w-5 h-5 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </div>
          ) : isActive ? (
            <div className="w-5 h-5 rounded-full bg-primary/10 border border-primary/30 flex items-center justify-center text-primary shrink-0 animate-pulse">
              <PlayCircle className="w-3.5 h-3.5" />
            </div>
          ) : (
            <div className="px-1.5 h-5 rounded bg-muted/80 border border-border/60 flex items-center justify-center text-muted-foreground text-[10px] font-mono font-medium shrink-0">
              {chapIdx + 1}.{subIdx + 1}
            </div>
          )}

          <h5 className="text-xs font-semibold text-foreground tracking-tight">
            <InlineMathText text={subChapter.title} />
          </h5>

          {isActive && (
            <Badge variant="outline" className="text-[9px] px-1.5 py-0 h-4 bg-primary/10 text-primary border-primary/30">
              Aktif
            </Badge>
          )}
        </div>

        {subChapter.description && (
          <p className="text-[11px] text-muted-foreground pl-6 line-clamp-2">
            <InlineMathText text={subChapter.description} />
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2 pl-6 pt-0.5 text-[10px] text-muted-foreground">
          {materials.length > 0 && (
            isLocked ? (
              <span className="inline-flex items-center gap-1 bg-background/80 px-2 py-0.5 rounded border border-border/50">
                <FileText className="w-3 h-3 text-blue-500" />
                <span>{materials.length} Materi</span>
              </span>
            ) : (
              <Link href={learnHref} className="inline-flex items-center gap-1 bg-background/80 hover:bg-muted/80 px-2 py-0.5 rounded border border-border/50 transition-colors cursor-pointer" title={targetMaterial ? `Buka materi: ${targetMaterial.title}` : undefined}>
                <FileText className="w-3 h-3 text-blue-500" />
                <span>{materials.length} Materi</span>
              </Link>
            )
          )}
          {materials.length > 1 && !isLocked && (
            <div className="inline-flex items-center gap-1">
              {materials.map((m, idx) => (
                <Link key={m.id || idx} href={`/course/${courseId}/learn/${subChapter.id}?m=${m.id}`} className="px-1.5 py-0.5 rounded bg-muted/60 hover:bg-primary/10 hover:text-primary border border-border/40 transition-colors text-[9px] font-medium" title={m.title}>
                  Unit {idx + 1}
                </Link>
              ))}
            </div>
          )}
          {exercises.length > 0 && (
            <span className="inline-flex items-center gap-1 bg-background/80 px-2 py-0.5 rounded border border-border/50">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>{exercises.length} Latihan</span>
            </span>
          )}
          {quizzes.length > 0 && (
            <span className="inline-flex items-center gap-1 bg-background/80 px-2 py-0.5 rounded border border-border/50">
              <Award className="w-3 h-3 text-emerald-500" />
              <span>{quizzes.length} Kuis</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-muted-foreground/80">
            <Clock className="w-3 h-3" />
            <span>~{subEstMinutes} Menit</span>
          </span>
        </div>
      </div>

      <div className="flex items-center gap-3 self-end sm:self-center shrink-0 pl-6 sm:pl-0">
        <div className="text-right hidden md:block">
          <span className="text-[10px] text-muted-foreground block font-mono">
            {completedUnits}/{totalUnits} Selesai
          </span>
          <span className={cn('text-[10px] font-medium', isLocked ? 'text-destructive/80' : isCompleted ? 'text-emerald-600 dark:text-emerald-400' : 'text-muted-foreground')}>
            {isLocked ? 'Terkunci' : isCompleted ? 'Tuntas' : 'Belum Lengkap'}
          </span>
        </div>

        {isLocked ? (
          <Button size="sm" variant="secondary" disabled title="Selesaikan sub-bab sebelumnya terlebih dahulu" className="h-7.5 px-3 text-[11px] font-medium rounded-lg gap-1.5 opacity-60 cursor-not-allowed shadow-2xs">
            <Lock className="w-3 h-3 text-muted-foreground" />
            <span>Terkunci</span>
          </Button>
        ) : (
          <Link href={learnHref}>
            <Button size="sm" variant={isActive ? 'default' : isCompleted ? 'outline' : 'secondary'} className="h-7.5 px-3 text-[11px] font-medium rounded-lg gap-1.5 cursor-pointer shadow-2xs">
              {isCompleted ? (
                <><span>Ulas Lagi</span><ChevronRight className="w-3 h-3" /></>
              ) : isActive ? (
                <><PlayCircle className="w-3.5 h-3.5" /><span>Mulai Belajar</span></>
              ) : (
                <><span>Buka Unit</span><ChevronRight className="w-3 h-3" /></>
              )}
            </Button>
          </Link>
        )}
      </div>
    </div>
  );
}, (prev, next) => (
  prev.subChapter === next.subChapter &&
  prev.subIdx === next.subIdx &&
  prev.chapIdx === next.chapIdx &&
  prev.courseId === next.courseId &&
  prev.isActive === next.isActive &&
  prev.isLocked === next.isLocked &&
  prev.targetMaterialId === next.targetMaterialId &&
  prev.status.isCompleted === next.status.isCompleted &&
  prev.status.completedUnits === next.status.completedUnits &&
  prev.status.totalUnits === next.status.totalUnits
));

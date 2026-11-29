'use client';

import React from 'react';
import Link from 'next/link';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Clock, CheckCircle2, Play, ArrowRight, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Course, CourseLevel } from '@/lib/types';
import type { CourseEnrollmentRecord } from '@/lib/db';

export const LEVEL_COLORS: Record<CourseLevel, { badge: string; border: string; bg: string }> = {
  SD: { badge: 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  SMP: { badge: 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  SMA: { badge: 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  UTBK: { badge: 'bg-[#FFF3E6] text-[#B45309] border-[#B45309]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  OLIMPIADE: { badge: 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  UMUM: { badge: 'bg-muted text-muted-foreground border-border', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
  KULIAH: { badge: 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20', border: 'border-[#E6E4DD]', bg: 'bg-[#F1EFEA]' },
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
    <Card className="rounded-xl border border-[#E6E4DD] bg-white hover:border-[#23533B]/50 transition-all flex flex-col justify-between overflow-hidden group shadow-2xs hover:shadow-xs">
      <div>
        <div className="px-4 py-3 border-b border-[#E6E4DD] bg-[#FBFBF9] flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Badge variant="outline" className={cn('text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md', levelStyle.badge)}>
              {course.level}
            </Badge>
            {isMandatory && (
              <Badge variant="outline" className="text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border-[#B45309]/30 text-[#B45309] bg-[#FFF3E6] flex items-center gap-1">
                <AlertCircle className="w-2.5 h-2.5" />
                <span>Tugas Wajib</span>
              </Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-zinc-600 truncate max-w-[120px] font-sans">
              {course.tags[0] || 'Modul'}
            </span>
            <div className="flex items-center gap-1 text-[11px] font-mono font-medium text-zinc-500 bg-white px-2 py-0.5 rounded-md border border-[#E6E4DD]">
              <Clock className="w-3 h-3 text-zinc-400" />
              <span className="tabular-nums">{course.estimated_hours} Jam</span>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <h3 className="font-serif font-bold text-sm text-zinc-900 group-hover:text-[#23533B] transition-colors leading-snug line-clamp-2 tracking-tight">
            {course.title}
          </h3>
          <p className="text-xs text-zinc-600 line-clamp-2 leading-relaxed font-sans">
            {course.description}
          </p>

          <div className="flex flex-wrap gap-1.5 pt-1">
            {course.tags.slice(0, 3).map((tag) => (
              <span key={tag} className="text-[10px] px-2 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-600 font-medium">
                #{tag}
              </span>
            ))}
            {course.tags.length > 3 && (
              <span className="text-[10px] px-1.5 py-0.5 rounded-md text-zinc-400">
                +{course.tags.length - 3}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 pt-3 border-t border-[#E6E4DD] bg-[#FBFBF9] space-y-3">
        {isEnrolled ? (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-zinc-600 font-medium">
                {progress >= 100 ? (
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    <span>Selesai Dipelajari</span>
                  </span>
                ) : (
                  <span className="text-[#1F5138]">Sedang Berjalan</span>
                )}
              </span>
              <span className="font-mono font-semibold tabular-nums text-zinc-900">{progress}%</span>
            </div>
            <Progress value={progress} className="h-1.5 rounded-full" />
          </div>
        ) : (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] text-zinc-500">
              <span className="font-medium">Belum Dimulai</span>
              <span className="font-mono font-semibold tabular-nums text-zinc-400">0%</span>
            </div>
            <Progress value={0} className="h-1.5 rounded-full" />
          </div>
        )}

        <Link href={`/course/${course.id}`} className="block w-full">
          <Button
            size="sm"
            variant={isEnrolled ? 'default' : 'outline'}
            className={cn(
              "w-full h-8 text-xs font-semibold rounded-lg gap-1.5 shadow-2xs cursor-pointer transition-colors",
              isEnrolled
                ? "bg-[#23533B] hover:bg-[#1B402D] text-white"
                : "border-[#E6E4DD] text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA]"
            )}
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

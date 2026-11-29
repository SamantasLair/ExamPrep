'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { AlertCircle, Clock, CheckCircle2, Sparkles, Play } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Course } from '@/lib/types';
import type { CourseEnrollmentRecord } from '@/lib/db';

export interface AssignedMandatoryCourse {
  enrollment: CourseEnrollmentRecord;
  course: Course;
  progress: number;
  dueDateFormatted: string;
  isOverdue: boolean;
}

export interface CourseBentoMandatoryCardProps {
  mandatoryAssigned: AssignedMandatoryCourse[];
}

export function CourseBentoMandatoryCard({ mandatoryAssigned }: CourseBentoMandatoryCardProps) {
  if (mandatoryAssigned.length === 0) return null;

  return (
    <Card className="shadow-2xs border-amber-500/30 dark:border-amber-500/20 rounded-xl overflow-hidden bg-card/80">
      <CardHeader className="bg-amber-500/5 border-b border-amber-500/20 p-3.5 sm:p-4 flex flex-row items-center justify-between shrink-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
            <AlertCircle className="w-4 h-4" />
          </div>
          <div>
            <CardTitle className="text-sm font-semibold text-foreground flex items-center gap-1.5">
              Kursus Wajib Ditugaskan
            </CardTitle>
            <p className="text-[11px] text-muted-foreground">
              Modul kurikulum prioritas yang ditetapkan pengajar untuk diselesaikan
            </p>
          </div>
        </div>
        <Badge variant="outline" className="text-[11px] font-medium border-amber-500/40 text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-md">
          {mandatoryAssigned.length} Tugas Aktif
        </Badge>
      </CardHeader>

      <CardContent className="p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {mandatoryAssigned.map(({ course, progress, dueDateFormatted, isOverdue }) => (
            <div
              key={course.id}
              className="p-4 rounded-lg border border-amber-500/25 bg-linear-to-b from-amber-500/5 to-transparent hover:border-amber-500/40 transition-all flex flex-col justify-between gap-3 shadow-2xs group"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Badge variant="outline" className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10 rounded-md">
                      Tugas Wajib
                    </Badge>
                    <Badge variant="secondary" className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md">
                      {course.level}
                    </Badge>
                  </div>

                  <div
                    className={cn(
                      'flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-md border',
                      isOverdue
                        ? 'text-destructive bg-destructive/10 border-destructive/30'
                        : 'text-amber-700 dark:text-amber-300 bg-amber-500/10 border-amber-500/30'
                    )}
                  >
                    <Clock className="w-3 h-3 shrink-0" />
                    <span>Batas: {dueDateFormatted}</span>
                  </div>
                </div>

                <div>
                  <h3 className="font-semibold text-xs text-foreground group-hover:text-primary transition-colors line-clamp-1">
                    {course.title}
                  </h3>
                  <p className="text-[11px] text-muted-foreground line-clamp-2 mt-0.5 leading-relaxed">
                    {course.description}
                  </p>
                </div>
              </div>

              <div className="space-y-2.5 pt-1 border-t border-border/50">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-muted-foreground font-medium flex items-center gap-1">
                      {progress >= 100 ? (
                        <>
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                          <span>Tuntas Dikerjakan</span>
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Progres Penugasan</span>
                        </>
                      )}
                    </span>
                    <span className="font-semibold tabular-nums text-foreground">{progress}%</span>
                  </div>
                  <Progress value={progress} className="h-1.5 rounded-full" />
                </div>

                <Link href={`/course/${course.id}`} className="block w-full">
                  <Button
                    size="sm"
                    className="w-full h-7.5 text-xs font-medium rounded-lg gap-1.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer bg-amber-600 hover:bg-amber-700 text-white dark:bg-amber-500 dark:hover:bg-amber-600"
                  >
                    <Play className="w-3 h-3 fill-current" />
                    <span>Kerjakan Penugasan</span>
                  </Button>
                </Link>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

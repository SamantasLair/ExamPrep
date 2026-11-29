'use client';

import React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Layers, Clock, Award, CheckCircle2, Sparkles, Play, Compass } from 'lucide-react';
import type { Course } from '@/lib/types';

export interface EnrolledCourseProgress {
  course: Course;
  progress: number;
  completedUnitsCount: number;
  masteryScore: number;
}

export interface CourseBentoActiveCardProps {
  loading: boolean;
  activeEnrolled: EnrolledCourseProgress[];
}

export function CourseBentoActiveCard({ loading, activeEnrolled }: CourseBentoActiveCardProps) {
  return (
    <Card className="shadow-2xs border-border/70 rounded-xl overflow-hidden bg-card">
      <CardHeader className="bg-muted/20 border-b p-3.5 sm:p-4 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="text-sm font-semibold flex items-center gap-2 text-foreground">
          <Layers className="w-4 h-4 text-primary" /> Kursus Sedang Berjalan
        </CardTitle>
        <Badge variant="outline" className="text-[11px] font-medium border-primary/30 text-primary rounded-md">
          {activeEnrolled.length} Modul Aktif
        </Badge>
      </CardHeader>

      <CardContent className="p-4 space-y-3.5">
        {loading ? (
          <div className="p-8 text-center text-xs text-muted-foreground animate-pulse">
            Memuat data kurikulum kursus...
          </div>
        ) : activeEnrolled.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {activeEnrolled.map(({ course, progress, completedUnitsCount, masteryScore }) => (
              <div
                key={course.id}
                className="p-4 rounded-lg border border-border/70 bg-card hover:border-primary/40 hover:bg-muted/10 transition-all flex flex-col justify-between gap-3 shadow-2xs group"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <Badge variant="secondary" className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md">
                        {course.level}
                      </Badge>
                      <span className="text-[11px] text-muted-foreground font-medium flex items-center gap-1">
                        <Clock className="w-3 h-3 text-muted-foreground" />
                        <span>{course.estimated_hours} Jam</span>
                      </span>
                    </div>
                    <div className="flex items-center gap-1 text-[11px] font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
                      <Award className="w-3 h-3" />
                      <span>Mastery {masteryScore}</span>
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

                  <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground pt-0.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    <span>{completedUnitsCount} Unit Materi Diselesaikan</span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1 border-t border-border/50">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground font-medium flex items-center gap-1">
                        {progress >= 100 ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                            <span>Selesai</span>
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-3 h-3 text-primary" />
                            <span>Progres Belajar</span>
                          </>
                        )}
                      </span>
                      <span className="font-semibold tabular-nums text-foreground">{progress}%</span>
                    </div>
                    <Progress value={progress} className="h-1.5 rounded-full" />
                  </div>

                  <Link href={`/course`} className="block w-full">
                    <Button
                      size="sm"
                      className="w-full h-7.5 text-xs font-medium rounded-lg gap-1.5 shadow-2xs hover:shadow-xs transition-all cursor-pointer"
                    >
                      <Play className="w-3 h-3 fill-current" />
                      <span>Lanjutkan Belajar</span>
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-xs text-muted-foreground space-y-2">
            <p>Belum ada modul kursus aktif yang diikuti.</p>
            <Link href="/course">
              <Button variant="outline" size="sm" className="text-xs h-8 rounded-lg gap-1.5">
                <Compass className="w-3.5 h-3.5 text-primary" />
                <span>Jelajahi Katalog Kursus</span>
              </Button>
            </Link>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

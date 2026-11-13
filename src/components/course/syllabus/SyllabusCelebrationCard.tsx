'use client';

import React, { useState } from 'react';
import { Trophy, Award, Download, Sparkles, CheckCircle2 } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { Course } from '@/lib/types';

export interface SyllabusCelebrationCardProps {
  course: Course;
  className?: string;
}

export function SyllabusCelebrationCard({ course, className }: SyllabusCelebrationCardProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadCertificate = () => {
    setDownloading(true);
    setTimeout(() => {
      setDownloading(false);
      window.print();
    }, 400);
  };

  return (
    <Card
      className={cn(
        'animate-stagger-item rounded-2xl border border-emerald-500/30 bg-linear-to-r from-emerald-500/10 via-card to-card p-6 md:p-7 shadow-xs overflow-hidden relative',
        className
      )}
    >
      <div className="absolute right-0 top-0 -mr-12 -mt-12 w-48 h-48 rounded-full bg-emerald-500/5 blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0 shadow-2xs">
            <Trophy className="w-6 h-6 animate-bounce" />
          </div>

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-foreground tracking-tight">
                Selamat! Kurikulum Telah Tuntas 100%
              </h3>
              <Badge
                variant="outline"
                className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 rounded-md"
              >
                <Sparkles className="w-3 h-3 mr-1 text-amber-500" />
                Selesai Penuh
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed max-w-xl">
              Anda telah menguasai seluruh materi dan menuntaskan rangkaian evaluasi untuk {course.title}.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <Badge
            variant="secondary"
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs text-muted-foreground border-border"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>Terverifikasi Sistem</span>
          </Badge>

          <Button
            onClick={handleDownloadCertificate}
            disabled={downloading}
            className="w-full sm:w-auto gap-2 bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs h-9 px-4 rounded-xl shadow-2xs cursor-pointer active:scale-[0.98] transition-all"
          >
            {downloading ? (
              <>
                <Award className="w-4 h-4 animate-spin" />
                <span>Menyiapkan Berkas...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Unduh Sertifikat Kelulusan</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </Card>
  );
}

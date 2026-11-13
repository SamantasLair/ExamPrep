'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { BookOpen, FileText, CheckCircle2 } from 'lucide-react';
import type { OpenBookHeaderProps } from './types';

export function OpenBookHeader({
  title,
  showGuide,
  onToggleGuide,
  gradedCount,
  totalQuestions,
  accuracyPercent,
  onTriggerFinish,
  className,
}: OpenBookHeaderProps) {
  return (
    <header
      className={cn(
        'h-14 border-b border-border/80 bg-card/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 z-10 select-none',
        className
      )}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
          <BookOpen className="w-4 h-4 text-primary" />
        </div>
        <div className="truncate">
          <h1 className="text-sm font-semibold text-foreground truncate">
            {title || 'Studio Latihan Open-Book'}
          </h1>
          <p className="text-[11px] text-muted-foreground truncate">
            Model Asesmen Terbuka & Panduan Mandiri
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <Button
          variant="outline"
          size="sm"
          onClick={onToggleGuide}
          className={cn(
            'h-8 px-2.5 text-xs gap-1.5 rounded-lg border-border/80 transition-colors',
            showGuide ? 'bg-primary/10 text-primary border-primary/30' : 'text-muted-foreground hover:text-foreground'
          )}
          title={showGuide ? 'Sembunyikan Panduan Teori' : 'Buka Panduan Teori Rujukan'}
        >
          <FileText className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">{showGuide ? 'Tutup Rujukan' : 'Rujukan Teori'}</span>
        </Button>

        <div className="hidden md:flex items-center gap-2 px-3 py-1 rounded-lg bg-muted/50 border border-border/70 text-xs">
          <span className="text-muted-foreground font-medium">Tuntas:</span>
          <span className="font-semibold text-foreground">
            {gradedCount}/{totalQuestions}
          </span>
          <Separator orientation="vertical" className="h-3 mx-0.5" />
          <span className="text-muted-foreground font-medium">Akurasi:</span>
          <span className="font-semibold text-emerald-600 dark:text-emerald-400">
            {accuracyPercent}%
          </span>
        </div>

        {totalQuestions > 0 && (
          <Button
            size="sm"
            onClick={onTriggerFinish}
            className="text-xs font-semibold h-8 px-3 gap-1.5 shadow-xs"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Selesai Latihan</span>
          </Button>
        )}
      </div>
    </header>
  );
}

'use client';

import React, { useMemo } from 'react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { FileText, Layers } from 'lucide-react';
import { parseCourseMarkdown } from '@/lib/courseParser';
import { TheoryMarkdownRenderer } from '@/components/course/theory/TheoryMarkdownRenderer';
import type { OpenBookGuideDrawerProps } from './types';

export function OpenBookGuideDrawer({ activeGuide, className }: OpenBookGuideDrawerProps) {
  const parsedBlocks = useMemo(() => parseCourseMarkdown(activeGuide || ''), [activeGuide]);

  return (
    <section
      className={cn(
        'w-full lg:w-[45%] h-1/2 lg:h-full border-b lg:border-b-0 lg:border-r border-border/80 flex flex-col min-h-0 bg-muted/15 animate-in fade-in duration-150',
        className
      )}
    >
      <div className="h-10 px-4 border-b border-border/60 bg-muted/30 flex items-center justify-between gap-2 shrink-0 select-none">
        <div className="flex items-center gap-2">
          <FileText className="w-3.5 h-3.5 text-primary" />
          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Materi Rujukan & Panduan Teori
          </span>
        </div>
        <Badge variant="outline" className="text-[10px] h-5 border-border/60 font-medium">
          Open-Book Reference
        </Badge>
      </div>

      <ScrollArea className="flex-1 p-5 sm:p-6">
        {activeGuide && activeGuide.trim().length > 0 ? (
          <TheoryMarkdownRenderer blocks={parsedBlocks} />
        ) : (
          <div className="h-full min-h-[220px] flex flex-col items-center justify-center text-center p-6 text-muted-foreground space-y-2 select-none">
            <Layers className="w-8 h-8 stroke-[1.5] text-muted-foreground/60" />
            <p className="text-sm font-medium">Materi panduan tidak disertakan pada modul ini.</p>
            <p className="text-xs text-muted-foreground/80">
              Gunakan pengetahuan konsep mandiri atau buka tombol petunjuk di panel latihan.
            </p>
          </div>
        )}
      </ScrollArea>
    </section>
  );
}

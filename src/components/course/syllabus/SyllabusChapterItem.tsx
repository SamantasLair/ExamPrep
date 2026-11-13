'use client';

import React, { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { CourseChapter, CourseSubChapter } from '@/lib/types';
import { InlineMathText } from '@/components/exam/MathRenderer';
import { SyllabusSubChapterRow } from './SyllabusSubChapterRow';
import type { SubChapterStatus } from './types';

export interface SyllabusChapterItemProps {
  chapter: CourseChapter;
  chapIdx: number;
  courseId: string;
  activeSubChapterId: string | null;
  subChapterLockMap: Map<string, boolean>;
  getSubChapterStatus: (subChapter: CourseSubChapter) => SubChapterStatus;
  initialExpanded?: boolean;
}

export const SyllabusChapterItem = React.memo(function SyllabusChapterItem({
  chapter,
  chapIdx,
  courseId,
  activeSubChapterId,
  subChapterLockMap,
  getSubChapterStatus,
  initialExpanded = true,
}: SyllabusChapterItemProps) {
  const [isExpanded, setIsExpanded] = useState(initialExpanded);
  const subChapters = chapter.subchapters || [];

  const completedCount = useMemo(() => {
    return (chapter.subchapters || []).filter((s) => getSubChapterStatus(s).isCompleted).length;
  }, [chapter.subchapters, getSubChapterStatus]);

  return (
    <div className="rounded-lg border border-primary/20 bg-linear-to-r from-primary/[0.04] via-background to-background overflow-hidden shadow-2xs transition-colors">
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between px-3.5 py-2.5 hover:bg-primary/[0.06] transition-colors text-left cursor-pointer select-none"
      >
        <div className="flex items-center gap-2.5 min-w-0 pr-2">
          <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/25 flex items-center justify-center text-[10px] font-mono font-bold text-primary shrink-0">
            BAB {chapIdx + 1}
          </span>
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-foreground truncate">
              {chapter.title}
            </h4>
            {chapter.description && (
              <p className="text-[11px] text-muted-foreground line-clamp-1">
                <InlineMathText text={chapter.description} />
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4.5 font-normal border-border">
            {completedCount > 0 ? `${completedCount}/${subChapters.length} Selesai` : `${subChapters.length} Sub-bab`}
          </Badge>
          {isExpanded ? (
            <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground" />
          )}
        </div>
      </button>

      {isExpanded && (
        <div className="border-t border-border/30 divide-y divide-border/20 bg-muted/20">
          {subChapters.map((subChapter, subIdx) => (
            <SyllabusSubChapterRow
              key={subChapter.id}
              subChapter={subChapter}
              subIdx={subIdx}
              chapIdx={chapIdx}
              courseId={courseId}
              isActive={activeSubChapterId === subChapter.id}
              isLocked={subChapterLockMap.get(subChapter.id) || false}
              status={getSubChapterStatus(subChapter)}
            />
          ))}
        </div>
      )}
    </div>
  );
});

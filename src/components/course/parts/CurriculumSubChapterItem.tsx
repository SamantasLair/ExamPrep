'use client';

import * as React from 'react';
import {
  ChevronRight,
  ChevronDown,
  CheckCircle2,
  BookOpen,
  PlayCircle,
  Lock,
  AlertCircle
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CourseSubChapter } from '@/lib/types';
import { CurriculumSubUnitList } from './CurriculumSubUnitList';

export interface CurriculumSubChapterItemProps {
  subChapter: CourseSubChapter;
  status: { isCompleted: boolean; isLocked: boolean; isAdvisory: boolean; isActive: boolean };
  isSubExpanded: boolean;
  onToggleSubChapter: (subChapterId: string, isActive: boolean) => void;
  onSelectSubChapter?: (subChapterId: string) => void;
  completedMaterialsSet: Set<string>;
  exerciseScores: Record<string, number>;
  quizScores: Record<string, number>;
  activeMaterialId?: string | null;
  onSelectMaterial?: (subChapterId: string, materialId: string) => void;
  passingGrade?: number;
}

export function CurriculumSubChapterItem({
  subChapter,
  status,
  isSubExpanded,
  onToggleSubChapter,
  onSelectSubChapter,
  completedMaterialsSet,
  exerciseScores,
  quizScores,
  activeMaterialId,
  onSelectMaterial,
  passingGrade = 70,
}: CurriculumSubChapterItemProps) {
  const { isLocked, isCompleted, isAdvisory, isActive } = status;
  const hasSubUnits = (subChapter.materials?.length ?? 0) > 0 || (subChapter.exercises?.length ?? 0) > 0 || (subChapter.quizzes?.length ?? 0) > 0;

  return (
    <div className="flex flex-col">
      <div
        role="button"
        tabIndex={isLocked ? -1 : 0}
        onClick={() => !isLocked && onSelectSubChapter?.(subChapter.id)}
        onKeyDown={(e) => {
          if (!isLocked && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onSelectSubChapter?.(subChapter.id);
          }
        }}
        title={isLocked ? 'Selesaikan sub-bab sebelumnya terlebih dahulu' : isAdvisory ? 'Disarankan menyelesaikan prasyarat terlebih dahulu' : undefined}
        className={cn(
          'w-full flex items-center justify-between px-3 py-2 text-left text-xs transition-all cursor-pointer',
          isActive ? 'bg-primary/10 text-primary font-semibold border-l-2 border-primary' : 'text-muted-foreground hover:text-foreground hover:bg-accent/30',
          isLocked && 'opacity-50 cursor-not-allowed hover:bg-transparent'
        )}
      >
        <div className="flex items-center gap-2 min-w-0 pr-2">
          {isLocked ? (
            <Lock className="size-3.5 text-destructive/70 shrink-0" />
          ) : isCompleted ? (
            <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
          ) : isAdvisory ? (
            <AlertCircle className="size-3.5 text-amber-500 shrink-0" />
          ) : isActive ? (
            <BookOpen className="size-3.5 text-primary shrink-0 animate-pulse" />
          ) : (
            <PlayCircle className="size-3.5 text-muted-foreground/70 shrink-0" />
          )}
          <span className="truncate">{subChapter.title}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isLocked ? (
            <span className="text-[10px] text-destructive shrink-0 font-medium">Terkunci</span>
          ) : isCompleted ? (
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 shrink-0 font-medium">Selesai</span>
          ) : isAdvisory ? (
            <span className="text-[10px] text-amber-600 dark:text-amber-400 shrink-0 font-medium">Anjuran</span>
          ) : null}
          {hasSubUnits && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleSubChapter(subChapter.id, isActive);
              }}
              className="size-4 flex items-center justify-center text-muted-foreground hover:text-foreground rounded cursor-pointer"
              aria-label={isSubExpanded ? 'Ciutkan unit' : 'Buka unit'}
            >
              {isSubExpanded ? <ChevronDown className="size-3" /> : <ChevronRight className="size-3" />}
            </button>
          )}
        </div>
      </div>

      {isSubExpanded && (
        <CurriculumSubUnitList
          subChapter={subChapter}
          completedMaterialsSet={completedMaterialsSet}
          exerciseScores={exerciseScores}
          quizScores={quizScores}
          activeMaterialId={activeMaterialId}
          onSelectMaterial={onSelectMaterial}
          passingGrade={passingGrade}
          isLocked={isLocked}
        />
      )}
    </div>
  );
}

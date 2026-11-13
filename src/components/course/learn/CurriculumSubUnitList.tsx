'use client';

import * as React from 'react';
import { FileText, CheckCircle2, Sparkles, Award, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CourseSubChapter } from '@/lib/types';

export interface CurriculumSubUnitListProps {
  subChapter: CourseSubChapter;
  completedMaterialsSet: Set<string>;
  exerciseScores: Record<string, number>;
  quizScores: Record<string, number>;
  activeMaterialId?: string | null;
  onSelectMaterial?: (subChapterId: string, materialId: string) => void;
  passingGrade?: number;
  isLocked?: boolean;
}

export function CurriculumSubUnitList({
  subChapter,
  completedMaterialsSet,
  exerciseScores,
  quizScores,
  activeMaterialId,
  onSelectMaterial,
  passingGrade = 70,
  isLocked = false,
}: CurriculumSubUnitListProps) {
  const materials = subChapter.materials || [];
  const exercises = subChapter.exercises || [];
  const quizzes = subChapter.quizzes || [];

  if (materials.length === 0 && exercises.length === 0 && quizzes.length === 0) {
    return null;
  }

  return (
    <div className="ml-5 pl-2.5 my-1 space-y-0.5 border-l border-border/40" data-testid={`sub-unit-list-${subChapter.id}`}>
      {/* Materials List */}
      {materials.map((mat) => {
        const isCompleted = completedMaterialsSet.has(mat.id);
        const isActiveMat = activeMaterialId === mat.id;
        return (
          <button
            key={mat.id}
            type="button"
            disabled={isLocked}
            onClick={() => !isLocked && onSelectMaterial?.(subChapter.id, mat.id)}
            data-testid={`material-item-${mat.id}`}
            className={cn(
              'w-full flex items-center justify-between px-2 py-1.5 rounded-md text-left text-xs transition-colors',
              isLocked
                ? 'opacity-60 cursor-not-allowed text-muted-foreground'
                : isActiveMat
                ? 'bg-primary/15 text-primary font-medium cursor-pointer'
                : 'text-muted-foreground hover:text-foreground hover:bg-accent/40 cursor-pointer group/mat'
            )}
            title={isLocked ? 'Sub-bab ini masih terkunci. Selesaikan modul sebelumnya terlebih dahulu.' : mat.title}
          >
            <div className="flex items-center gap-2 min-w-0 pr-1.5">
              {isLocked ? (
                <Lock className="size-3.5 text-muted-foreground/70 shrink-0" />
              ) : (
                <FileText
                  className={cn(
                    'size-3.5 shrink-0',
                    isActiveMat ? 'text-primary' : 'text-muted-foreground/70 group-hover/mat:text-foreground'
                  )}
                />
              )}
              <span className="truncate">{mat.title}</span>
            </div>
            {isLocked ? (
              <Lock className="size-3 text-muted-foreground/50 shrink-0" data-testid={`locked-${mat.id}`} />
            ) : isCompleted ? (
              <CheckCircle2 className="size-3 text-emerald-500 shrink-0" data-testid={`completed-${mat.id}`} />
            ) : null}
          </button>
        );
      })}

      {/* Exercises */}
      {exercises.map((ex) => {
        const score = exerciseScores[ex.id];
        const hasScore = score !== undefined;
        return (
          <div
            key={ex.id}
            data-testid={`exercise-item-${ex.id}`}
            className={cn(
              'w-full flex items-center justify-between px-2 py-1 rounded-md text-xs text-muted-foreground',
              isLocked && 'opacity-60'
            )}
            title={isLocked ? 'Sub-bab ini masih terkunci' : ex.title}
          >
            <div className="flex items-center gap-2 min-w-0 pr-1.5">
              <Sparkles className="size-3.5 text-amber-500/80 shrink-0" />
              <span className="truncate">{ex.title || 'Latihan Mandiri'}</span>
            </div>
            {hasScore && (
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-foreground shrink-0 font-medium">
                {score}
              </span>
            )}
          </div>
        );
      })}

      {/* Quizzes */}
      {quizzes.map((quiz) => {
        const score = quizScores[quiz.id];
        const hasScore = score !== undefined;
        const isPassed = hasScore && score >= (quiz.passing_score ?? passingGrade);
        return (
          <div
            key={quiz.id}
            data-testid={`quiz-item-${quiz.id}`}
            className={cn(
              'w-full flex items-center justify-between px-2 py-1 rounded-md text-xs text-muted-foreground',
              isLocked && 'opacity-60'
            )}
            title={isLocked ? 'Sub-bab ini masih terkunci' : quiz.title}
          >
            <div className="flex items-center gap-2 min-w-0 pr-1.5">
              <Award className="size-3.5 text-primary/80 shrink-0" />
              <span className="truncate">{quiz.title || 'Kuis Uji'}</span>
            </div>
            {hasScore && (
              <span
                className={cn(
                  'text-[10px] font-mono px-1.5 py-0.5 rounded shrink-0 font-medium',
                  isPassed
                    ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'bg-muted text-muted-foreground'
                )}
              >
                {score}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}

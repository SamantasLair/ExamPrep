'use client';

import React from 'react';
import { cn } from '@/lib/utils';
import type { CourseMaterial, CourseExercise, CourseQuiz } from '@/lib/types';

interface LearnUnitPillsProps {
  layoutMode: 'focus' | 'split';
  activeTab: 'theory' | 'practice';
  practiceMode: 'openbook' | 'quiz';
  materials: CourseMaterial[];
  currentPracticeList: (CourseExercise | CourseQuiz)[];
  safeMaterialIndex: number;
  safePracticeIndex: number;
  onSelectMaterialIndex: (idx: number) => void;
  onSelectPracticeIndex: (idx: number) => void;
}

export function LearnUnitPills({
  layoutMode,
  activeTab,
  practiceMode,
  materials,
  currentPracticeList,
  safeMaterialIndex,
  safePracticeIndex,
  onSelectMaterialIndex,
  onSelectPracticeIndex,
}: LearnUnitPillsProps) {
  if (layoutMode !== 'focus') return null;

  if (activeTab === 'theory' && materials.length > 1) {
    return (
      <div className="hidden md:flex items-center bg-muted/40 border border-border/60 rounded-xl p-0.5 gap-0.5 text-xs">
        {materials.map((mat, idx) => (
          <button
            key={mat.id || idx}
            type="button"
            onClick={() => onSelectMaterialIndex(idx)}
            className={cn(
              'h-6.5 px-2.5 rounded-lg font-medium transition-all cursor-pointer truncate max-w-[130px]',
              safeMaterialIndex === idx
                ? 'bg-background text-foreground shadow-2xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
            title={mat.title}
          >
            Unit {idx + 1}
          </button>
        ))}
      </div>
    );
  }

  if (activeTab === 'practice' && currentPracticeList.length > 1) {
    return (
      <div className="hidden md:flex items-center bg-muted/40 border border-border/60 rounded-xl p-0.5 gap-0.5 text-xs">
        {currentPracticeList.map((unit, idx) => (
          <button
            key={unit.id || idx}
            type="button"
            onClick={() => onSelectPracticeIndex(idx)}
            className={cn(
              'h-6.5 px-2.5 rounded-lg font-medium transition-all cursor-pointer truncate max-w-[130px]',
              safePracticeIndex === idx
                ? 'bg-background text-foreground shadow-2xs font-semibold'
                : 'text-muted-foreground hover:text-foreground'
            )}
            title={unit.title}
          >
            {practiceMode === 'openbook' ? `Latihan ${idx + 1}` : `Kuis ${idx + 1}`}
          </button>
        ))}
      </div>
    );
  }

  return null;
}

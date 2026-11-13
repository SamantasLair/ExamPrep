'use client';

import React from 'react';
import { CurriculumTreeSidebar } from '@/components/course/CurriculumTreeSidebar';
import type { Course, CourseMaterial, UserCourseProgress } from '@/lib/types';

interface LearnSidebarDrawerProps {
  isOpen: boolean;
  course: Course;
  progress: UserCourseProgress | null;
  subChapterId: string;
  activeMaterialId?: string;
  materials: CourseMaterial[];
  onSelectSubChapter: (id: string) => void;
  onSelectMaterialIndex: (idx: number) => void;
  onSelectTab: (tab: 'theory' | 'practice') => void;
}

export function LearnSidebarDrawer({
  isOpen,
  course,
  progress,
  subChapterId,
  activeMaterialId,
  materials,
  onSelectSubChapter,
  onSelectMaterialIndex,
  onSelectTab,
}: LearnSidebarDrawerProps) {
  if (!isOpen) return null;

  return (
    <div className="shrink-0 h-full border-r border-border/80 z-20 bg-background">
      <CurriculumTreeSidebar
        categories={course.categories || []}
        course={course}
        progress={progress}
        activeSubChapterId={subChapterId}
        onSelectSubChapter={onSelectSubChapter}
        activeMaterialId={activeMaterialId}
        onSelectMaterial={(subId, matId) => {
          if (subId !== subChapterId) {
            onSelectSubChapter(subId);
          } else {
            const idx = materials.findIndex((m) => m.id === matId);
            if (idx !== -1) {
              onSelectMaterialIndex(idx);
              onSelectTab('theory');
            }
          }
        }}
        isCollapsedDefault={false}
        className="h-full"
      />
    </div>
  );
}

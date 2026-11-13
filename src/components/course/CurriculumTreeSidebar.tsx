'use client';

import * as React from 'react';
import { useState, useMemo } from 'react';
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  PanelLeftClose,
  PanelLeft,
  GraduationCap
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Course, CourseCategory, UserCourseProgress } from '@/lib/types';
import { CurriculumSubChapterItem } from './parts/CurriculumSubChapterItem';
import { isSubChapterFullyCompleted, useCurriculumTreeStatus } from './parts/curriculumTreeUtils';

export { isSubChapterFullyCompleted };

export interface CurriculumTreeSidebarProps {
  categories: CourseCategory[];
  course?: Course | null;
  progress?: UserCourseProgress | null;
  activeSubChapterId?: string | null;
  onSelectSubChapter?: (subChapterId: string) => void;
  activeMaterialId?: string | null;
  onSelectMaterial?: (subChapterId: string, materialId: string) => void;
  className?: string;
  isCollapsedDefault?: boolean;
}

export function CurriculumTreeSidebar({
  categories,
  course,
  progress,
  activeSubChapterId,
  onSelectSubChapter,
  activeMaterialId,
  onSelectMaterial,
  className,
  isCollapsedDefault = false,
}: CurriculumTreeSidebarProps) {
  const [isCollapsed, setIsCollapsed] = useState(isCollapsedDefault);
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    for (const cat of categories) {
      for (const chap of cat.chapters || []) {
        initial[chap.id] = true;
      }
    }
    return initial;
  });
  const [expandedSubChapters, setExpandedSubChapters] = useState<Record<string, boolean>>({});

  const toggleChapter = (chapterId: string) => {
    setExpandedChapters(prev => ({ ...prev, [chapterId]: !prev[chapterId] }));
  };

  const toggleSubChapter = (subChapterId: string, defaultExpanded: boolean) => {
    setExpandedSubChapters(prev => ({
      ...prev,
      [subChapterId]: prev[subChapterId] !== undefined ? !prev[subChapterId] : !defaultExpanded
    }));
  };

  const completedMaterialsSet = useMemo(() => new Set(progress?.completed_materials || []), [progress?.completed_materials]);
  const exerciseScores = useMemo(() => progress?.exercise_scores || {}, [progress?.exercise_scores]);
  const quizScores = useMemo(() => progress?.quiz_scores || {}, [progress?.quiz_scores]);

  const { subChapterStatusMap, passingGrade } = useCurriculumTreeStatus(
    categories,
    course,
    activeSubChapterId,
    completedMaterialsSet,
    exerciseScores,
    quizScores
  );

  if (isCollapsed) {
    return (
      <aside className={cn('w-14 h-full flex flex-col items-center py-3 border-r bg-card/60 backdrop-blur-md shrink-0 select-none transition-all duration-300', className)} data-testid="curriculum-tree-sidebar-dock">
        <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(false)} className="size-9 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground mb-4" title="Buka Navigasi Kurikulum" aria-label="Buka Navigasi Kurikulum">
          <PanelLeft className="size-4" />
        </Button>
        <div className="w-8 h-[1px] bg-border/60 mb-4" />
        <div className="flex-1 w-full overflow-y-auto overflow-x-hidden flex flex-col items-center gap-2 py-1 px-1">
          {categories.flatMap(cat => cat.chapters || []).map((chapter, idx) => (
            <div key={chapter.id} className="size-9 rounded-lg flex items-center justify-center bg-muted/40 hover:bg-muted text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer transition-colors" title={chapter.title} onClick={() => setIsCollapsed(false)}>
              {idx + 1}
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className={cn('w-80 h-full flex flex-col border-r bg-card/60 backdrop-blur-md shrink-0 select-none transition-all duration-300', className)} data-testid="curriculum-tree-sidebar">
      <div className="h-14 px-4 flex items-center justify-between border-b border-border/60">
        <div className="flex items-center gap-2 min-w-0">
          <GraduationCap className="size-5 text-primary shrink-0" />
          <h2 className="font-semibold text-sm tracking-tight truncate">Struktur Kurikulum</h2>
        </div>
        <Button variant="ghost" size="icon" onClick={() => setIsCollapsed(true)} className="size-8 rounded-lg hover:bg-accent text-muted-foreground hover:text-foreground" title="Ciutkan ke Dock Rail" aria-label="Ciutkan ke Dock Rail">
          <PanelLeftClose className="size-4" />
        </Button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {categories.length === 0 ? (
          <div className="py-8 text-center text-xs text-muted-foreground">Tidak ada materi kurikulum tersedia.</div>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="space-y-1.5">
              <div className="flex items-center gap-1.5 px-2 py-1 text-xs font-bold text-muted-foreground uppercase tracking-wider">
                <Folder className="size-3.5 text-primary/70 shrink-0" />
                <span className="truncate">{category.title}</span>
              </div>
              <div className="space-y-1 pl-1">
                {(category.chapters || []).map((chapter) => {
                  const isExpanded = !!expandedChapters[chapter.id];
                  const subChapters = chapter.subchapters || [];
                  return (
                    <div key={chapter.id} className="rounded-lg overflow-hidden border border-border/30 bg-background/50">
                      <button type="button" onClick={() => toggleChapter(chapter.id)} className="w-full flex items-center justify-between px-2.5 py-2 hover:bg-accent/40 text-left transition-colors cursor-pointer group">
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          {isExpanded ? <FolderOpen className="size-4 text-amber-500/80 shrink-0 group-hover:text-amber-500" /> : <Folder className="size-4 text-muted-foreground shrink-0 group-hover:text-foreground" />}
                          <span className="text-xs font-medium text-foreground truncate">{chapter.title}</span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <Badge variant="secondary" className="text-[10px] px-1.5 py-0 h-4">{subChapters.length}</Badge>
                          {isExpanded ? <ChevronDown className="size-3.5 text-muted-foreground" /> : <ChevronRight className="size-3.5 text-muted-foreground" />}
                        </div>
                      </button>

                      {isExpanded && subChapters.length > 0 && (
                        <div className="border-t border-border/20 divide-y divide-border/10 bg-muted/20">
                          {subChapters.map((subChapter) => {
                            const status = subChapterStatusMap.get(subChapter.id) || { isLocked: false, isCompleted: false, isAdvisory: false, isActive: false };
                            return (
                              <CurriculumSubChapterItem
                                key={subChapter.id}
                                subChapter={subChapter}
                                status={status}
                                isSubExpanded={expandedSubChapters[subChapter.id] ?? status.isActive}
                                onToggleSubChapter={toggleSubChapter}
                                onSelectSubChapter={onSelectSubChapter}
                                completedMaterialsSet={completedMaterialsSet}
                                exerciseScores={exerciseScores}
                                quizScores={quizScores}
                                activeMaterialId={activeMaterialId}
                                onSelectMaterial={onSelectMaterial}
                                passingGrade={passingGrade}
                              />
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

'use client';

import React, { useState, useEffect, useRef } from 'react';
import { animate, stagger } from 'animejs';
import { Folder, Layers, ChevronRight, ChevronDown, BookOpen } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { Course, UserCourseProgress } from '@/lib/types';
import {
  useSyllabusMetrics,
  SyllabusHeroBanner,
  SyllabusCelebrationCard,
  SyllabusMetricsBar,
  SyllabusChapterItem,
  toRoman,
} from './syllabus';

export interface CourseSyllabusProps {
  course: Course;
  progress?: UserCourseProgress | null;
  className?: string;
}

export function CourseSyllabus({ course, progress, className }: CourseSyllabusProps) {
  const {
    activeSubChapterId,
    isAllCompleted,
    syllabusMetrics,
    subChapterLockMap,
    getSubChapterStatus,
  } = useSyllabusMetrics(course, progress);

  const [expandedCategories, setExpandedCategories] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    (course.categories || []).forEach((cat) => {
      init[cat.id] = true;
    });
    return init;
  });

  const toggleCategory = (catId: string) => {
    setExpandedCategories((prev) => ({ ...prev, [catId]: !prev[catId] }));
  };

  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const elements = containerRef.current.querySelectorAll('.animate-stagger-item');
    if (elements.length === 0) return;

    const prefersReduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (prefersReduced) return;

    const anim = animate(elements, {
      opacity: [0, 1],
      translateY: [16, 0],
      scale: [0.97, 1],
      delay: stagger(65, { start: 50 }),
      ease: 'outBack(1.3)',
      duration: 550,
    });

    return () => {
      anim.pause();
      anim.revert();
    };
  }, []);

  return (
    <div ref={containerRef} className={cn('space-y-6', className)}>
      <Card className="animate-stagger-item rounded-2xl border border-border/70 bg-card overflow-hidden shadow-2xs">
        <SyllabusHeroBanner
          course={course}
          activeSubChapterId={activeSubChapterId}
          isAllCompleted={isAllCompleted}
        />
        <SyllabusMetricsBar metrics={syllabusMetrics} />
      </Card>

      {isAllCompleted && <SyllabusCelebrationCard course={course} />}

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-primary" />
            <h2 className="text-base font-semibold tracking-tight text-foreground">
              Kurikulum Pembelajaran Berjenjang
            </h2>
          </div>
          <span className="text-xs text-muted-foreground">
            {course.categories?.length || 0} Kategori Keilmuan
          </span>
        </div>

        {!course.categories || course.categories.length === 0 ? (
          <Card className="p-8 text-center rounded-xl border border-dashed text-muted-foreground text-xs space-y-2">
            <BookOpen className="w-6 h-6 mx-auto text-muted-foreground/60" />
            <p>Silabus materi sedang dalam proses kurasi oleh tim kurikulum.</p>
          </Card>
        ) : (
          <div className="space-y-4">
            {course.categories.map((category, catIdx) => {
              const isCategoryExpanded = !!expandedCategories[category.id];

              return (
                <div
                  key={category.id}
                  className="animate-stagger-item rounded-xl border border-primary/20 bg-linear-to-r from-primary/[0.04] via-background to-background backdrop-blur-xs overflow-hidden shadow-2xs transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleCategory(category.id)}
                    className="w-full flex items-center justify-between p-4 hover:bg-primary/[0.06] transition-colors text-left cursor-pointer select-none"
                  >
                    <div className="flex items-center gap-3 min-w-0 pr-3">
                      <div className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/25 flex items-center justify-center text-primary shrink-0 shadow-2xs">
                        <Folder className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono font-bold text-primary tracking-wider uppercase bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                            KATEGORI {toRoman(catIdx + 1)}
                          </span>
                          <span className="text-xs text-muted-foreground/40">•</span>
                          <span className="text-xs text-muted-foreground">
                            {category.chapters?.length || 0} Bab
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-foreground tracking-tight truncate mt-1">
                          {category.title}
                        </h3>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {isCategoryExpanded ? (
                        <ChevronDown className="w-4 h-4 text-muted-foreground" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                    </div>
                  </button>

                  {isCategoryExpanded && (
                    <div className="border-t border-border/40 divide-y divide-border/30 bg-muted/15 p-2 sm:p-3 space-y-2.5">
                      {(category.chapters || []).map((chapter, chapIdx) => (
                        <SyllabusChapterItem
                          key={chapter.id}
                          chapter={chapter}
                          chapIdx={chapIdx}
                          courseId={course.id}
                          activeSubChapterId={activeSubChapterId}
                          subChapterLockMap={subChapterLockMap}
                          getSubChapterStatus={getSubChapterStatus}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

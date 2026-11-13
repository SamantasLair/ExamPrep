'use client';

import React from 'react';
import type { StudentRow, CourseEnrollment } from '@/lib/types';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { BookOpen, Clock, Plus, Trash2 } from 'lucide-react';

interface StudentRosterCardProps {
  student: StudentRow;
  enrollments: CourseEnrollment[];
  unassigningKey: string | null;
  onOpenAssign: (student: StudentRow) => void;
  onUnassign: (courseId: string, studentId: string) => void;
}

export function StudentRosterCard({
  student,
  enrollments,
  unassigningKey,
  onOpenAssign,
  onUnassign,
}: StudentRosterCardProps) {
  const stuEnrolls = enrollments.filter((e) => e.user_id === student.id);

  return (
    <div className="group relative flex flex-col p-4 rounded-xl border border-border/60 bg-card hover:border-primary/50 hover:shadow-md transition-all">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 border border-primary/20 flex items-center justify-center text-lg font-semibold text-primary shadow-xs shrink-0">
          {student.name ? student.name.charAt(0).toUpperCase() : student.id.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0 flex-1">
          <h4 className="font-semibold text-sm truncate text-foreground" title={student.name || student.id}>
            {student.name || student.id}
          </h4>
          <span className="text-xs text-muted-foreground font-mono px-2 py-0.5 bg-muted/50 rounded-lg border border-border/60 inline-block mt-0.5">
            {student.id}
          </span>
        </div>
      </div>
      <div className="mt-1 pt-3 border-t border-border/50 flex-1 space-y-2">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
          <span className="flex items-center gap-1">
            <BookOpen className="w-3.5 h-3.5 text-primary" /> Roster Kursus ({stuEnrolls.length})
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpenAssign(student)}
            className="h-6 px-2 text-xs text-primary hover:bg-primary/10 rounded-lg gap-1"
          >
            <Plus className="w-3 h-3" /> Tugaskan
          </Button>
        </div>
        {stuEnrolls.length === 0 ? (
          <p className="text-xs text-muted-foreground/70 italic py-1">Belum ada kursus ditugaskan.</p>
        ) : (
          <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
            {stuEnrolls.map((en) => {
              const course = INITIAL_COURSES.find((c) => c.id === en.course_id);
              const isMandatory = en.policy === 'mandatory';
              const pct = en.progress_pct ?? 0;
              const isUnassigning = unassigningKey === `${en.course_id}-${student.id}`;
              return (
                <div key={en.id} className="p-2 rounded-lg bg-muted/30 border border-border/40 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-medium text-foreground truncate">{course?.title || en.course_id}</span>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant={isMandatory ? 'default' : 'secondary'} className="text-[10px] px-1.5 py-0 h-4">
                        {isMandatory ? 'Wajib' : 'Pilihan'}
                      </Badge>
                      <Button
                        size="icon"
                        variant="ghost"
                        disabled={isUnassigning}
                        onClick={() => onUnassign(en.course_id, student.id)}
                        className="h-5 w-5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors"
                        title="Batalkan Penugasan"
                        aria-label="Batalkan Penugasan"
                      >
                        <Trash2 className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>Progres: {pct}%</span>
                    {en.due_date && (
                      <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                        <Clock className="w-3 h-3" />{' '}
                        {new Date(en.due_date).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })}
                      </span>
                    )}
                  </div>
                  <Progress value={pct} className="h-1 bg-muted" />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

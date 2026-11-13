'use client';

import React from 'react';
import { ChevronRight, ChevronDown, FileText, Sparkles, Award, Pencil, Trash2 } from 'lucide-react';
import type { CourseSubChapter, CourseMaterial, CourseExercise, CourseQuiz } from '@/lib/types';
import type { CourseActiveNode } from '@/viewmodels/admin/useAdminCourses';

export interface TreeNodeAction {
  icon: React.ReactNode;
  label: string;
  onClick: (e: React.MouseEvent) => void;
  variant?: 'default' | 'destructive' | 'primary';
}

export interface CurriculumTreeNodeProps {
  id: string;
  type: string;
  title: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  subtitle?: React.ReactNode;
  level: number;
  isSelected: boolean;
  isOpen?: boolean;
  hasChildren?: boolean;
  onToggle?: (e: React.MouseEvent) => void;
  onSelect: () => void;
  actions?: TreeNodeAction[];
}

export const CurriculumTreeNode: React.FC<CurriculumTreeNodeProps> = ({
  title, icon, badge, subtitle, level, isSelected, isOpen,
  hasChildren, onToggle, onSelect, actions = [],
}) => {
  return (
    <div
      onClick={onSelect}
      style={{ paddingLeft: `${level * 12 + 6}px` }}
      className={`group flex items-center justify-between py-1 px-1.5 rounded-lg cursor-pointer text-xs transition-colors ${
        isSelected
          ? 'bg-primary/10 text-primary font-medium ring-1 ring-primary/30'
          : 'text-foreground hover:bg-accent/60'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {hasChildren ? (
          <button
            type="button"
            onClick={onToggle}
            className="p-0.5 rounded hover:bg-accent text-muted-foreground transition-colors shrink-0"
            aria-label={isOpen ? 'Tutup' : 'Buka'}
          >
            {isOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>
        ) : (
          <span className="w-4 shrink-0" />
        )}
        <span className="text-muted-foreground shrink-0">{icon}</span>
        <span className="truncate">{title || 'Tanpa Judul'}</span>
        {subtitle && <span className="shrink-0">{subtitle}</span>}
      </div>

      <div className="flex items-center gap-0.5 ml-1.5 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
        {badge && (
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-muted text-muted-foreground border border-border mr-0.5">
            {badge}
          </span>
        )}
        {actions.map((act, idx) => (
          <button
            key={idx}
            type="button"
            title={act.label}
            aria-label={act.label}
            onClick={(e) => {
              e.stopPropagation();
              act.onClick(e);
            }}
            className={`p-1 rounded transition-colors ${
              act.variant === 'destructive'
                ? 'hover:bg-destructive/10 text-muted-foreground hover:text-destructive'
                : act.variant === 'primary'
                ? 'hover:bg-primary/10 text-muted-foreground hover:text-primary'
                : 'hover:bg-accent text-muted-foreground hover:text-foreground'
            }`}
          >
            {act.icon}
          </button>
        ))}
      </div>
    </div>
  );
};

export interface CurriculumUnitListProps {
  subChapter: CourseSubChapter;
  isSel: (type: string, id: string) => boolean;
  onSelectNode: (node: CourseActiveNode) => void;
  onOpenMaterialModal?: (subChapterId: string, material?: CourseMaterial) => void;
  onOpenExerciseModal?: (subChapterId: string, exercise?: CourseExercise) => void;
  onOpenQuizModal?: (subChapterId: string, quiz?: CourseQuiz) => void;
  onDelete: (type: string, id: string, title: string, count?: number) => void;
}

export const CurriculumUnitList: React.FC<CurriculumUnitListProps> = ({
  subChapter, isSel, onSelectNode, onOpenMaterialModal, onOpenExerciseModal, onOpenQuizModal, onDelete,
}) => (
  <div className="space-y-0.5">
    {subChapter.materials?.map((mat) => (
      <CurriculumTreeNode
        key={mat.id} id={mat.id} type="material" title={mat.title} level={3}
        isSelected={isSel('material', mat.id)} onSelect={() => onSelectNode({ type: 'material', id: mat.id })}
        icon={<FileText className="w-3.5 h-3.5 text-muted-foreground" />}
        actions={[
          { icon: <Pencil className="w-3 h-3" />, label: 'Edit Materi', onClick: () => onOpenMaterialModal?.(subChapter.id, mat) },
          { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Materi', variant: 'destructive', onClick: () => onDelete('material', mat.id, mat.title, 0) },
        ]}
      />
    ))}
    {subChapter.exercises?.map((ex) => (
      <CurriculumTreeNode
        key={ex.id} id={ex.id} type="exercise" title={ex.title} level={3}
        isSelected={isSel('exercise', ex.id)} onSelect={() => onSelectNode({ type: 'exercise', id: ex.id })}
        icon={<Sparkles className="w-3.5 h-3.5 text-amber-500" />}
        actions={[
          { icon: <Pencil className="w-3 h-3" />, label: 'Edit Latihan', onClick: () => onOpenExerciseModal?.(subChapter.id, ex) },
          { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Latihan', variant: 'destructive', onClick: () => onDelete('exercise', ex.id, ex.title, 0) },
        ]}
      />
    ))}
    {subChapter.quizzes?.map((qz) => (
      <CurriculumTreeNode
        key={qz.id} id={qz.id} type="quiz" title={qz.title} level={3}
        isSelected={isSel('quiz', qz.id)} onSelect={() => onSelectNode({ type: 'quiz', id: qz.id })}
        icon={<Award className="w-3.5 h-3.5 text-rose-500" />}
        subtitle={<span className="text-[9px] px-1 py-0.5 rounded bg-muted text-muted-foreground border border-border">KKM {qz.passing_score ?? 75}%</span>}
        actions={[
          { icon: <Pencil className="w-3 h-3" />, label: 'Edit Kuis', onClick: () => onOpenQuizModal?.(subChapter.id, qz) },
          { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Kuis', variant: 'destructive', onClick: () => onDelete('quiz', qz.id, qz.title, 0) },
        ]}
      />
    ))}
  </div>
);

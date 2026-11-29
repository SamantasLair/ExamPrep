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
          ? 'bg-[#E6F2EC] text-[#1F5138] font-medium ring-1 ring-[#23533B]/30'
          : 'text-foreground hover:bg-[#F1EFEA]'
      }`}
    >
      <div className="flex items-center gap-1.5 min-w-0 flex-1">
        {hasChildren ? (
          <button
            type="button"
            onClick={onToggle}
            className="p-0.5 rounded hover:bg-[#E6E4DD]/40 text-muted-foreground transition-colors shrink-0"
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

      <div className="flex items-center gap-0.5 ml-1.5 shrink-0">
        {badge && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-600 border border-[#E6E4DD]">
            {badge}
          </span>
        )}
        <div className={`flex items-center gap-0.5 transition-opacity duration-150 ${isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus-within:opacity-100'}`}>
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
              className={`p-1 rounded-md transition-colors ${
                act.variant === 'destructive'
                  ? 'hover:bg-destructive/10 text-muted-foreground hover:text-destructive'
                  : act.variant === 'primary'
                  ? 'hover:bg-[#E6F2EC] text-[#1F5138]'
                  : 'hover:bg-[#E6E4DD]/40 text-muted-foreground hover:text-foreground'
              }`}
            >
              {act.icon}
            </button>
          ))}
        </div>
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
        icon={<FileText className="w-3.5 h-3.5 text-zinc-500" />}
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
        icon={<Sparkles className="w-3.5 h-3.5 text-zinc-600" />}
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
        icon={<Award className="w-3.5 h-3.5 text-zinc-600" />}
        subtitle={<span className="text-[9px] px-1 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-600 border border-[#E6E4DD]">KKM {qz.passing_score ?? 75}%</span>}
        actions={[
          { icon: <Pencil className="w-3 h-3" />, label: 'Edit Kuis', onClick: () => onOpenQuizModal?.(subChapter.id, qz) },
          { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Kuis', variant: 'destructive', onClick: () => onDelete('quiz', qz.id, qz.title, 0) },
        ]}
      />
    ))}
  </div>
);

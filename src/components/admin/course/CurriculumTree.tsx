'use client';

import React, { useState, useMemo } from 'react';
import type { Course, CourseCategory, CourseChapter, CourseSubChapter, CourseMaterial, CourseExercise, CourseQuiz } from '@/lib/types';
import type { CourseActiveNode } from '@/viewmodels/admin/useAdminCourses';
import { Folder, BookOpen, Layers, FileText, Sparkles, Award, Plus, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CurriculumTreeNode, CurriculumUnitList } from './CurriculumTreeNode';

export interface CurriculumTreeProps {
  course: Course; activeNode: CourseActiveNode | null; onSelectNode: (node: CourseActiveNode) => void;
  onOpenCategoryModal?: (category?: CourseCategory) => void;
  onOpenChapterModal?: (categoryId: string, chapter?: CourseChapter) => void;
  onOpenSubChapterModal?: (chapterId: string, subChapter?: CourseSubChapter) => void;
  onOpenMaterialModal?: (subChapterId: string, material?: CourseMaterial) => void;
  onOpenExerciseModal?: (subChapterId: string, exercise?: CourseExercise) => void;
  onOpenQuizModal?: (subChapterId: string, quiz?: CourseQuiz) => void;
  onOpenDeleteModal?: (type: string, id: string, title: string, childrenCount?: number) => void;
  onAddNode?: (parentType: string, parentId: string, nodeType: string) => void;
  onDeleteNode?: (type: string, id: string) => void;
}

function getInitialExpandedState(course: Course): Record<string, boolean> {
  const state: Record<string, boolean> = {};
  course.categories?.forEach(cat => {
    state[cat.id] = true;
    cat.chapters?.forEach(chap => {
      state[chap.id] = true;
      chap.subchapters?.forEach(sub => { state[sub.id] = true; });
    });
  });
  return state;
}

export const CurriculumTree: React.FC<CurriculumTreeProps> = ({
  course, activeNode, onSelectNode, onOpenCategoryModal, onOpenChapterModal,
  onOpenSubChapterModal, onOpenMaterialModal, onOpenExerciseModal, onOpenQuizModal,
  onOpenDeleteModal, onAddNode, onDeleteNode,
}) => {
  const [expanded, setExpanded] = useState<Record<string, boolean>>(() => getInitialExpandedState(course));
  const [prevCourseId, setPrevCourseId] = useState(course.id);
  if (course.id !== prevCourseId) {
    setPrevCourseId(course.id);
    setExpanded(getInitialExpandedState(course));
  }

  const allIds = useMemo(() => {
    const ids: string[] = [];
    course.categories?.forEach(c => { ids.push(c.id); c.chapters?.forEach(ch => { ids.push(ch.id); ch.subchapters?.forEach(s => ids.push(s.id)); }); });
    return ids;
  }, [course]);

  const areAllExpanded = allIds.length > 0 && allIds.every(id => !!expanded[id]);
  const toggleAll = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (areAllExpanded) return setExpanded({});
    const next: Record<string, boolean> = {};
    allIds.forEach(id => { next[id] = true; });
    setExpanded(next);
  };

  const toggle = (id: string, e: React.MouseEvent) => { e.stopPropagation(); setExpanded(prev => ({ ...prev, [id]: !prev[id] })); };
  const isSel = (t: string, id: string) => activeNode?.type === t && activeNode?.id === id;
  const handleDelete = (t: string, id: string, title: string, count = 0) => onOpenDeleteModal ? onOpenDeleteModal(t, id, title, count) : onDeleteNode?.(t, id);
  const handleAddCat = () => onOpenCategoryModal ? onOpenCategoryModal() : onAddNode?.('course', course.id, 'category');

  return (
    <div className="w-full space-y-1 select-none font-sans text-xs">
      <div
        onClick={() => onSelectNode({ type: 'course', id: course.id })}
        className={`flex items-center justify-between gap-2 p-2 rounded-lg border transition-colors cursor-pointer ${
          isSel('course', course.id) ? 'bg-[#E6F2EC] border-[#23533B]/40 ring-1 ring-[#23533B]/30' : 'bg-[#F8F7F4] border-[#E6E4DD] hover:bg-[#F1EFEA]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <Folder className="w-4 h-4 text-[#23533B] shrink-0" />
          <span className="font-semibold text-xs text-foreground truncate">{course.title || 'Untitled Course'}</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {allIds.length > 0 && (
            <button type="button" onClick={toggleAll} className="text-[11px] text-[#1F5138] hover:underline font-medium px-1.5 py-0.5 rounded-md hover:bg-background transition-colors">
              {areAllExpanded ? 'Tutup Semua' : 'Buka Semua'}
            </button>
          )}
          <Button type="button" variant="outline" size="sm" className="h-7 px-2 text-xs shrink-0 gap-1 rounded-lg border-[#E6E4DD] hover:bg-background" onClick={(e) => { e.stopPropagation(); handleAddCat(); }}>
            <Plus className="w-3.5 h-3.5" /><span>Kategori</span>
          </Button>
        </div>
      </div>

      {(!course.categories || course.categories.length === 0) ? (
        <div className="py-6 px-4 text-center rounded-xl border border-dashed border-[#E6E4DD] bg-card flex flex-col items-center justify-center gap-2">
          <p className="text-xs font-medium text-foreground">Belum ada kategori kurikulum.</p>
          <Button type="button" size="sm" variant="outline" className="gap-1.5 text-xs h-7 rounded-lg border-[#E6E4DD]" onClick={handleAddCat}>
            <Plus className="w-3.5 h-3.5" /><span>Buat Kategori Pertama</span>
          </Button>
        </div>
      ) : (
        <div className="space-y-0.5">
          {course.categories.map((cat) => {
            const catOpen = !!expanded[cat.id];
            return (
              <div key={cat.id} className="space-y-0.5">
                <CurriculumTreeNode id={cat.id} type="category" title={cat.title} level={0}
                  isSelected={isSel('category', cat.id)} isOpen={catOpen} hasChildren={(cat.chapters?.length || 0) > 0}
                  onToggle={(e) => toggle(cat.id, e)} onSelect={() => onSelectNode({ type: 'category', id: cat.id })}
                  icon={<Folder className="w-3.5 h-3.5 text-[#23533B]" />} badge={`${cat.chapters?.length || 0} Bab`}
                  actions={[
                    { icon: <Plus className="w-3.5 h-3.5" />, label: 'Tambah Bab', variant: 'primary', onClick: () => onOpenChapterModal ? onOpenChapterModal(cat.id) : onAddNode?.('category', cat.id, 'chapter') },
                    { icon: <Pencil className="w-3 h-3" />, label: 'Edit Kategori', onClick: () => onOpenCategoryModal?.(cat) },
                    { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Kategori', variant: 'destructive', onClick: () => handleDelete('category', cat.id, cat.title, cat.chapters?.length || 0) },
                  ]}
                />
                {catOpen && cat.chapters?.map((chap) => {
                  const chapOpen = !!expanded[chap.id];
                  return (
                    <div key={chap.id} className="space-y-0.5">
                      <CurriculumTreeNode id={chap.id} type="chapter" title={chap.title} level={1}
                        isSelected={isSel('chapter', chap.id)} isOpen={chapOpen} hasChildren={(chap.subchapters?.length || 0) > 0}
                        onToggle={(e) => toggle(chap.id, e)} onSelect={() => onSelectNode({ type: 'chapter', id: chap.id })}
                        icon={<BookOpen className="w-3.5 h-3.5 text-[#1F5138]" />} badge={`${chap.subchapters?.length || 0} Sub-bab`}
                        actions={[
                          { icon: <Plus className="w-3.5 h-3.5" />, label: 'Tambah Sub-bab', variant: 'primary', onClick: () => onOpenSubChapterModal ? onOpenSubChapterModal(chap.id) : onAddNode?.('chapter', chap.id, 'subchapter') },
                          { icon: <Pencil className="w-3 h-3" />, label: 'Edit Bab', onClick: () => onOpenChapterModal?.(cat.id, chap) },
                          { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Bab', variant: 'destructive', onClick: () => handleDelete('chapter', chap.id, chap.title, chap.subchapters?.length || 0) },
                        ]}
                      />
                      {chapOpen && chap.subchapters?.map((sub) => {
                        const subOpen = !!expanded[sub.id];
                        const uCount = (sub.materials?.length || 0) + (sub.exercises?.length || 0) + (sub.quizzes?.length || 0);
                        return (
                          <div key={sub.id} className="space-y-0.5">
                            <CurriculumTreeNode id={sub.id} type="subchapter" title={sub.title} level={2}
                              isSelected={isSel('subchapter', sub.id)} isOpen={subOpen} hasChildren={uCount > 0}
                              onToggle={(e) => toggle(sub.id, e)} onSelect={() => onSelectNode({ type: 'subchapter', id: sub.id })}
                              icon={<Layers className="w-3.5 h-3.5 text-zinc-600" />} badge={`${uCount} Unit`}
                              actions={[
                                { icon: <span className="flex items-center"><FileText className="w-3 h-3" /><Plus className="w-2 h-2 -ml-0.5 text-[#1F5138]" /></span>, label: 'Tambah Materi', onClick: () => onOpenMaterialModal ? onOpenMaterialModal(sub.id) : onAddNode?.('subchapter', sub.id, 'material') },
                                { icon: <span className="flex items-center"><Sparkles className="w-3 h-3 text-zinc-600" /><Plus className="w-2 h-2 -ml-0.5 text-[#1F5138]" /></span>, label: 'Tambah Latihan', onClick: () => onOpenExerciseModal ? onOpenExerciseModal(sub.id) : onAddNode?.('subchapter', sub.id, 'exercise') },
                                { icon: <span className="flex items-center"><Award className="w-3 h-3 text-zinc-600" /><Plus className="w-2 h-2 -ml-0.5 text-[#1F5138]" /></span>, label: 'Tambah Kuis', onClick: () => onOpenQuizModal ? onOpenQuizModal(sub.id) : onAddNode?.('subchapter', sub.id, 'quiz') },
                                { icon: <Pencil className="w-3 h-3" />, label: 'Edit Sub-bab', onClick: () => onOpenSubChapterModal?.(chap.id, sub) },
                                { icon: <Trash2 className="w-3 h-3" />, label: 'Hapus Sub-bab', variant: 'destructive', onClick: () => handleDelete('subchapter', sub.id, sub.title, uCount) },
                              ]}
                            />
                            {subOpen && <CurriculumUnitList subChapter={sub} isSel={isSel} onSelectNode={onSelectNode} onOpenMaterialModal={onOpenMaterialModal} onOpenExerciseModal={onOpenExerciseModal} onOpenQuizModal={onOpenQuizModal} onDelete={handleDelete} />}
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

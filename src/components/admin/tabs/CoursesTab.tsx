'use client';

import React, { useMemo, useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdminCourses } from '@/viewmodels/admin/useAdminCourses';
import { CurriculumTree } from '@/components/admin/course/CurriculumTree';
import { CourseActiveUnitStage } from '@/components/admin/course/CourseActiveUnitStage';
import { CourseAssignmentModal } from '@/components/admin/course/CourseAssignmentModal';
import { CourseBlueprintModal } from '@/components/admin/course/CourseBlueprintModal';
import { CourseHierarchyModalsHost } from '@/components/admin/course/CourseHierarchyModalsHost';
import { BankSoalPickerModal } from '@/components/admin/modals/BankSoalPickerModal';
import { useCourseHierarchyModals } from '@/components/admin/course/useCourseHierarchyModals';
import { Button } from '@/components/ui/button';
import { EditorialToast } from '@/components/ui/editorial-toast';
import { Plus, Users, Trash2, Layers, Sparkles, ExternalLink, PanelLeftClose } from 'lucide-react';
import type { QuestionRow, CourseExercise, CourseQuiz, Course, CourseCategory } from '@/lib/types';

function getActiveUnitInfo(course: Course | null, node: { type: string; id: string } | null) {
  if (!course || !node || (node.type !== 'exercise' && node.type !== 'quiz')) return null;
  for (const cat of course.categories || []) {
    for (const ch of cat.chapters || []) {
      for (const sub of ch.subchapters || []) {
        const target = node.type === 'exercise'
          ? sub.exercises?.find((x: CourseExercise) => x.id === node.id)
          : sub.quizzes?.find((x: CourseQuiz) => x.id === node.id);
        if (target) return { title: target.title, question_ids: target.question_ids || [] };
      }
    }
  }
  return null;
}

export function CoursesTab() {
  const {
    coursesList, selectedCourseId, msg, clearMsg, activeNode, assignmentModalOpen,
    setAssignmentModalOpen, selectCourse, setActiveNode, saveCourse,
    deleteCourse, createCourse, assignStudentsToCourse,
  } = useAdminCourses();
  const [isBankPickerOpen, setIsBankPickerOpen] = useState(false);
  const [isBlueprintOpen, setIsBlueprintOpen] = useState(false);
  const [treeCollapsed, setTreeCollapsed] = useState(false);

  const currentCourse = useMemo(() => {
    return coursesList.find(c => c.id === selectedCourseId) || coursesList[0] || null;
  }, [coursesList, selectedCourseId]);

  useEffect(() => {
    if (!selectedCourseId && coursesList.length > 0) selectCourse(coursesList[0].id);
  }, [selectedCourseId, coursesList, selectCourse]);

  const stats = useMemo(() => {
    if (!currentCourse) return { catCount: 0, chapCount: 0, subCount: 0 };
    const cats = currentCourse.categories || [];
    const chaps = cats.flatMap(c => c.chapters || []);
    return { catCount: cats.length, chapCount: chaps.length, subCount: chaps.flatMap(ch => ch.subchapters || []).length };
  }, [currentCourse]);

  const hierarchyModals = useCourseHierarchyModals(currentCourse, saveCourse, setActiveNode);
  const activeUnitInfo = getActiveUnitInfo(currentCourse, activeNode);

  const handleSaveNode = (type: string, id: string, data: Record<string, unknown>) => {
    if (!currentCourse) return;
    if (type === 'course') return saveCourse({ ...currentCourse, ...data, id: currentCourse.id });
    const cats = JSON.parse(JSON.stringify(currentCourse.categories || []));
    cats.forEach((cat: CourseCategory) => {
      if (cat.id === id) Object.assign(cat, data);
      cat.chapters?.forEach(ch => {
        if (ch.id === id) Object.assign(ch, data);
        ch.subchapters?.forEach(sub => {
          if (sub.id === id) Object.assign(sub, data);
          [...(sub.materials || []), ...(sub.exercises || []), ...(sub.quizzes || [])].forEach(u => { if (u.id === id) Object.assign(u, data); });
        });
      });
    });
    saveCourse({ ...currentCourse, categories: cats });
  };

  const handleAddQuestionsFromBank = (selectedQuestions: QuestionRow[]) => {
    if (!currentCourse || !activeNode || (activeNode.type !== 'exercise' && activeNode.type !== 'quiz')) return setIsBankPickerOpen(false);
    const newQids = selectedQuestions.map(q => q.id);
    const cats = JSON.parse(JSON.stringify(currentCourse.categories || []));
    cats.forEach((cat: CourseCategory) => cat.chapters?.forEach(ch => ch.subchapters?.forEach(sub => {
      const target = activeNode.type === 'exercise'
        ? sub.exercises?.find((x: CourseExercise) => x.id === activeNode.id)
        : sub.quizzes?.find((x: CourseQuiz) => x.id === activeNode.id);
      if (target) target.question_ids = Array.from(new Set([...(target.question_ids || []), ...newQids]));
    })));
    saveCourse({ ...currentCourse, categories: cats });
    setIsBankPickerOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">Manajemen Kursus &amp; Silabus</h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">({stats.catCount} Kat &bull; {stats.chapCount} Bab &bull; {stats.subCount} Sub)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {coursesList.length > 0 && (
            <select value={selectedCourseId || ''} onChange={e => selectCourse(e.target.value)} className="h-8 px-2.5 rounded-lg border border-[#E6E4DD] bg-background text-xs font-medium text-foreground outline-none focus:ring-1 focus:ring-[#23533B]">
              {coursesList.map(c => <option key={c.id} value={c.id}>{c.title} ({c.level})</option>)}
            </select>
          )}
          <Button size="sm" variant="outline" onClick={createCourse} className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA]"><Plus className="w-3.5 h-3.5" /> Kursus Baru</Button>
          {currentCourse && (
            <>
              <Button size="sm" variant="outline" onClick={() => setIsBlueprintOpen(true)} className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-[#1F5138]"><Sparkles className="w-3.5 h-3.5" /> Impor Blueprint AI</Button>
              <Link href={`/course/${currentCourse.slug || currentCourse.id}`} target="_blank" className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-[#E6E4DD] bg-background text-xs font-medium text-foreground hover:bg-[#F1EFEA] transition-colors" title="Pratinjau silabus"><ExternalLink className="w-3.5 h-3.5" /> Pratinjau</Link>
              <Button size="sm" onClick={() => setAssignmentModalOpen(true)} className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs"><Users className="w-3.5 h-3.5" /> Tugaskan ke Siswa</Button>
              <Button size="sm" variant="ghost" onClick={() => deleteCourse(currentCourse.id)} title="Hapus Kursus" className="h-8 px-2 text-zinc-500 hover:text-destructive hover:bg-destructive/10 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></Button>
            </>
          )}
        </div>
      </div>

      <EditorialToast message={msg} onClear={clearMsg} />

      {currentCourse ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {!treeCollapsed && (
            <div className="lg:col-span-4 bg-card rounded-xl border border-border/60 p-3 max-h-[calc(100vh-220px)] overflow-y-auto">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-border/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                <div className="flex items-center gap-1.5"><Layers className="w-3.5 h-3.5 text-primary" /> Struktur Silabus</div>
                <Button size="xs" variant="ghost" onClick={() => setTreeCollapsed(true)} title="Sembunyikan Silabus" className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"><PanelLeftClose className="w-3.5 h-3.5" /></Button>
              </div>
              <CurriculumTree course={currentCourse} activeNode={activeNode} onSelectNode={setActiveNode} onAddNode={hierarchyModals.openAddModal} onDeleteNode={hierarchyModals.openDeleteModal} />
            </div>
          )}
          <div className={treeCollapsed ? "lg:col-span-12 min-h-[500px]" : "lg:col-span-8 min-h-[500px]"}>
            <CourseActiveUnitStage course={currentCourse} activeNode={activeNode} onSaveNode={handleSaveNode} onOpenBankPicker={() => setIsBankPickerOpen(true)} treeCollapsed={treeCollapsed} onToggleTree={() => setTreeCollapsed(prev => !prev)} />
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-card rounded-xl border border-dashed border-border/60"><p className="text-xs text-muted-foreground">Belum ada kursus. Silakan klik &apos;Kursus Baru&apos; untuk memulai.</p></div>
      )}

      {assignmentModalOpen && currentCourse && (
        <CourseAssignmentModal isOpen={assignmentModalOpen} onClose={() => setAssignmentModalOpen(false)} course={currentCourse} onAssign={(studentIds, dueDate, policy) => assignStudentsToCourse(currentCourse.id, studentIds, dueDate || undefined, policy)} />
      )}
      {isBlueprintOpen && currentCourse && (
        <CourseBlueprintModal isOpen={isBlueprintOpen} onClose={() => setIsBlueprintOpen(false)} course={currentCourse} onApplyBlueprint={(bp: Partial<Course>) => saveCourse({ ...currentCourse, ...bp, id: currentCourse.id, categories: bp.categories || currentCourse.categories || [] })} />
      )}
      {isBankPickerOpen && (
        <BankSoalPickerModal onClose={() => setIsBankPickerOpen(false)} onAddSelected={handleAddQuestionsFromBank} existingIds={activeUnitInfo?.question_ids} contextTitle={activeUnitInfo?.title} />
      )}
      {currentCourse && <CourseHierarchyModalsHost course={currentCourse} modals={hierarchyModals} />}
    </div>
  );
}

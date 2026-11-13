'use client';

import React, { useMemo, useEffect, useState } from 'react';
import { useAdminCourses } from '@/viewmodels/admin/useAdminCourses';
import { CurriculumTree } from '@/components/admin/course/CurriculumTree';
import { CourseActiveUnitStage } from '@/components/admin/course/CourseActiveUnitStage';
import { CourseAssignmentModal } from '@/components/admin/course/CourseAssignmentModal';
import { BankSoalPickerModal } from '@/components/admin/modals/BankSoalPickerModal';
import { useCourseHierarchyModals } from '@/components/admin/course/useCourseHierarchyModals';
import {
  CourseCategoryModal, CourseChapterModal, CourseSubChapterModal,
  CourseDeleteConfirmModal, CourseMaterialModal, CourseExerciseModal, CourseQuizModal
} from '@/components/admin/course/modals';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, Plus, Users, Trash2, CheckCircle2, Layers } from 'lucide-react';
import type { QuestionRow, CourseExercise, CourseQuiz } from '@/lib/types';

export function CoursesTab() {
  const {
    coursesList, selectedCourseId, msg, activeNode, assignmentModalOpen,
    setAssignmentModalOpen, selectCourse, setActiveNode, saveCourse,
    deleteCourse, createCourse, assignStudentsToCourse,
  } = useAdminCourses();

  const [isBankPickerOpen, setIsBankPickerOpen] = useState(false);

  const currentCourse = useMemo(() => {
    return coursesList.find(c => c.id === selectedCourseId) || coursesList[0] || null;
  }, [coursesList, selectedCourseId]);

  useEffect(() => {
    if (!selectedCourseId && coursesList.length > 0) selectCourse(coursesList[0].id);
  }, [selectedCourseId, coursesList, selectCourse]);

  const {
    categoryModal, chapterModal, subChapterModal, materialModal, exerciseModal, quizModal, deleteModal,
    closeCategoryModal, closeChapterModal, closeSubChapterModal, closeMaterialModal, closeExerciseModal, closeQuizModal, closeDeleteModal,
    handleSaveCategory, handleSaveChapter, handleSaveSubChapter, handleSaveMaterial, handleSaveExercise, handleSaveQuiz,
    handleConfirmDelete, openAddModal, openDeleteModal,
  } = useCourseHierarchyModals(currentCourse, saveCourse, setActiveNode);

  const handleSaveNode = (type: string, id: string, data: Record<string, unknown>) => {
    if (!currentCourse) return;
    if (type === 'course') {
      saveCourse({ ...currentCourse, ...data, id: currentCourse.id });
      return;
    }
    const cats = JSON.parse(JSON.stringify(currentCourse.categories || []));
    for (const cat of cats) {
      if (cat.id === id) Object.assign(cat, data);
      for (const ch of cat.chapters || []) {
        if (ch.id === id) Object.assign(ch, data);
        for (const sub of ch.subchapters || []) {
          if (sub.id === id) Object.assign(sub, data);
          for (const m of sub.materials || []) if (m.id === id) Object.assign(m, data);
          for (const ex of sub.exercises || []) if (ex.id === id) Object.assign(ex, data);
          for (const q of sub.quizzes || []) if (q.id === id) Object.assign(q, data);
        }
      }
    }
    saveCourse({ ...currentCourse, categories: cats });
  };

  const handleAddQuestionsFromBank = (selectedQuestions: QuestionRow[]) => {
    if (!currentCourse || !activeNode || (activeNode.type !== 'exercise' && activeNode.type !== 'quiz')) {
      setIsBankPickerOpen(false);
      return;
    }
    const newQids = selectedQuestions.map(q => q.id);
    const cats = JSON.parse(JSON.stringify(currentCourse.categories || []));
    for (const cat of cats) {
      for (const ch of cat.chapters || []) {
        for (const sub of ch.subchapters || []) {
          const target = activeNode.type === 'exercise'
            ? sub.exercises?.find((x: CourseExercise) => x.id === activeNode.id)
            : sub.quizzes?.find((x: CourseQuiz) => x.id === activeNode.id);
          if (target) {
            target.question_ids = Array.from(new Set([...(target.question_ids || []), ...newQids]));
          }
        }
      }
    }
    saveCourse({ ...currentCourse, categories: cats });
    setIsBankPickerOpen(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 bg-card rounded-xl border border-border/60">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-lg bg-primary/10 text-primary"><BookOpen className="w-5 h-5" /></div>
          <div>
            <h2 className="text-base font-bold text-foreground">Manajemen Kursus & Silabus</h2>
            <p className="text-xs text-muted-foreground">Kelola kurikulum berjenjang, materi markdown KaTeX, latihan, dan kuis.</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {coursesList.length > 0 && (
            <select
              value={currentCourse?.id || ''}
              onChange={(e) => selectCourse(e.target.value)}
              className="h-8 rounded-lg border border-input bg-background px-2.5 text-xs text-foreground focus:ring-1 focus:ring-primary outline-none"
            >
              {coursesList.map(c => <option key={c.id} value={c.id}>{c.title} ({c.level})</option>)}
            </select>
          )}
          <Button size="sm" variant="outline" onClick={createCourse} className="h-8 gap-1.5 text-xs">
            <Plus className="w-3.5 h-3.5" /> Kursus Baru
          </Button>
          {currentCourse && (
            <>
              <Button size="sm" onClick={() => setAssignmentModalOpen(true)} className="h-8 gap-1.5 text-xs">
                <Users className="w-3.5 h-3.5" /> Tugaskan ke Siswa
              </Button>
              <Button size="sm" variant="ghost" onClick={() => deleteCourse(currentCourse.id)} title="Hapus Kursus" className="h-8 px-2 text-destructive hover:bg-destructive/10">
                <Trash2 className="w-3.5 h-3.5" />
              </Button>
            </>
          )}
        </div>
      </div>

      {msg && (
        <Badge variant="outline" className="text-xs bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 flex items-center gap-1.5 py-1 px-2.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /><span>{msg}</span>
        </Badge>
      )}

      {currentCourse ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-4 bg-card rounded-xl border border-border/60 p-3 max-h-[calc(100vh-220px)] overflow-y-auto">
            <div className="flex items-center gap-1.5 pb-2 mb-2 border-b border-border/40 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              <Layers className="w-3.5 h-3.5 text-primary" /> Struktur Silabus
            </div>
            <CurriculumTree
              course={currentCourse}
              activeNode={activeNode}
              onSelectNode={setActiveNode}
              onAddNode={openAddModal}
              onDeleteNode={openDeleteModal}
            />
          </div>
          <div className="lg:col-span-8 min-h-[500px]">
            <CourseActiveUnitStage
              course={currentCourse}
              activeNode={activeNode}
              onSaveNode={handleSaveNode}
              onOpenBankPicker={() => setIsBankPickerOpen(true)}
            />
          </div>
        </div>
      ) : (
        <div className="p-8 text-center bg-card rounded-xl border border-dashed border-border/60">
          <p className="text-xs text-muted-foreground">Belum ada kursus. Silakan klik &apos;Kursus Baru&apos; untuk memulai.</p>
        </div>
      )}

      {assignmentModalOpen && currentCourse && (
        <CourseAssignmentModal
          isOpen={assignmentModalOpen}
          onClose={() => setAssignmentModalOpen(false)}
          course={currentCourse}
          onAssign={async (studentIds: string[], dueDate?: string | null, policy?: 'mandatory' | 'elective') => {
            await assignStudentsToCourse(currentCourse.id, studentIds, dueDate || undefined, policy);
          }}
        />
      )}

      {isBankPickerOpen && (
        <BankSoalPickerModal
          onClose={() => setIsBankPickerOpen(false)}
          onAddSelected={handleAddQuestionsFromBank}
        />
      )}

      {currentCourse && (
        <>
          <CourseCategoryModal isOpen={categoryModal.isOpen} onClose={closeCategoryModal} category={categoryModal.category} courseId={currentCourse.id} onSave={handleSaveCategory} />
          <CourseChapterModal isOpen={chapterModal.isOpen} onClose={closeChapterModal} chapter={chapterModal.chapter} categoryId={chapterModal.categoryId} onSave={handleSaveChapter} />
          <CourseSubChapterModal isOpen={subChapterModal.isOpen} onClose={closeSubChapterModal} subChapter={subChapterModal.subChapter} chapterId={subChapterModal.chapterId} onSave={handleSaveSubChapter} />
          <CourseDeleteConfirmModal isOpen={deleteModal.isOpen} onClose={closeDeleteModal} title={deleteModal.title} itemType={deleteModal.type} childrenCount={deleteModal.childrenCount} onConfirm={handleConfirmDelete} />
          <CourseMaterialModal isOpen={materialModal.isOpen} onClose={closeMaterialModal} material={materialModal.material} subChapterId={materialModal.subChapterId} onSave={handleSaveMaterial} />
          <CourseExerciseModal isOpen={exerciseModal.isOpen} onClose={closeExerciseModal} exercise={exerciseModal.exercise} subChapterId={exerciseModal.subChapterId} onSave={handleSaveExercise} />
          <CourseQuizModal isOpen={quizModal.isOpen} onClose={closeQuizModal} quiz={quizModal.quiz} subChapterId={quizModal.subChapterId} onSave={handleSaveQuiz} />
        </>
      )}
    </div>
  );
}

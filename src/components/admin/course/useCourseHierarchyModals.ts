'use client';
import { useState, useCallback } from 'react';
import type { Course, CourseCategory, CourseChapter, CourseSubChapter, CourseMaterial, CourseExercise, CourseQuiz } from '@/lib/types';
import type { CourseActiveNode } from '@/viewmodels/admin/useAdminCourses';

export function useCourseHierarchyModals(
  course: Course | null,
  saveCourse: (data: Partial<Course> & { id: string }) => Promise<void> | void,
  setActiveNode?: ((node: CourseActiveNode | null) => void) | React.Dispatch<React.SetStateAction<CourseActiveNode | null>>
) {
  const [categoryModal, setCategoryModal] = useState<{ isOpen: boolean; category?: CourseCategory | null }>({ isOpen: false });
  const [chapterModal, setChapterModal] = useState<{ isOpen: boolean; categoryId: string; chapter?: CourseChapter | null }>({ isOpen: false, categoryId: '' });
  const [subChapterModal, setSubChapterModal] = useState<{ isOpen: boolean; chapterId: string; subChapter?: CourseSubChapter | null }>({ isOpen: false, chapterId: '' });
  const [materialModal, setMaterialModal] = useState<{ isOpen: boolean; subChapterId: string; material?: CourseMaterial | null }>({ isOpen: false, subChapterId: '' });
  const [exerciseModal, setExerciseModal] = useState<{ isOpen: boolean; subChapterId: string; exercise?: CourseExercise | null }>({ isOpen: false, subChapterId: '' });
  const [quizModal, setQuizModal] = useState<{ isOpen: boolean; subChapterId: string; quiz?: CourseQuiz | null }>({ isOpen: false, subChapterId: '' });
  const [deleteModal, setDeleteModal] = useState<{ isOpen: boolean; type: string; id: string; title: string; childrenCount?: number }>({ isOpen: false, type: '', id: '', title: '' });
  const getCats = useCallback(() => JSON.parse(JSON.stringify(course?.categories || [])) as CourseCategory[], [course?.categories]);
  const handleSaveCategory = useCallback(async (data: Partial<CourseCategory>) => {
    if (!course) return;
    const cats = getCats(), id = categoryModal.category?.id || data.id, target = id ? cats.find(c => c.id === id) : null;
    if (target) Object.assign(target, data);
    else {
      const newId = `cat-${Date.now()}`;
      cats.push({ id: newId, course_id: course.id, title: data.title || 'Kategori Baru', order_index: data.order_index ?? (cats.length + 1), description: data.description, chapters: [] });
      setActiveNode?.({ type: 'category', id: newId });
    }
    await saveCourse({ ...course, categories: cats });
    setCategoryModal({ isOpen: false, category: null });
  }, [course, categoryModal.category, saveCourse, setActiveNode, getCats]);
  const handleSaveChapter = useCallback(async (data: Partial<CourseChapter>) => {
    if (!course) return;
    const cats = getCats(), id = chapterModal.chapter?.id || data.id, catId = chapterModal.categoryId || data.category_id, cat = cats.find(c => c.id === catId);
    if (!cat) return;
    cat.chapters = cat.chapters || [];
    const target = id ? cat.chapters.find(ch => ch.id === id) : null;
    if (target) Object.assign(target, data);
    else {
      const newId = `ch-${Date.now()}`;
      cat.chapters.push({ id: newId, category_id: catId || cat.id, title: data.title || 'Chapter Baru', order_index: data.order_index ?? (cat.chapters.length + 1), description: data.description, subchapters: [] });
      setActiveNode?.({ type: 'chapter', id: newId });
    }
    await saveCourse({ ...course, categories: cats });
    setChapterModal(prev => ({ ...prev, isOpen: false, chapter: null }));
  }, [course, chapterModal, saveCourse, setActiveNode, getCats]);
  const handleSaveSubChapter = useCallback(async (data: Partial<CourseSubChapter>) => {
    if (!course) return;
    const cats = getCats(), id = subChapterModal.subChapter?.id || data.id, chId = subChapterModal.chapterId || data.chapter_id;
    cats.forEach(c => c.chapters?.forEach(ch => {
      if (ch.id !== chId) return;
      ch.subchapters = ch.subchapters || [];
      const target = id ? ch.subchapters.find(s => s.id === id) : null;
      if (target) Object.assign(target, data);
      else {
        const newId = `sub-${Date.now()}`;
        ch.subchapters.push({ id: newId, chapter_id: chId || ch.id, title: data.title || 'SubChapter Baru', order_index: data.order_index ?? (ch.subchapters.length + 1), description: data.description, materials: [], exercises: [], quizzes: [] });
        setActiveNode?.({ type: 'subchapter', id: newId });
      }
    }));
    await saveCourse({ ...course, categories: cats });
    setSubChapterModal(prev => ({ ...prev, isOpen: false, subChapter: null }));
  }, [course, subChapterModal, saveCourse, setActiveNode, getCats]);
  const saveUnit = useCallback(async (
    unitType: 'material' | 'exercise' | 'quiz',
    subId: string,
    unitId: string | undefined,
    defaultObj: Record<string, unknown>,
    data: Record<string, unknown>
  ) => {
    if (!course) return;
    const cats = getCats();
    cats.forEach(c => c.chapters?.forEach(ch => ch.subchapters?.forEach(sub => {
      if (sub.id !== subId) return;
      if (unitType === 'material') {
        sub.materials = sub.materials || [];
        const item = unitId ? sub.materials.find(x => x.id === unitId) : null;
        if (item) Object.assign(item, data);
        else {
          const newId = `mat-${Date.now()}`;
          sub.materials.push({ ...defaultObj, ...data, id: newId, subchapter_id: subId, order_index: sub.materials.length + 1 } as unknown as CourseMaterial);
          setActiveNode?.({ type: unitType, id: newId });
        }
      } else if (unitType === 'exercise') {
        sub.exercises = sub.exercises || [];
        const item = unitId ? sub.exercises.find(x => x.id === unitId) : null;
        if (item) Object.assign(item, data);
        else {
          const newId = `exe-${Date.now()}`;
          sub.exercises.push({ ...defaultObj, ...data, id: newId, subchapter_id: subId, order_index: sub.exercises.length + 1 } as unknown as CourseExercise);
          setActiveNode?.({ type: unitType, id: newId });
        }
      } else if (unitType === 'quiz') {
        sub.quizzes = sub.quizzes || [];
        const item = unitId ? sub.quizzes.find(x => x.id === unitId) : null;
        if (item) Object.assign(item, data);
        else {
          const newId = `qui-${Date.now()}`;
          sub.quizzes.push({ ...defaultObj, ...data, id: newId, subchapter_id: subId, order_index: sub.quizzes.length + 1 } as unknown as CourseQuiz);
          setActiveNode?.({ type: unitType, id: newId });
        }
      }
    })));
    await saveCourse({ ...course, categories: cats });
  }, [course, saveCourse, setActiveNode, getCats]);
  const handleSaveMaterial = useCallback((data: Partial<CourseMaterial>) =>
    saveUnit('material', materialModal.subChapterId || (data.subchapter_id as string), materialModal.material?.id || data.id, { title: 'Materi Baru', content: '', estimated_read_minutes: 5 }, data).then(() => setMaterialModal(p => ({ ...p, isOpen: false, material: null }))),
    [materialModal, saveUnit]);
  const handleSaveExercise = useCallback((data: Partial<CourseExercise>) =>
    saveUnit('exercise', exerciseModal.subChapterId || (data.subchapter_id as string), exerciseModal.exercise?.id || data.id, { title: 'Latihan Baru', question_ids: [] }, data).then(() => setExerciseModal(p => ({ ...p, isOpen: false, exercise: null }))),
    [exerciseModal, saveUnit]);
  const handleSaveQuiz = useCallback((data: Partial<CourseQuiz>) =>
    saveUnit('quiz', quizModal.subChapterId || (data.subchapter_id as string), quizModal.quiz?.id || data.id, { title: 'Kuis Baru', question_ids: [], passing_score: 70 }, data).then(() => setQuizModal(p => ({ ...p, isOpen: false, quiz: null }))),
    [quizModal, saveUnit]);
  const handleConfirmDelete = useCallback(async () => {
    if (!course || !deleteModal.id) return;
    const { type, id } = deleteModal;
    let cats = getCats();
    if (type === 'category') cats = cats.filter(c => c.id !== id);
    else cats.forEach(c => {
      if (type === 'chapter') c.chapters = c.chapters?.filter(ch => ch.id !== id);
      c.chapters?.forEach(ch => {
        if (type === 'subchapter') ch.subchapters = ch.subchapters?.filter(s => s.id !== id);
        ch.subchapters?.forEach(s => {
          if (type === 'material') s.materials = s.materials?.filter(m => m.id !== id);
          if (type === 'exercise') s.exercises = s.exercises?.filter(ex => ex.id !== id);
          if (type === 'quiz') s.quizzes = s.quizzes?.filter(q => q.id !== id);
        });
      });
    });
    setActiveNode?.(null);
    await saveCourse({ ...course, categories: cats });
    setDeleteModal(p => ({ ...p, isOpen: false }));
  }, [course, deleteModal, saveCourse, setActiveNode, getCats]);
  const openAddModal = useCallback((parentType: string, parentId: string, nodeType: string) => {
    if (nodeType === 'category') setCategoryModal({ isOpen: true, category: null });
    else if (nodeType === 'chapter') setChapterModal({ isOpen: true, categoryId: parentId, chapter: null });
    else if (nodeType === 'subchapter') setSubChapterModal({ isOpen: true, chapterId: parentId, subChapter: null });
    else if (nodeType === 'material') setMaterialModal({ isOpen: true, subChapterId: parentId, material: null });
    else if (nodeType === 'exercise') setExerciseModal({ isOpen: true, subChapterId: parentId, exercise: null });
    else if (nodeType === 'quiz') setQuizModal({ isOpen: true, subChapterId: parentId, quiz: null });
  }, []);
  const openDeleteModal = useCallback((type: string, id: string) => {
    let title = `${type} #${id}`, childrenCount = 0;
    const cat = course?.categories?.find(x => x.id === id);
    if (type === 'category' && cat) { title = cat.title; childrenCount = cat.chapters?.length || 0; }
    else course?.categories?.forEach(c => {
      const ch = c.chapters?.find(x => x.id === id);
      if (type === 'chapter' && ch) { title = ch.title; childrenCount = ch.subchapters?.length || 0; }
      c.chapters?.forEach(chap => {
        const s = chap.subchapters?.find(x => x.id === id);
        if (type === 'subchapter' && s) { title = s.title; childrenCount = (s.materials?.length || 0) + (s.exercises?.length || 0) + (s.quizzes?.length || 0); }
        chap.subchapters?.forEach(sub => {
          const u = sub.materials?.find(x => x.id === id) || sub.exercises?.find(x => x.id === id) || sub.quizzes?.find(x => x.id === id);
          if (u) title = u.title;
        });
      });
    });
    setDeleteModal({ isOpen: true, type, id, title, childrenCount });
  }, [course]);

  return {
    categoryModal, setCategoryModal, closeCategoryModal: () => setCategoryModal(p => ({ ...p, isOpen: false })),
    chapterModal, setChapterModal, closeChapterModal: () => setChapterModal(p => ({ ...p, isOpen: false })),
    subChapterModal, setSubChapterModal, closeSubChapterModal: () => setSubChapterModal(p => ({ ...p, isOpen: false })),
    materialModal, setMaterialModal, closeMaterialModal: () => setMaterialModal(p => ({ ...p, isOpen: false })),
    exerciseModal, setExerciseModal, closeExerciseModal: () => setExerciseModal(p => ({ ...p, isOpen: false })),
    quizModal, setQuizModal, closeQuizModal: () => setQuizModal(p => ({ ...p, isOpen: false })),
    deleteModal, setDeleteModal, closeDeleteModal: () => setDeleteModal(p => ({ ...p, isOpen: false })),
    handleSaveCategory, handleSaveChapter, handleSaveSubChapter, handleSaveMaterial, handleSaveExercise, handleSaveQuiz,
    handleConfirmDelete, openAddModal, openDeleteModal,
  };
}

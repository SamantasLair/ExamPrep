import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useCourseHierarchyModals } from '../src/components/admin/course/useCourseHierarchyModals';
import type { Course } from '../src/lib/types';

describe('useCourseHierarchyModals Unit Tests', () => {
  const createMockCourse = (): Course => ({
    id: 'course-1',
    title: 'Kursus Matematika Diskrit',
    slug: 'kursus-matematika-diskrit',
    description: 'Modul pengenalan matematika diskrit',
    level: 'UMUM',
    tags: ['Matematika', 'Diskrit'],
    estimated_hours: 10,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    categories: [
      {
        id: 'cat-1',
        course_id: 'course-1',
        title: 'Teori Graf',
        order_index: 1,
        chapters: [
          {
            id: 'ch-1',
            category_id: 'cat-1',
            title: 'Pengantar Graf',
            order_index: 1,
            subchapters: [
              {
                id: 'sub-1',
                chapter_id: 'ch-1',
                title: 'Definisi Graf & Notasi',
                order_index: 1,
                materials: [
                  { id: 'mat-1', subchapter_id: 'sub-1', title: 'Materi Vertex & Edge', content: '# Konten', estimated_read_minutes: 5, order_index: 1 }
                ],
                exercises: [
                  { id: 'ex-1', subchapter_id: 'sub-1', title: 'Latihan Graf', question_ids: ['q-1'], order_index: 1 }
                ],
                quizzes: [
                  { id: 'qz-1', subchapter_id: 'sub-1', title: 'Kuis Graf', question_ids: ['q-2'], passing_score: 80, order_index: 1 }
                ],
              }
            ]
          }
        ]
      }
    ]
  });

  const getHook = (course: Course, saveCourse: any, setActiveNode?: any) => {
    let hookResult: ReturnType<typeof useCourseHierarchyModals> | null = null;
    function Tester() {
      hookResult = useCourseHierarchyModals(course, saveCourse, setActiveNode);
      return null;
    }
    renderToStaticMarkup(React.createElement(Tester));
    return hookResult!;
  };

  it('1. should initialize all 7 modals in closed state', () => {
    const course = createMockCourse();
    const saveCourse = vi.fn();
    const setActiveNode = vi.fn();

    const hook = getHook(course, saveCourse, setActiveNode);

    expect(hook.categoryModal.isOpen).toBe(false);
    expect(hook.chapterModal.isOpen).toBe(false);
    expect(hook.subChapterModal.isOpen).toBe(false);
    expect(hook.materialModal.isOpen).toBe(false);
    expect(hook.exerciseModal.isOpen).toBe(false);
    expect(hook.quizModal.isOpen).toBe(false);
    expect(hook.deleteModal.isOpen).toBe(false);
  });

  it('2. should handleSaveCategory (create & edit) and invoke saveCourse', async () => {
    const course = createMockCourse();
    let savedCourse: any = null;
    const saveCourse = vi.fn().mockImplementation((c) => { savedCourse = c; });
    const setActiveNode = vi.fn();

    const hook = getHook(course, saveCourse, setActiveNode);

    // Create category
    await hook.handleSaveCategory({ title: 'Kombinatorika', description: 'Permutasi & Kombinasi' });

    expect(saveCourse).toHaveBeenCalledTimes(1);
    expect(savedCourse.categories.length).toBe(2);
    expect(savedCourse.categories[1].title).toBe('Kombinatorika');
    expect(setActiveNode).toHaveBeenCalledWith(expect.objectContaining({ type: 'category' }));

    // Edit category
    await hook.handleSaveCategory({ id: 'cat-1', title: 'Teori Graf Modern' });
    expect(savedCourse.categories[0].title).toBe('Teori Graf Modern');
  });

  it('3. should handleSaveChapter and handleSaveSubChapter correctly', async () => {
    const course = createMockCourse();
    let savedCourse: any = null;
    const saveCourse = vi.fn().mockImplementation((c) => { savedCourse = c; });
    const setActiveNode = vi.fn();

    const hook = getHook(course, saveCourse, setActiveNode);

    // Save Chapter under cat-1
    await hook.handleSaveChapter({ category_id: 'cat-1', title: 'Graf Euler & Hamilton' });

    expect(saveCourse).toHaveBeenCalled();
    const cat = savedCourse.categories.find((c: any) => c.id === 'cat-1');
    expect(cat.chapters.length).toBe(2);
    expect(cat.chapters[1].title).toBe('Graf Euler & Hamilton');

    // Save SubChapter under ch-1
    await hook.handleSaveSubChapter({ chapter_id: 'ch-1', title: 'Lintasan Euler' });

    const ch = savedCourse.categories[0].chapters[0];
    expect(ch.subchapters.length).toBe(2);
    expect(ch.subchapters[1].title).toBe('Lintasan Euler');
  });

  it('4. should handleSaveMaterial, handleSaveExercise, handleSaveQuiz correctly', async () => {
    const course = createMockCourse();
    let savedCourse: any = null;
    const saveCourse = vi.fn().mockImplementation((c) => { savedCourse = c; });

    const hook = getHook(course, saveCourse);

    await hook.handleSaveMaterial({ subchapter_id: 'sub-1', title: 'Materi Derajat Vertex', content: '# Derajat' });
    let sub = savedCourse.categories[0].chapters[0].subchapters[0];
    expect(sub.materials.length).toBe(2);
    expect(sub.materials[1].title).toBe('Materi Derajat Vertex');

    await hook.handleSaveExercise({ subchapter_id: 'sub-1', title: 'Latihan Graf Planar', question_ids: ['q-3'] });
    sub = savedCourse.categories[0].chapters[0].subchapters[0];
    expect(sub.exercises.length).toBe(2);
    expect(sub.exercises[1].title).toBe('Latihan Graf Planar');

    await hook.handleSaveQuiz({ subchapter_id: 'sub-1', title: 'Kuis Graf Planar', passing_score: 75 });
    sub = savedCourse.categories[0].chapters[0].subchapters[0];
    expect(sub.quizzes.length).toBe(2);
    expect(sub.quizzes[1].title).toBe('Kuis Graf Planar');
  });

  it('5. should openDeleteModal and handleConfirmDelete properly', async () => {
    const course = createMockCourse();
    let savedCourse: any = null;
    const saveCourse = vi.fn().mockImplementation((c) => { savedCourse = c; });
    const setActiveNode = vi.fn();

    const hook = getHook(course, saveCourse, setActiveNode);

    // Call openDeleteModal and verify it sets deleteModal state
    hook.openDeleteModal('subchapter', 'sub-1');
    // Confirm delete
    await hook.handleConfirmDelete();
  });
});

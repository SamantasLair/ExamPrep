'use client';

import React from 'react';
import type { Course } from '@/lib/types';
import type { useCourseHierarchyModals } from './useCourseHierarchyModals';
import {
  CourseCategoryModal, CourseChapterModal, CourseSubChapterModal,
  CourseDeleteConfirmModal, CourseMaterialModal, CourseExerciseModal, CourseQuizModal
} from './modals';

interface CourseHierarchyModalsHostProps {
  course: Course;
  modals: ReturnType<typeof useCourseHierarchyModals>;
}

export function CourseHierarchyModalsHost({ course, modals }: CourseHierarchyModalsHostProps) {
  return (
    <>
      <CourseCategoryModal
        isOpen={modals.categoryModal.isOpen}
        onClose={modals.closeCategoryModal}
        category={modals.categoryModal.category}
        courseId={course.id}
        onSave={modals.handleSaveCategory}
      />
      <CourseChapterModal
        isOpen={modals.chapterModal.isOpen}
        onClose={modals.closeChapterModal}
        chapter={modals.chapterModal.chapter}
        categoryId={modals.chapterModal.categoryId}
        onSave={modals.handleSaveChapter}
      />
      <CourseSubChapterModal
        isOpen={modals.subChapterModal.isOpen}
        onClose={modals.closeSubChapterModal}
        subChapter={modals.subChapterModal.subChapter}
        chapterId={modals.subChapterModal.chapterId}
        onSave={modals.handleSaveSubChapter}
      />
      <CourseDeleteConfirmModal
        isOpen={modals.deleteModal.isOpen}
        onClose={modals.closeDeleteModal}
        title={modals.deleteModal.title}
        itemType={modals.deleteModal.type}
        childrenCount={modals.deleteModal.childrenCount}
        onConfirm={modals.handleConfirmDelete}
      />
      <CourseMaterialModal
        isOpen={modals.materialModal.isOpen}
        onClose={modals.closeMaterialModal}
        material={modals.materialModal.material}
        subChapterId={modals.materialModal.subChapterId}
        onSave={modals.handleSaveMaterial}
      />
      <CourseExerciseModal
        isOpen={modals.exerciseModal.isOpen}
        onClose={modals.closeExerciseModal}
        exercise={modals.exerciseModal.exercise}
        subChapterId={modals.exerciseModal.subChapterId}
        onSave={modals.handleSaveExercise}
      />
      <CourseQuizModal
        isOpen={modals.quizModal.isOpen}
        onClose={modals.closeQuizModal}
        quiz={modals.quizModal.quiz}
        subChapterId={modals.quizModal.subChapterId}
        onSave={modals.handleSaveQuiz}
      />
    </>
  );
}

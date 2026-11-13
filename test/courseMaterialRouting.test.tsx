import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  getEnrichedExercise,
  getEnrichedQuiz,
  exerciseCache,
  quizCache,
  clearFallbackCache,
  generateFallbackQuiz
} from '../src/components/course/learn/SubChapterFallbackGenerator';
import {
  getSubChapterContext,
  subChapterContextCache,
  clearSubChapterContextCache
} from '../src/lib/coursesMockData';
import { CurriculumTreeSidebar } from '../src/components/course/CurriculumTreeSidebar';
import { CurriculumSubUnitList } from '../src/components/course/parts/CurriculumSubUnitList';
import type { CourseSubChapter, CourseCategory, UserCourseProgress } from '../src/lib/types';

describe('Course Material Routing & Performance Caching Suite', () => {
  beforeEach(() => {
    clearFallbackCache();
    clearSubChapterContextCache();
  });

  describe('1. SubChapterFallbackGenerator Memoization Engine', () => {
    const dummySubChapter: CourseSubChapter = {
      id: 'sub-memo-01',
      chapter_id: 'chap-memo-01',
      title: 'Kalkulus Integral Dasar',
      order_index: 1,
      materials: [
        { id: 'mat-memo-01', subchapter_id: 'sub-memo-01', title: 'Teorema Dasar Kalkulus', content: '...', order_index: 1 }
      ]
    };

    it('memoizes getEnrichedExercise returning the exact same object reference', () => {
      expect(exerciseCache.size).toBe(0);

      const ex1 = getEnrichedExercise(dummySubChapter);
      expect(exerciseCache.size).toBe(1);
      expect(ex1.id).toBe('ex-sub-memo-01-default');
      expect(ex1.questions?.length).toBeGreaterThan(0);

      const ex2 = getEnrichedExercise(dummySubChapter);
      // Strictly same instance in memory (0ms allocation overhead)
      expect(ex2).toBe(ex1);
      expect(exerciseCache.size).toBe(1);
    });

    it('memoizes getEnrichedQuiz returning the exact same object reference', () => {
      expect(quizCache.size).toBe(0);

      const qz1 = getEnrichedQuiz(dummySubChapter);
      expect(quizCache.size).toBe(1);
      expect(qz1.id).toBe('quiz-sub-memo-01-default');
      expect(qz1.questions?.length).toBeGreaterThan(0);

      const qz2 = getEnrichedQuiz(dummySubChapter);
      // Strictly same instance in memory
      expect(qz2).toBe(qz1);
      expect(quizCache.size).toBe(1);
    });

    it('generates distinct cache keys for different subchapters and units', () => {
      const sub2: CourseSubChapter = {
        id: 'sub-memo-02',
        chapter_id: 'chap-memo-01',
        title: 'Geometri Ruang Vektor',
        order_index: 2
      };

      const exA = getEnrichedExercise(dummySubChapter);
      const exB = getEnrichedExercise(sub2);
      expect(exA).not.toBe(exB);
      expect(exerciseCache.size).toBe(2);

      const qzA = getEnrichedQuiz(dummySubChapter);
      const qzB = getEnrichedQuiz(sub2);
      expect(qzA).not.toBe(qzB);
      expect(quizCache.size).toBe(2);
    });

    it('preserves existing custom exercise and quiz data while enriching missing questions', () => {
      const customSub: CourseSubChapter = {
        id: 'sub-custom-01',
        chapter_id: 'chap-custom',
        title: 'Aljabar Matriks',
        order_index: 1,
        exercises: [
          { id: 'ex-custom-1', subchapter_id: 'sub-custom-01', title: 'Latihan Matriks Khusus', question_ids: [], order_index: 1 }
        ],
        quizzes: [
          { id: 'quiz-custom-1', subchapter_id: 'sub-custom-01', title: 'Kuis Matriks Khusus', question_ids: [], passing_score: 85, order_index: 1 }
        ]
      };

      const enrichedEx = getEnrichedExercise(customSub, customSub.exercises![0]);
      expect(enrichedEx.id).toBe('ex-custom-1');
      expect(enrichedEx.title).toBe('Latihan Matriks Khusus');
      expect(enrichedEx.questions?.length).toBeGreaterThan(0);

      const enrichedQuiz = getEnrichedQuiz(customSub, customSub.quizzes![0]);
      expect(enrichedQuiz.id).toBe('quiz-custom-1');
      expect(enrichedQuiz.title).toBe('Kuis Matriks Khusus');
      expect(enrichedQuiz.passing_score).toBe(85);
      expect(enrichedQuiz.questions?.length).toBeGreaterThan(0);
    });

    it('generates robust fallback quiz structures with passing grades and valid questions', () => {
      const fallback = generateFallbackQuiz('sub-fb-01', 'Logika dan Himpunan');
      expect(fallback.id).toBe('quiz-sub-fb-01-default');
      expect(fallback.subchapter_id).toBe('sub-fb-01');
      expect(fallback.passing_score).toBe(70);
      expect(fallback.questions?.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('2. getSubChapterContext Tree Traversal Memoization', () => {
    it('retrieves and memoizes subchapter context avoiding repeated tree traversals', () => {
      expect(subChapterContextCache.size).toBe(0);

      const ctx1 = getSubChapterContext('course-geom-01', 'sub-geom-101-1');
      expect(ctx1).toBeDefined();
      expect(ctx1?.course.id).toBe('course-geom-01');
      expect(ctx1?.category?.id).toBe('cat-geom-01');
      expect(ctx1?.chapter?.id).toBe('chap-geom-101');
      expect(ctx1?.subchapter?.id).toBe('sub-geom-101-1');
      expect(subChapterContextCache.size).toBe(1);

      // Repeat call should return memoized reference
      const ctx2 = getSubChapterContext('course-geom-01', 'sub-geom-101-1');
      expect(ctx2).toBe(ctx1);
      expect(subChapterContextCache.size).toBe(1);
    });

    it('supports course slug lookups and caches them separately', () => {
      const ctxBySlug = getSubChapterContext('geometri-analitik-ruang', 'sub-geom-101-1');
      expect(ctxBySlug).toBeDefined();
      expect(ctxBySlug?.subchapter?.id).toBe('sub-geom-101-1');
      expect(subChapterContextCache.has('geometri-analitik-ruang::sub-geom-101-1')).toBe(true);

      const ctxAgain = getSubChapterContext('geometri-analitik-ruang', 'sub-geom-101-1');
      expect(ctxAgain).toBe(ctxBySlug);
    });

    it('safely returns and caches undefined for invalid course or subchapter ids', () => {
      const notFoundSub = getSubChapterContext('course-geom-01', 'non-existent-sub');
      expect(notFoundSub).toBeUndefined();
      expect(subChapterContextCache.has('course-geom-01::non-existent-sub')).toBe(true);

      const notFoundCourse = getSubChapterContext('fake-course', 'sub-geom-101-1');
      expect(notFoundCourse).toBeUndefined();
      expect(subChapterContextCache.has('fake-course::sub-geom-101-1')).toBe(true);
    });
  });

  describe('3. CurriculumTreeSidebar Sub-Unit Expansion & Material Markup', () => {
    const mockCategories: CourseCategory[] = [
      {
        id: 'cat-test-01',
        course_id: 'course-test-01',
        title: 'Kategori Uji',
        order_index: 1,
        chapters: [
          {
            id: 'chap-test-01',
            category_id: 'cat-test-01',
            title: 'Bab Uji 1',
            order_index: 1,
            subchapters: [
              {
                id: 'sub-active-01',
                chapter_id: 'chap-test-01',
                title: 'Sub-bab Aktif',
                order_index: 1,
                materials: [
                  { id: 'mat-01', subchapter_id: 'sub-active-01', title: 'Materi Pertama', content: '...', order_index: 1 },
                  { id: 'mat-02', subchapter_id: 'sub-active-01', title: 'Materi Kedua', content: '...', order_index: 2 }
                ],
                exercises: [
                  { id: 'ex-01', subchapter_id: 'sub-active-01', title: 'Latihan Bab 1', question_ids: ['q1'], order_index: 1 }
                ],
                quizzes: [
                  { id: 'quiz-01', subchapter_id: 'sub-active-01', title: 'Kuis Evaluasi Bab 1', question_ids: ['q2'], passing_score: 75, order_index: 1 }
                ]
              },
              {
                id: 'sub-inactive-02',
                chapter_id: 'chap-test-01',
                title: 'Sub-bab Kedua',
                order_index: 2,
                materials: [
                  { id: 'mat-03', subchapter_id: 'sub-inactive-02', title: 'Materi Lanjutan', content: '...', order_index: 1 }
                ]
              }
            ]
          }
        ]
      }
    ];

    const mockProgress: UserCourseProgress = {
      id: 'prog-01',
      course_id: 'course-test-01',
      user_id: 'user-01',
      completed_materials: ['mat-01'],
      exercise_scores: { 'ex-01': 95 },
      quiz_scores: { 'quiz-01': 80 },
      overall_progress: 50,
      updated_at: new Date().toISOString()
    };

    it('renders sub-units (materials, exercises, quizzes) for active sub-chapter', () => {
      const markup = renderToStaticMarkup(
        <CurriculumTreeSidebar
          categories={mockCategories}
          activeSubChapterId="sub-active-01"
          activeMaterialId="mat-01"
          progress={mockProgress}
        />
      );

      // Active sub-chapter materials should be rendered
      expect(markup).toContain('Materi Pertama');
      expect(markup).toContain('Materi Kedua');

      // Exercises and quizzes should be rendered
      expect(markup).toContain('Latihan Bab 1');
      expect(markup).toContain('Kuis Evaluasi Bab 1');

      // Completed material check icon should exist
      expect(markup).toContain('data-testid="completed-mat-01"');

      // Scores should be displayed
      expect(markup).toContain('95');
      expect(markup).toContain('80');

      // Inactive sub-chapter sub-units should not be rendered
      expect(markup).not.toContain('Materi Lanjutan');
    });

    it('renders CurriculumSubUnitList directly with active material styling and scores', () => {
      const sub = mockCategories[0].chapters![0].subchapters![0];
      const completedSet = new Set(['mat-01']);
      const markup = renderToStaticMarkup(
        <CurriculumSubUnitList
          subChapter={sub}
          completedMaterialsSet={completedSet}
          exerciseScores={{ 'ex-01': 95 }}
          quizScores={{ 'quiz-01': 80 }}
          activeMaterialId="mat-01"
          passingGrade={70}
        />
      );

      expect(markup).toContain('data-testid="sub-unit-list-sub-active-01"');
      expect(markup).toContain('data-testid="material-item-mat-01"');
      expect(markup).toContain('data-testid="material-item-mat-02"');
      expect(markup).toContain('data-testid="exercise-item-ex-01"');
      expect(markup).toContain('data-testid="quiz-item-quiz-01"');

      // Active material highlighted style
      expect(markup).toContain('bg-primary/15 text-primary font-medium');

      // Completed check
      expect(markup).toContain('data-testid="completed-mat-01"');

      // Scores
      expect(markup).toContain('95');
      expect(markup).toContain('80');
    });
  });
});

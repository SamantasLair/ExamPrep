import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { useSyllabusMetrics } from '../src/components/course/syllabus/useSyllabusMetrics';
import { useCurriculumTreeStatus } from '../src/components/course/parts/curriculumTreeUtils';
import { SyllabusSubChapterRow } from '../src/components/course/syllabus/SyllabusSubChapterRow';
import { SyllabusChapterItem } from '../src/components/course/syllabus/SyllabusChapterItem';
import type { Course, UserCourseProgress } from '../src/lib/types';
import fs from 'fs';
import path from 'path';

const mockCourse: Course = {
  id: 'course-test-01',
  slug: 'test-course',
  title: 'Test Course',
  description: 'Test Course Description',
  level: 'SMA',
  tags: [],
  estimated_hours: 1,
  created_at: '2026-01-01',
  updated_at: '2026-01-01',
  categories: [
    {
      id: 'cat-1',
      course_id: 'course-test-01',
      title: 'Category 1',
      order_index: 1,
      chapters: [
        {
          id: 'chap-1',
          category_id: 'cat-1',
          title: 'Chapter 1',
          order_index: 1,
          subchapters: [
            {
              id: 'sub-1',
              chapter_id: 'chap-1',
              title: 'Sub Chapter 1',
              order_index: 1,
              materials: [{ id: 'mat-1', subchapter_id: 'sub-1', title: 'Mat 1', content: '...', order_index: 1 }],
              exercises: [{ id: 'ex-1', subchapter_id: 'sub-1', title: 'Ex 1', question_ids: [], order_index: 1 }],
              quizzes: [{ id: 'qz-1', subchapter_id: 'sub-1', title: 'Qz 1', question_ids: [], passing_score: 80, order_index: 1 }],
            },
            {
              id: 'sub-2',
              chapter_id: 'chap-1',
              title: 'Sub Chapter 2',
              order_index: 2,
              materials: [{ id: 'mat-2', subchapter_id: 'sub-2', title: 'Mat 2', content: '...', order_index: 1 }],
            },
          ],
        },
      ],
    },
  ],
};

describe('Syllabus Metrics Optimization & Reference Stability Test Suite', () => {
  it('correctly calculates metrics and handles progress fallback in single-pass', () => {
    let capturedMetrics: any = null;
    let capturedStatus: any = null;
    let capturedQuizScores: any = null;
    let capturedExerciseScores: any = null;

    function TestHarness({ progress }: { progress?: UserCourseProgress | null }) {
      const hookResult = useSyllabusMetrics(mockCourse, progress);
      capturedMetrics = hookResult.syllabusMetrics;
      capturedStatus = hookResult.getSubChapterStatus(mockCourse.categories![0].chapters![0].subchapters![0]);
      capturedQuizScores = hookResult.quizScores;
      capturedExerciseScores = hookResult.exerciseScores;
      return React.createElement('div', null, `${hookResult.syllabusMetrics.progressPercentage}%`);
    }

    // 1. Initial render with undefined progress
    renderToStaticMarkup(React.createElement(TestHarness, { progress: undefined }));
    expect(capturedMetrics.totalSubChapters).toBe(2);
    expect(capturedMetrics.completedSubChapters).toBe(0);
    expect(capturedMetrics.progressPercentage).toBe(0);
    expect(capturedStatus.isCompleted).toBe(false);
    expect(capturedQuizScores).toEqual({});
    expect(capturedExerciseScores).toEqual({});

    const emptyQuizScoresRef = capturedQuizScores;
    const emptyExerciseScoresRef = capturedExerciseScores;

    // 2. Render with null progress: ensure module constant references are preserved
    renderToStaticMarkup(React.createElement(TestHarness, { progress: null }));
    expect(capturedQuizScores).toBe(emptyQuizScoresRef);
    expect(capturedExerciseScores).toBe(emptyExerciseScoresRef);

    // 3. Render with active progress
    const activeProgress: UserCourseProgress = {
      id: 'p-1',
      user_id: 'user-1',
      course_id: 'course-test-01',
      completed_materials: ['mat-1'],
      exercise_scores: { 'ex-1': 100 },
      quiz_scores: { 'qz-1': 85 },
      overall_progress: 50,
      updated_at: new Date().toISOString(),
    };

    renderToStaticMarkup(React.createElement(TestHarness, { progress: activeProgress }));
    expect(capturedMetrics.totalSubChapters).toBe(2);
    expect(capturedMetrics.completedSubChapters).toBe(1);
    expect(capturedMetrics.progressPercentage).toBe(50);
    expect(capturedStatus.isCompleted).toBe(true);
    expect(capturedMetrics.totalMaterialsCount).toBe(2);
    expect(capturedMetrics.totalExercisesCount).toBe(1);
    expect(capturedMetrics.totalQuizzesCount).toBe(1);
  });

  it('verifies SyllabusSubChapterRow and SyllabusChapterItem are wrapped in React.memo', () => {
    expect((SyllabusSubChapterRow as any).$$typeof).toBe(Symbol.for('react.memo'));
    expect((SyllabusChapterItem as any).$$typeof).toBe(Symbol.for('react.memo'));
  });

  it('enforces file line-count limits and token hygiene across target files', () => {
    const root = path.resolve(__dirname, '..');
    const useSyllabusMetricsContent = fs.readFileSync(
      path.join(root, 'src/components/course/syllabus/useSyllabusMetrics.ts'),
      'utf-8'
    );
    const subChapterRowContent = fs.readFileSync(
      path.join(root, 'src/components/course/syllabus/SyllabusSubChapterRow.tsx'),
      'utf-8'
    );
    const chapterItemContent = fs.readFileSync(
      path.join(root, 'src/components/course/syllabus/SyllabusChapterItem.tsx'),
      'utf-8'
    );

    const useSyllabusMetricsLines = useSyllabusMetricsContent.split('\n').length;
    const subChapterRowLines = subChapterRowContent.split('\n').length;
    const chapterItemLines = chapterItemContent.split('\n').length;

    expect(useSyllabusMetricsLines).toBeLessThan(150);
    expect(subChapterRowLines).toBeLessThan(180);
    expect(chapterItemLines).toBeLessThan(120);

    const curriculumTreeUtilsContent = fs.readFileSync(
      path.join(root, 'src/components/course/parts/curriculumTreeUtils.ts'),
      'utf-8'
    );
    const curriculumTreeUtilsLines = curriculumTreeUtilsContent.split('\n').length;
    expect(curriculumTreeUtilsLines).toBeLessThan(150);

    // Verify module constants
    expect(useSyllabusMetricsContent).toContain('const EMPTY_SCORES: Record<string, number> = {};');
    expect(useSyllabusMetricsContent).toContain('const EMPTY_COMPLETED_MATERIALS: string[] = [];');
    expect(useSyllabusMetricsContent).toContain('useCallback');

    // Verify canonical ID in course [id] page
    const coursePageContent = fs.readFileSync(
      path.join(root, 'src/app/course/[id]/page.tsx'),
      'utf-8'
    );
    expect(coursePageContent).toContain('canonicalCourseId');
    expect(coursePageContent).toContain('getCourseProgressLocal(canonicalCourseId');
  });

  it('verifies that a score of 0 on an exercise unlocks the active/started state in both curriculumTreeUtils and useSyllabusMetrics', () => {
    const gatedCourse: Course = {
      id: 'course-gated-02',
      slug: 'course-gated-02',
      title: 'Course Gated 02',
      description: '...',
      level: 'SMA',
      tags: [],
      estimated_hours: 1,
      created_at: '2026-01-01',
      updated_at: '2026-01-01',
      settings: {
        gatingPolicy: 'strict_linear',
        passingGrade: 70,
        retryPolicy: 'latest_attempt',
      },
      categories: [
        {
          id: 'cat-1',
          course_id: 'course-gated-02',
          title: 'Category 1',
          order_index: 1,
          chapters: [
            {
              id: 'chap-1',
              category_id: 'cat-1',
              title: 'Chapter 1',
              order_index: 1,
              subchapters: [
                {
                  id: 'sub-1',
                  chapter_id: 'chap-1',
                  title: 'Sub 1',
                  order_index: 1,
                  materials: [{ id: 'mat-1', subchapter_id: 'sub-1', title: 'Mat 1', content: '...', order_index: 1 }],
                  exercises: [{ id: 'ex-1', subchapter_id: 'sub-1', title: 'Ex 1', question_ids: [], order_index: 1 }],
                  quizzes: [],
                },
                {
                  id: 'sub-2',
                  chapter_id: 'chap-1',
                  title: 'Sub 2',
                  order_index: 2,
                  materials: [{ id: 'mat-2', subchapter_id: 'sub-2', title: 'Mat 2', content: '...', order_index: 1 }],
                  exercises: [{ id: 'ex-2', subchapter_id: 'sub-2', title: 'Ex 2', question_ids: [], order_index: 1 }],
                  quizzes: [],
                },
              ],
            },
          ],
        },
      ],
    };

    // Baseline: No progress -> sub-2 is locked in both hooks
    let syllabusLockMap: Map<string, boolean> = new Map();
    let treeStatusMap: Map<string, any> = new Map();

    function BaselineHarness() {
      const { subChapterLockMap } = useSyllabusMetrics(gatedCourse, null);
      syllabusLockMap = subChapterLockMap;
      const { subChapterStatusMap } = useCurriculumTreeStatus(
        gatedCourse.categories!,
        gatedCourse,
        null,
        new Set<string>(),
        {},
        {}
      );
      treeStatusMap = subChapterStatusMap;
      return null;
    }

    renderToStaticMarkup(React.createElement(BaselineHarness));
    expect(syllabusLockMap.get('sub-2')).toBe(true);
    expect(treeStatusMap.get('sub-2')?.isLocked).toBe(true);

    // Active test: Student attempted ex-2 in sub-2 with score 0 (uncompleted sub-1)
    const zeroScoreProgress: UserCourseProgress = {
      id: 'p-zero',
      user_id: 'user-1',
      course_id: 'course-gated-02',
      completed_materials: [],
      exercise_scores: { 'ex-2': 0 },
      quiz_scores: {},
      overall_progress: 0,
      updated_at: new Date().toISOString(),
    };

    function ZeroScoreHarness() {
      const { subChapterLockMap } = useSyllabusMetrics(gatedCourse, zeroScoreProgress);
      syllabusLockMap = subChapterLockMap;
      const { subChapterStatusMap } = useCurriculumTreeStatus(
        gatedCourse.categories!,
        gatedCourse,
        null,
        new Set<string>(),
        { 'ex-2': 0 },
        {}
      );
      treeStatusMap = subChapterStatusMap;
      return null;
    }

    renderToStaticMarkup(React.createElement(ZeroScoreHarness));
    // Score of 0 on ex-2 must unlock active/started state in both hooks
    expect(syllabusLockMap.get('sub-2')).toBe(false);
    expect(treeStatusMap.get('sub-2')?.isLocked).toBe(false);

    // Also verify default exercise fallback: ex-sub-2-default with score 0
    function DefaultZeroScoreHarness() {
      const defaultProgress: UserCourseProgress = {
        ...zeroScoreProgress,
        exercise_scores: { 'ex-sub-2-default': 0 },
      };
      const { subChapterLockMap } = useSyllabusMetrics(gatedCourse, defaultProgress);
      syllabusLockMap = subChapterLockMap;
      const { subChapterStatusMap } = useCurriculumTreeStatus(
        gatedCourse.categories!,
        gatedCourse,
        null,
        new Set<string>(),
        { 'ex-sub-2-default': 0 },
        {}
      );
      treeStatusMap = subChapterStatusMap;
      return null;
    }

    renderToStaticMarkup(React.createElement(DefaultZeroScoreHarness));
    expect(syllabusLockMap.get('sub-2')).toBe(false);
    expect(treeStatusMap.get('sub-2')?.isLocked).toBe(false);
  });
});

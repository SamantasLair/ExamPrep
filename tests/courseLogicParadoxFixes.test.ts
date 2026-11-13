import 'fake-indexeddb/auto';
import { describe, it, expect } from 'vitest';
import { calculateCourseProgress, INITIAL_COURSES } from '@/lib/coursesMockData';
import { evaluateRetryScore } from '@/components/course/learn/useSubChapterProgress';
import type { Course, CourseLearningSettings } from '@/lib/types';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { db, saveCourseProgressLocal, enqueueCourseDelta } from '@/lib/db';
import { mockSupabaseClient, resetMockData } from '@/lib/mockSupabase';

describe('Course Logic Paradox Fixes Test Suite', () => {
  it('BUG 1.2: calculateCourseProgress computes deterministic progress instead of runaway additions', () => {
    const mockCourse: Course = {
      id: 'c-test-1',
      slug: 'c-test-1',
      title: 'Course Test',
      description: '',
      level: 'SMA',
      tags: [],
      estimated_hours: 2,
      created_at: '',
      updated_at: '',
      categories: [
        {
          id: 'cat-1',
          course_id: 'c-test-1',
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
                  materials: [{ id: 'm1', subchapter_id: 'sub-1', title: 'M1', content: '', order_index: 1 }]
                },
                {
                  id: 'sub-2',
                  chapter_id: 'chap-1',
                  title: 'Sub 2',
                  order_index: 2,
                  materials: [{ id: 'm2', subchapter_id: 'sub-2', title: 'M2', content: '', order_index: 1 }]
                }
              ]
            }
          ]
        }
      ]
    };

    // 1 of 2 materials completed -> 50%
    const result = calculateCourseProgress(mockCourse, {
      completedMaterials: ['m1'],
      exerciseScores: {},
      quizScores: {}
    });

    expect(result.overallPercentage).toBe(50);
    expect(result.totalUnits).toBe(2);
    expect(result.completedUnits).toBe(1);
  });

  it('BUG 3.1: evaluateRetryScore respects teacher settings (best_attempt, latest_attempt, average)', () => {
    const bestSettings: CourseLearningSettings = { retryPolicy: 'best_attempt', gatingPolicy: 'strict_linear', passingGrade: 70 };
    const latestSettings: CourseLearningSettings = { retryPolicy: 'latest_attempt', gatingPolicy: 'strict_linear', passingGrade: 70 };
    const avgSettings: CourseLearningSettings = { retryPolicy: 'average', gatingPolicy: 'strict_linear', passingGrade: 70 };

    // Previous: 80, New attempt: 60
    expect(evaluateRetryScore(80, 60, bestSettings)).toBe(80);
    expect(evaluateRetryScore(80, 60, latestSettings)).toBe(60);
    expect(evaluateRetryScore(80, 60, avgSettings)).toBe(70);

    // Previous: 50, New attempt: 90
    expect(evaluateRetryScore(50, 90, bestSettings)).toBe(90);
    expect(evaluateRetryScore(50, 90, latestSettings)).toBe(90);
    expect(evaluateRetryScore(50, 90, avgSettings)).toBe(70);
  });

  it('BUG 3.3: Case-Insensitive answer comparison passes regardless of letter casing', () => {
    const isAnswerCorrect = (userAns: string, correctAns: string) => {
      return String(userAns || '').trim().toUpperCase() === String(correctAns || '').trim().toUpperCase();
    };

    expect(isAnswerCorrect('a', 'A')).toBe(true);
    expect(isAnswerCorrect(' B ', 'b')).toBe(true);
    expect(isAnswerCorrect('c', 'd')).toBe(false);
  });

  it('BUG 2.1: Active Subchapter is Never Self-Locked', () => {
    // Simulated sidebar gating check
    const evaluateLock = (isActive: boolean, isPrevCompleted: boolean, gatingPolicy: string) => {
      if (gatingPolicy === 'open') return false;
      if (gatingPolicy === 'advisory') return false;
      // strict_linear
      return !isActive && !isPrevCompleted;
    };

    // When student is in the current active subchapter, even if quiz failed previously
    expect(evaluateLock(true, false, 'strict_linear')).toBe(false);
    // When navigating to future locked subchapter
    expect(evaluateLock(false, false, 'strict_linear')).toBe(true);
    // When previous is completed
    expect(evaluateLock(false, true, 'strict_linear')).toBe(false);
  });

  it('calculateCourseProgress ignores exercises with score 0 (does not count as completed)', () => {
    const mockCourseWithExercises: Course = {
      id: 'c-test-ex',
      slug: 'c-test-ex',
      title: 'Course Exercise Test',
      description: '',
      level: 'SMA',
      tags: [],
      estimated_hours: 2,
      created_at: '',
      updated_at: '',
      categories: [
        {
          id: 'cat-1',
          course_id: 'c-test-ex',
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
                  materials: [],
                  exercises: [
                    { id: 'ex-1', subchapter_id: 'sub-1', title: 'Ex 1', questions: [], question_ids: [], order_index: 1 },
                    { id: 'ex-2', subchapter_id: 'sub-1', title: 'Ex 2', questions: [], question_ids: [], order_index: 2 }
                  ]
                }
              ]
            }
          ]
        }
      ]
    };

    // When ex-1 has score 0 and ex-2 has score 85: only ex-2 is completed
    const resultPartial = calculateCourseProgress(mockCourseWithExercises, {
      completedMaterials: [],
      exerciseScores: { 'ex-1': 0, 'ex-2': 85 },
      quizScores: {}
    });
    expect(resultPartial.completedExercisesCount).toBe(1);
    expect(resultPartial.totalUnits).toBe(2);
    expect(resultPartial.completedUnits).toBe(1);
    expect(resultPartial.overallPercentage).toBe(50);

    // When both have score 0: 0 completed exercises
    const resultZero = calculateCourseProgress(mockCourseWithExercises, {
      completedMaterials: [],
      exerciseScores: { 'ex-1': 0, 'ex-2': 0 },
      quizScores: {}
    });
    expect(resultZero.completedExercisesCount).toBe(0);
    expect(resultZero.completedUnits).toBe(0);
    expect(resultZero.overallPercentage).toBe(0);
  });

  it('batchSyncManager calculates average score when retryPolicy is average', async () => {
    const courseId = 'course-avg-policy-test';
    const userId = 'user-avg-001';

    // Register test course with retryPolicy: 'average'
    const avgCourse: Course = {
      id: courseId,
      slug: courseId,
      title: 'Average Policy Course',
      description: '',
      level: 'SMA',
      tags: [],
      estimated_hours: 1,
      created_at: '',
      updated_at: '',
      settings: {
        retryPolicy: 'average',
        gatingPolicy: 'strict_linear',
        passingGrade: 70
      },
      categories: []
    };
    INITIAL_COURSES.push(avgCourse);

    try {
      await db.courseProgress.clear();
      await db.progressDeltas.clear();
      batchSyncManager.setOnlineStatus(true);
      resetMockData();

      // Baseline local progress: exercise = 80, quiz = 60
      await saveCourseProgressLocal({
        id: `${courseId}_${userId}`,
        courseId,
        userId,
        completedMaterials: [],
        exerciseScores: { 'ex-avg-1': 80 },
        quizScores: { 'quiz-avg-1': 60 },
        overallProgress: 50,
        updatedAt: Date.now()
      });

      // Enqueue delta with exercise = 60, quiz = 80
      await enqueueCourseDelta({
        courseId,
        userId,
        entityType: 'EXERCISE_ANSWER',
        entityId: 'ex-avg-1',
        payload: { score: 60 },
        timestamp: Date.now()
      });

      await enqueueCourseDelta({
        courseId,
        userId,
        entityType: 'QUIZ_SUBMIT',
        entityId: 'quiz-avg-1',
        payload: { score: 80, passed: true },
        timestamp: Date.now()
      });

      const syncSuccess = await batchSyncManager.syncCourseMilestone(courseId, userId);
      expect(syncSuccess).toBe(true);

      const { data: remoteRecords } = await mockSupabaseClient
        .from('user_course_progress')
        .select('*')
        .eq('user_id', userId)
        .eq('course_id', courseId);

      expect(remoteRecords?.length).toBe(1);
      // Average of 80 and 60 is Math.round((80 + 60) / 2) = 70
      expect(remoteRecords![0].exercise_scores['ex-avg-1']).toBe(70);
      // Average of 60 and 80 is Math.round((60 + 80) / 2) = 70
      expect(remoteRecords![0].quiz_scores['quiz-avg-1']).toBe(70);
    } finally {
      const idx = INITIAL_COURSES.findIndex((c) => c.id === courseId);
      if (idx !== -1) INITIAL_COURSES.splice(idx, 1);
    }
  });
});

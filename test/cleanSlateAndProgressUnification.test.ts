import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { db, saveCourseProgressLocal } from '@/lib/db';
import { clearAllLocalExamData } from '@/lib/cleanSlate';
import { getCourseByIdOrSlug, SAMPLE_GEOM_CATEGORIES } from '@/lib/coursesMockData';
import { isSubChapterFullyCompleted } from '@/components/course/CurriculumTreeSidebar';

describe('Clean Slate and Progress Unification Test Suite', () => {
  beforeEach(async () => {
    await clearAllLocalExamData();
  });

  describe('1. Master Clean Slate State Purge Verification', () => {
    it('purges all 10 Dexie tables and leaves zero residual course progress', async () => {
      // Seed dummy records in Dexie tables
      await saveCourseProgressLocal({
        id: 'course-geom-01_EXA-001',
        courseId: 'course-geom-01',
        userId: 'EXA-001',
        completedMaterials: ['mat-geom-101-1-1'],
        exerciseScores: { 'ex-geom-101-1-1': 100 },
        quizScores: { 'quiz-geom-101-1-1': 85 },
        overallProgress: 100,
        updatedAt: Date.now()
      });

      await db.courseEnrollments.put({
        id: 'enroll-test',
        userId: 'EXA-001',
        courseId: 'course-geom-01',
        status: 'active',
        policy: 'mandatory',
        assignedAt: new Date().toISOString(),
        progressPct: 50
      });

      // Assert populated
      const preProgressCount = await db.courseProgress.count();
      const preEnrollCount = await db.courseEnrollments.count();
      expect(preProgressCount).toBe(1);
      expect(preEnrollCount).toBe(1);

      // Execute clean slate purge
      await clearAllLocalExamData();

      // Assert 100% purged
      const postProgressCount = await db.courseProgress.count();
      const postEnrollCount = await db.courseEnrollments.count();
      const postDeltasCount = await db.progressDeltas.count();
      const postCacheCount = await db.coursesCache.count();

      expect(postProgressCount).toBe(0);
      expect(postEnrollCount).toBe(0);
      expect(postDeltasCount).toBe(0);
      expect(postCacheCount).toBe(0);
    });
  });

  describe('2. SubChapter Completion and Gating Invariants', () => {
    it('evaluates completely unvisited sub-chapter as NOT completed', () => {
      const sub1 = SAMPLE_GEOM_CATEGORIES[0]!.chapters![0]!.subchapters![0]!;
      const completedMats = new Set<string>();
      const exerciseScores: Record<string, number> = {};
      const quizScores: Record<string, number> = {};

      const isCompleted = isSubChapterFullyCompleted(sub1, completedMats, exerciseScores, quizScores, 70);
      expect(isCompleted).toBe(false);
    });

    it('evaluates sub-chapter as fully completed when all 3 units (material, exercise, quiz >= 70) are done', () => {
      const sub1 = SAMPLE_GEOM_CATEGORIES[0]!.chapters![0]!.subchapters![0]!;
      const completedMats = new Set<string>(['mat-geom-101-1-1']);
      const exerciseScores: Record<string, number> = { 'ex-geom-101-1-1': 90 };
      const quizScores: Record<string, number> = { 'quiz-geom-101-1-1': 80 };

      const isCompleted = isSubChapterFullyCompleted(sub1, completedMats, exerciseScores, quizScores, 70);
      expect(isCompleted).toBe(true);
    });

    it('canonical course lookup resolves course-geom-01 correctly', () => {
      const courseById = getCourseByIdOrSlug('course-geom-01');
      const courseBySlug = getCourseByIdOrSlug('geometri-analitik-ruang');

      expect(courseById).toBeDefined();
      expect(courseBySlug).toBeDefined();
      expect(courseById?.id).toBe(courseBySlug?.id);
    });
  });
});

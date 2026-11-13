import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { db } from '@/lib/db';
import { clearAllLocalExamData } from '@/lib/cleanSlate';

// Mock Next.js router & searchParams
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

// Mock Supabase
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          single: async () => ({ data: null, error: { message: 'offline' } }),
          order: () => ({
            limit: () => ({
              maybeSingle: async () => ({ data: null, error: { message: 'offline' } }),
            }),
          }),
        }),
      }),
    }),
  },
}));

// Mock React Hooks for Node environment
let stateMap = new Map<number, any>();
let stateIdx = 0;
let effectQueue: Array<() => any> = [];

vi.mock('react', () => ({
  useState: (initial: any) => {
    const id = stateIdx++;
    if (!stateMap.has(id)) {
      stateMap.set(id, typeof initial === 'function' ? initial() : initial);
    }
    const setState = (nextVal: any) => {
      const cur = stateMap.get(id);
      stateMap.set(id, typeof nextVal === 'function' ? nextVal(cur) : nextVal);
    };
    return [stateMap.get(id), setState];
  },
  useEffect: (effect: () => any) => {
    effectQueue.push(effect);
  },
  useCallback: (fn: any) => fn,
  useMemo: (fn: any) => fn(),
  useRef: (initial: any) => ({ current: initial }),
}));

// Mock LocalStorage & SessionStorage
class StorageMock {
  private store: Record<string, string> = {};
  getItem(key: string) { return this.store[key] || null; }
  setItem(key: string, value: string) { this.store[key] = String(value); }
  removeItem(key: string) { delete this.store[key]; }
  clear() { this.store = {}; }
  get length() { return Object.keys(this.store).length; }
  key(i: number) { return Object.keys(this.store)[i] || null; }
}

const mockLocalStorage = new StorageMock();
const mockSessionStorage = new StorageMock();

(global as any).localStorage = mockLocalStorage;
(global as any).sessionStorage = mockSessionStorage;
(global as any).window = {
  localStorage: mockLocalStorage,
  sessionStorage: mockSessionStorage,
};

import { useExamReviewVM } from '@/viewmodels/useExamReviewVM';

describe('Clean Slate 11 Tables & Exam Review Multi-Tenant Isolation Suite', () => {
  beforeEach(async () => {
    stateMap.clear();
    stateIdx = 0;
    effectQueue = [];
    mockLocalStorage.clear();
    mockSessionStorage.clear();
    await clearAllLocalExamData();
  });

  describe('1. Clean Slate: All 11 Dexie Tables Cleared', () => {
    it('purges db.questions and all other 10 tables when clearAllLocalExamData is called', async () => {
      // 1. db.sessions
      await db.sessions.put({
        examId: 'exam-1',
        answers: { '1': 'A' },
        startedAt: Date.now(),
        targetEndTime: Date.now() + 1000,
        updatedAt: Date.now(),
      });

      // 2. db.answersQueue
      await db.answersQueue.add({
        examId: 'exam-1',
        questionId: 'q-1',
        answer: 'A',
        timestamp: Date.now(),
        synced: 0,
      });

      // 3. db.scratchpads
      await db.scratchpads.put({
        examId: 'exam-1',
        content: 'notes',
        updatedAt: Date.now(),
      });

      // 4. db.flagged
      await db.flagged.put({
        examId: 'exam-1',
        flags: { '1': true },
        updatedAt: Date.now(),
      });

      // 5. db.testsCache
      await db.testsCache.put({
        id: 'exam-1',
        title: 'Test Exam',
        duration_minutes: 60,
        passing_grade: 70,
        raw_markdown: '# Q1\nA',
        cachedAt: Date.now(),
      });

      // 6. db.offlineSubmissions
      await db.offlineSubmissions.add({
        examId: 'exam-1',
        studentId: 'STU-1',
        payload: { score: 100 },
        status: 'pending',
        attempts: 0,
        createdAt: Date.now(),
      });

      // 7. db.courseProgress
      await db.courseProgress.put({
        id: 'cp-1',
        courseId: 'course-1',
        userId: 'STU-1',
        completedMaterials: [],
        exerciseScores: {},
        quizScores: {},
        overallProgress: 50,
        updatedAt: Date.now(),
      });

      // 8. db.progressDeltas
      await db.progressDeltas.add({
        courseId: 'course-1',
        userId: 'STU-1',
        entityId: 'mat-1',
        payload: {},
        timestamp: Date.now(),
        synced: 0,
        retryCount: 0,
      });

      // 9. db.courseEnrollments
      await db.courseEnrollments.put({
        id: 'en-1',
        userId: 'STU-1',
        courseId: 'course-1',
        status: 'active',
        policy: 'mandatory',
        assignedAt: new Date().toISOString(),
        progressPct: 50,
      });

      // 10. db.coursesCache
      await db.coursesCache.put({
        id: 'course-1',
        slug: 'slug-1',
      });

      // 11. db.questions (Target 11th table)
      await db.questions.put({
        id: 'q-1',
        stimulus_id: null,
        chain_index: 0,
        body: 'What is 1+1?',
        type: 'MCQ',
        labels: {},
        created_at: new Date().toISOString(),
      });

      // Assert all 11 tables populated
      expect(await db.sessions.count()).toBe(1);
      expect(await db.answersQueue.count()).toBe(1);
      expect(await db.scratchpads.count()).toBe(1);
      expect(await db.flagged.count()).toBe(1);
      expect(await db.testsCache.count()).toBe(1);
      expect(await db.offlineSubmissions.count()).toBe(1);
      expect(await db.courseProgress.count()).toBe(1);
      expect(await db.progressDeltas.count()).toBe(1);
      expect(await db.courseEnrollments.count()).toBe(1);
      expect(await db.coursesCache.count()).toBe(1);
      expect(await db.questions.count()).toBe(1);

      // Execute clean slate
      await clearAllLocalExamData();

      // Assert all 11 tables cleared
      expect(await db.sessions.count()).toBe(0);
      expect(await db.answersQueue.count()).toBe(0);
      expect(await db.scratchpads.count()).toBe(0);
      expect(await db.flagged.count()).toBe(0);
      expect(await db.testsCache.count()).toBe(0);
      expect(await db.offlineSubmissions.count()).toBe(0);
      expect(await db.courseProgress.count()).toBe(0);
      expect(await db.progressDeltas.count()).toBe(0);
      expect(await db.courseEnrollments.count()).toBe(0);
      expect(await db.coursesCache.count()).toBe(0);
      expect(await db.questions.count()).toBe(0);
    });
  });

  describe('2. Multi-Tenant Isolation in useExamReviewVM offlineSubmissions', () => {
    async function executeHook(examId: string) {
      stateMap.clear();
      stateIdx = 0;
      effectQueue = [];
      useExamReviewVM(examId);
      // Run effects
      for (const eff of effectQueue) {
        eff();
      }
      // Wait for async load() promises to finish
      await new Promise((r) => setTimeout(r, 50));
      stateIdx = 0;
      return useExamReviewVM(examId);
    }

    it('prevents Student B from accessing Student A offlineSubmissions in Dexie', async () => {
      const examId = 'exam-isolation-1';

      // Seed test cache so test is loaded
      await db.testsCache.put({
        id: examId,
        title: 'Isolation Test',
        duration_minutes: 30,
        passing_grade: 70,
        raw_markdown: '# Q1\nA',
        cachedAt: Date.now(),
      });

      // Add offline submission belonging to Student A
      await db.offlineSubmissions.add({
        examId,
        studentId: 'STUDENT_A',
        payload: {
          test_id: examId,
          student_id: 'STUDENT_A',
          score: 95,
          responses: { '1': 'A' },
        },
        status: 'pending',
        attempts: 0,
        createdAt: Date.now(),
      });

      // Set logged in student as Student B
      localStorage.setItem('exaprep_student', JSON.stringify({ id: 'STUDENT_B', name: 'Student B' }));

      // Execute VM for Student B
      const vmB = await executeHook(examId);

      // Student B should NOT resolve Student A's offline submission
      expect(vmB.attempt).toBeNull();
      expect(vmB.accessDenied).toBe(true);
    });

    it('allows Student A to access their own offlineSubmissions in Dexie', async () => {
      const examId = 'exam-isolation-2';

      await db.testsCache.put({
        id: examId,
        title: 'Isolation Test',
        duration_minutes: 30,
        passing_grade: 70,
        raw_markdown: '# Q1\nA',
        cachedAt: Date.now(),
      });

      await db.offlineSubmissions.add({
        examId,
        studentId: 'STUDENT_A',
        payload: {
          test_id: examId,
          student_id: 'STUDENT_A',
          score: 95,
          responses: { '1': 'A' },
        },
        status: 'pending',
        attempts: 0,
        createdAt: Date.now(),
      });

      // Set logged in student as Student A
      localStorage.setItem('exaprep_student', JSON.stringify({ id: 'STUDENT_A', name: 'Student A' }));

      // Execute VM for Student A
      const vmA = await executeHook(examId);

      // Student A should resolve their own attempt
      expect(vmA.attempt).not.toBeNull();
      expect(vmA.attempt?.student_id).toBe('STUDENT_A');
      expect(vmA.attempt?.score).toBe(95);
      expect(vmA.accessDenied).toBe(false);
    });
  });

  describe('3. Fallback db.sessions.get(examId) Before Marking accessDenied', () => {
    async function executeHook(examId: string) {
      stateMap.clear();
      stateIdx = 0;
      effectQueue = [];
      useExamReviewVM(examId);
      for (const eff of effectQueue) {
        eff();
      }
      await new Promise((r) => setTimeout(r, 50));
      stateIdx = 0;
      return useExamReviewVM(examId);
    }

    it('marks isExamActive=true and accessDenied=false when an active session exists in Dexie', async () => {
      const examId = 'exam-session-fallback-1';

      await db.testsCache.put({
        id: examId,
        title: 'Session Fallback Test',
        duration_minutes: 30,
        passing_grade: 70,
        raw_markdown: '# Q1\nA',
        cachedAt: Date.now(),
      });

      // No resolved attempt, no localStorage exaprep_exam_
      // But active session exists in Dexie db.sessions
      await db.sessions.put({
        examId,
        studentId: 'STUDENT_A',
        answers: { '1': 'B' },
        startedAt: Date.now(),
        targetEndTime: Date.now() + 1800000,
        updatedAt: Date.now(),
      });

      localStorage.setItem('exaprep_student', JSON.stringify({ id: 'STUDENT_A', name: 'Student A' }));

      const vm = await executeHook(examId);

      expect(vm.isExamActive).toBe(true);
      expect(vm.accessDenied).toBe(false);
    });

    it('marks accessDenied=true when no active session exists anywhere', async () => {
      const examId = 'exam-session-none';

      await db.testsCache.put({
        id: examId,
        title: 'No Session Test',
        duration_minutes: 30,
        passing_grade: 70,
        raw_markdown: '# Q1\nA',
        cachedAt: Date.now(),
      });

      localStorage.setItem('exaprep_student', JSON.stringify({ id: 'STUDENT_A', name: 'Student A' }));

      const vm = await executeHook(examId);

      expect(vm.isExamActive).toBe(false);
      expect(vm.accessDenied).toBe(true);
    });
  });
});

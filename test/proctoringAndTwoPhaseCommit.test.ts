import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { db } from '@/lib/db';
import { batchSyncManager } from '@/lib/batchSyncManager';
import { supabase } from '@/lib/supabase';
import type { Question } from '@/lib/types';

const originalSupabaseFrom = supabase.from.bind(supabase);

// --- Global DOM, Window & Storage Harness for Node Environment ---
class LocalStorageMock {
  private store: Record<string, string> = {};

  getItem(key: string): string | null {
    return this.store[key] !== undefined ? this.store[key] : null;
  }

  setItem(key: string, value: string): void {
    this.store[key] = String(value);
  }

  removeItem(key: string): void {
    delete this.store[key];
  }

  clear(): void {
    this.store = {};
  }

  get length(): number {
    return Object.keys(this.store).length;
  }

  key(index: number): string | null {
    return Object.keys(this.store)[index] || null;
  }
}

const mockStorage = new LocalStorageMock();
let docListeners: Record<string, Function[]> = {};
let winListeners: Record<string, Function[]> = {};

(global as any).localStorage = mockStorage;
(global as any).document = {
  hidden: false,
  visibilityState: 'visible',
  addEventListener: (event: string, cb: Function) => {
    docListeners[event] = docListeners[event] || [];
    docListeners[event].push(cb);
  },
  removeEventListener: (event: string, cb: Function) => {
    if (docListeners[event]) {
      docListeners[event] = docListeners[event].filter((fn) => fn !== cb);
    }
  },
};

(global as any).window = {
  addEventListener: (event: string, cb: Function) => {
    winListeners[event] = winListeners[event] || [];
    winListeners[event].push(cb);
  },
  removeEventListener: (event: string, cb: Function) => {
    if (winListeners[event]) {
      winListeners[event] = winListeners[event].filter((fn) => fn !== cb);
    }
  },
  localStorage: mockStorage,
};

let mockOnline = true;
try {
  Object.defineProperty(globalThis.navigator, 'onLine', {
    get: () => mockOnline,
    configurable: true,
  });
} catch {
  (global as any).navigator = {
    get onLine() {
      return mockOnline;
    },
  };
}

(global as any).alert = vi.fn();

// --- Universal React Hooks Test Harness for Node Environment ---
let hookStateMap = new Map<number, any>();
let hookRefMap = new Map<number, any>();
let hookCallbackMap = new Map<number, { fn: any; deps: any[] }>();
let hookMemoMap = new Map<number, { val: any; deps: any[] }>();
let hookPrevDepsMap = new Map<number, any[] | undefined>();
let hookCleanupsMap = new Map<number, (() => void) | void>();
let hookEffectQueue: Array<{ id: number; effect: () => any; deps?: any[] }> = [];

let stateIdx = 0;
let refIdx = 0;
let callbackIdx = 0;
let memoIdx = 0;
let effectIdx = 0;
let pendingRerender = false;
let isFlushing = false;
let currentHookRunner: (() => any) | null = null;
let currentResult: any = null;

function runEffects() {
  const queue = [...hookEffectQueue];
  hookEffectQueue = [];
  for (const item of queue) {
    const prevDeps = hookPrevDepsMap.get(item.id);
    let shouldRun = false;
    if (!hookPrevDepsMap.has(item.id) || !item.deps) {
      shouldRun = true;
    } else if (item.deps.length !== prevDeps?.length || item.deps.some((d, i) => d !== prevDeps[i])) {
      shouldRun = true;
    }

    if (shouldRun) {
      const prevCleanup = hookCleanupsMap.get(item.id);
      if (typeof prevCleanup === 'function') {
        try {
          prevCleanup();
        } catch { /* ignore */ }
      }
      hookPrevDepsMap.set(item.id, item.deps ? [...item.deps] : undefined);
      try {
        const cleanup = item.effect();
        hookCleanupsMap.set(item.id, cleanup);
      } catch (err) {
        console.error('[HookHarness] Effect execution error:', err);
      }
    }
  }
}

function flushRender() {
  if (isFlushing) {
    pendingRerender = true;
    return;
  }
  isFlushing = true;
  let loops = 0;
  while (loops < 20 && (loops === 0 || pendingRerender)) {
    loops++;
    pendingRerender = false;
    stateIdx = 0;
    refIdx = 0;
    callbackIdx = 0;
    memoIdx = 0;
    effectIdx = 0;
    hookEffectQueue = [];

    if (currentHookRunner) {
      currentResult = currentHookRunner();
    }
    runEffects();
  }
  isFlushing = false;
}

function resetHookHarness() {
  hookCleanupsMap.forEach((cleanup) => {
    if (typeof cleanup === 'function') {
      try {
        cleanup();
      } catch { /* ignore */ }
    }
  });
  hookStateMap.clear();
  hookRefMap.clear();
  hookCallbackMap.clear();
  hookMemoMap.clear();
  hookPrevDepsMap.clear();
  hookCleanupsMap.clear();
  hookEffectQueue = [];
  stateIdx = 0;
  refIdx = 0;
  callbackIdx = 0;
  memoIdx = 0;
  effectIdx = 0;
  pendingRerender = false;
  isFlushing = false;
  currentHookRunner = null;
  currentResult = null;
}

vi.mock('react', () => ({
  useState: (initial: any) => {
    const id = stateIdx++;
    if (!hookStateMap.has(id)) {
      hookStateMap.set(id, typeof initial === 'function' ? initial() : initial);
    }
    const setState = (nextVal: any) => {
      const current = hookStateMap.get(id);
      const computed = typeof nextVal === 'function' ? nextVal(current) : nextVal;
      if (computed !== current) {
        hookStateMap.set(id, computed);
        pendingRerender = true;
        flushRender();
      }
    };
    return [hookStateMap.get(id), setState];
  },
  useRef: (initial: any) => {
    const id = refIdx++;
    if (!hookRefMap.has(id)) {
      hookRefMap.set(id, { current: initial });
    }
    return hookRefMap.get(id);
  },
  useCallback: (fn: any, deps: any[]) => {
    const id = callbackIdx++;
    const prev = hookCallbackMap.get(id);
    if (!prev || !deps || deps.some((d, i) => d !== prev.deps[i])) {
      hookCallbackMap.set(id, { fn, deps });
      return fn;
    }
    return prev.fn;
  },
  useMemo: (factory: any, deps: any[]) => {
    const id = memoIdx++;
    const prev = hookMemoMap.get(id);
    if (!prev || !deps || deps.some((d, i) => d !== prev.deps[i])) {
      const val = factory();
      hookMemoMap.set(id, { val, deps });
      return val;
    }
    return prev.val;
  },
  useEffect: (effect: () => any, deps?: any[]) => {
    const id = effectIdx++;
    hookEffectQueue.push({ id, effect, deps });
  },
}));

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    forward: vi.fn(),
    prefetch: vi.fn(),
  }),
}));

import { useFocusTrackerVM } from '@/viewmodels/useFocusTrackerVM';
import { useExamRunnerVM } from '@/viewmodels/useExamRunnerVM';
import { useExamPageVM } from '@/viewmodels/useExamPageVM';

function renderHook<T>(hookFn: () => T) {
  resetHookHarness();
  let fn = hookFn;
  currentHookRunner = () => fn();
  flushRender();

  return {
    get result(): T {
      return currentResult;
    },
    rerender(newFn?: () => T) {
      if (newFn) fn = newFn;
      pendingRerender = true;
      flushRender();
    },
    unmount() {
      hookCleanupsMap.forEach((cleanup) => {
        if (typeof cleanup === 'function') {
          try {
            cleanup();
          } catch { /* ignore */ }
        }
      });
      currentHookRunner = null;
    },
  };
}

async function waitFor(predicate: () => boolean, timeoutMs = 2500): Promise<void> {
  const start = Date.now();
  while (!predicate()) {
    if (Date.now() - start > timeoutMs) {
      throw new Error(`waitFor timed out after ${timeoutMs}ms`);
    }
    await new Promise((resolve) => setTimeout(resolve, 15));
  }
}

describe('Proctoring & Two-Phase Commit Regression Suite', () => {
  let originalDateNow: typeof Date.now;
  let mockCurrentTime = 1000;

  beforeEach(async () => {
    docListeners = {};
    winListeners = {};
    mockStorage.clear();
    mockCurrentTime = 1000;

    (global as any).document.hidden = false;
    mockOnline = true;
    (global as any).alert = vi.fn();

    originalDateNow = Date.now;
    Date.now = vi.fn(() => mockCurrentTime);

    resetHookHarness();

    try {
      await db.sessions.clear();
      await db.answersQueue.clear();
      await db.offlineSubmissions.clear();
    } catch { /* ignore */ }
  });

  afterEach(() => {
    Date.now = originalDateNow;
    batchSyncManager.stopPeriodicSync();
    resetHookHarness();
    vi.restoreAllMocks();
  });

  /* --------------------------------------------------------------------------
   * 1. Window Blur & VisibilityChange Debounce
   * -------------------------------------------------------------------------- */
  describe('1. Window Blur & VisibilityChange Debounce', () => {
    it('verifies that firing blur and visibilitychange within 500ms only increments violationCount once', () => {
      const examId = 'exam-debounce-test';
      const studentId = 'STU-001';
      const onMaxViolations = vi.fn();

      const harness = renderHook(() => useFocusTrackerVM(examId, onMaxViolations, studentId));

      expect(harness.result.isFocused).toBe(true);
      expect(harness.result.violationCount).toBe(0);

      // Event 1: Window blur at t = 1000ms
      winListeners['blur']?.[0]?.();
      expect(harness.result.isFocused).toBe(false);
      expect(harness.result.violationCount).toBe(1);
      expect(mockStorage.getItem(`exaprep_violations_${examId}_${studentId}`)).toBe('1');

      // Event 2: Document visibilitychange (hidden) at t = 1080ms (within 500ms threshold)
      mockCurrentTime = 1080;
      (global as any).document.hidden = true;
      docListeners['visibilitychange']?.[0]?.();

      // Debounce must suppress duplicate count increment
      expect(harness.result.violationCount).toBe(1);
      expect(mockStorage.getItem(`exaprep_violations_${examId}_${studentId}`)).toBe('1');

      // Event 3: Rapid consecutive blur at t = 1250ms (within 500ms threshold from t=1000ms)
      mockCurrentTime = 1250;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(1);

      // Event 4: Window blur outside debounce threshold at t = 1600ms (600ms after first violation)
      mockCurrentTime = 1600;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(2);
      expect(mockStorage.getItem(`exaprep_violations_${examId}_${studentId}`)).toBe('2');

      // Event 5: visibilitychange at t = 1650ms (50ms after second violation, within threshold)
      mockCurrentTime = 1650;
      (global as any).document.hidden = true;
      docListeners['visibilitychange']?.[0]?.();
      expect(harness.result.violationCount).toBe(2);

      harness.unmount();
    });
  });

  /* --------------------------------------------------------------------------
   * 2. Anti Auto-Dismiss & Acknowledge Guard
   * -------------------------------------------------------------------------- */
  describe('2. Anti Auto-Dismiss & Acknowledge Guard', () => {
    it('verifies that returning to window/focus does NOT reset isFocused to true', () => {
      const examId = 'exam-autodismiss-test';
      const studentId = 'STU-001';
      const harness = renderHook(() => useFocusTrackerVM(examId, undefined, studentId));

      // Trigger focus violation
      winListeners['blur']?.[0]?.();
      expect(harness.result.isFocused).toBe(false);

      // Student returns to window: document becomes visible again
      (global as any).document.hidden = false;
      docListeners['visibilitychange']?.[0]?.();

      // ANTI AUTO-DISMISS INVARIANT: isFocused remains locked (false)
      expect(harness.result.isFocused).toBe(false);

      // Student triggers window focus event
      winListeners['focus']?.[0]?.();
      expect(harness.result.isFocused).toBe(false);

      // User must explicitly click acknowledge button to recover focus
      harness.result.acknowledgeWarning();
      expect(harness.result.isFocused).toBe(true);

      harness.unmount();
    });

    it('verifies that when violationCount >= 3, acknowledgeWarning() does NOT set isFocused to true (terminal locked state)', () => {
      const examId = 'exam-terminal-lock-test';
      const studentId = 'STU-001';
      const onMaxViolations = vi.fn();
      const harness = renderHook(() => useFocusTrackerVM(examId, onMaxViolations, studentId));

      // Violation 1 (t=1000)
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(1);
      harness.result.acknowledgeWarning();
      expect(harness.result.isFocused).toBe(true);

      // Violation 2 (t=1600)
      mockCurrentTime = 1600;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(2);
      harness.result.acknowledgeWarning();
      expect(harness.result.isFocused).toBe(true);

      // Violation 3 (t=2200) -> Terminal threshold reached
      mockCurrentTime = 2200;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(3);
      expect(harness.result.isFocused).toBe(false);
      expect(onMaxViolations).toHaveBeenCalledTimes(1);

      // Attempt to acknowledge warning at or above threshold
      harness.result.acknowledgeWarning();
      // MUST NOT set isFocused to true (locked permanently)
      expect(harness.result.isFocused).toBe(false);

      harness.unmount();
    });

    it('enforces terminal locked state immediately on mount if restored violationCount >= 3', () => {
      const examId = 'exam-prelocked-test';
      const studentId = 'STU-001';
      mockStorage.setItem(`exaprep_violations_${examId}_${studentId}`, '3');
      const onMax = vi.fn();

      const harness = renderHook(() => useFocusTrackerVM(examId, onMax, studentId));

      expect(harness.result.violationCount).toBe(3);
      expect(harness.result.isFocused).toBe(false);
      expect(onMax).toHaveBeenCalledTimes(1);

      // Calling acknowledgeWarning has zero effect
      harness.result.acknowledgeWarning();
      expect(harness.result.isFocused).toBe(false);

      harness.unmount();
    });
  });

  /* --------------------------------------------------------------------------
   * 3. Multi-Tenant Session Isolation
   * -------------------------------------------------------------------------- */
  describe('3. Multi-Tenant Session Isolation', () => {
    const mockQuestions: Question[] = [
      { id: '1', body: [{ type: 'text', content: 'Question 1' }], options: [{ key: 'A', body: [{ type: 'text', content: 'A' }] }, { key: 'B', body: [{ type: 'text', content: 'B' }] }], correctAnswer: 'A', type: 'MCQ' },
      { id: '2', body: [{ type: 'text', content: 'Question 2' }], options: [{ key: 'C', body: [{ type: 'text', content: 'C' }] }, { key: 'D', body: [{ type: 'text', content: 'D' }] }], correctAnswer: 'D', type: 'MCQ' },
    ];

    it('verifies that if db.sessions contains cached session for STU-001, session initialized with STU-002 will NOT restore STU-001 answers', async () => {
      const examId = 'exam-tenant-isolation-1';
      const now = Date.now();

      // Seed Dexie DB session for STU-001
      await db.sessions.put({
        examId,
        studentId: 'STU-001',
        answers: { '1': 'A', '2': 'D' },
        tipsUsed: { '1': [0] },
        timeLeft: 3000,
        startedAt: now,
        targetEndTime: now + 3000 * 1000,
        updatedAt: now,
      });

      // Seed LocalStorage backup for STU-001
      mockStorage.setItem(
        `exaprep_exam_${examId}`,
        JSON.stringify({
          studentId: 'STU-001',
          answers: { '1': 'A', '2': 'D' },
          timeLeft: 3000,
          tipsUsed: { '1': [0] },
          startedAt: now,
          targetEndTime: now + 3000 * 1000,
        })
      );

      // Initialize session runner for STU-002 on the same machine
      const onSubmit = vi.fn();
      const harness = renderHook(() =>
        useExamRunnerVM({
          questions: mockQuestions,
          durationMinutes: 50,
          examId,
          violationCount: 0,
          studentId: 'STU-002',
          onSubmit,
        })
      );

      // Wait for session hydration to complete
      await waitFor(() => harness.result.isHydrated);

      // STU-002 must start with empty answers (STU-001 answers must NOT be restored)
      expect(harness.result.answers).toEqual({});
      expect(harness.result.tipsUsed).toEqual({});
      expect(harness.result.answeredCount).toBe(0);

      harness.unmount();
    });

    it('verifies positive control: session initialized with matching STU-001 correctly restores answers', async () => {
      const examId = 'exam-tenant-isolation-2';
      const now = Date.now();

      await db.sessions.put({
        examId,
        studentId: 'STU-001',
        answers: { '1': 'A', '2': 'D' },
        tipsUsed: { '1': [0] },
        timeLeft: 2500,
        startedAt: now,
        targetEndTime: now + 2500 * 1000,
        updatedAt: now,
      });

      const onSubmit = vi.fn();
      const harness = renderHook(() =>
        useExamRunnerVM({
          questions: mockQuestions,
          durationMinutes: 40,
          examId,
          violationCount: 0,
          studentId: 'STU-001',
          onSubmit,
        })
      );

      await waitFor(() => harness.result.isHydrated);

      expect(harness.result.answers).toEqual({ '1': 'A', '2': 'D' });
      expect(harness.result.tipsUsed).toEqual({ '1': [0] });
      expect(harness.result.answeredCount).toBe(2);

      harness.unmount();
    });
  });

  /* --------------------------------------------------------------------------
   * 4. Two-Phase Commit Storage Protection
   * -------------------------------------------------------------------------- */
  describe('4. Two-Phase Commit Storage Protection', () => {
    it('verifies that db.sessions and localStorage are NOT deleted if submission fails or server returns an error', async () => {
      const examId = 'exam-2pc-protect-fail';
      const studentId = 'STU-PROTECT-1';
      const now = Date.now();

      mockStorage.setItem('exaprep_student', JSON.stringify({ id: studentId, name: 'Student 1' }));
      mockStorage.setItem(`exaprep_exam_${examId}`, JSON.stringify({ answers: { '1': 'B' } }));
      mockStorage.setItem(`exaprep_violations_${examId}`, '1');
      mockStorage.setItem(`exaprep_violations_${examId}_${studentId}`, '1');

      await db.sessions.put({
        examId,
        studentId,
        answers: { '1': 'B' },
        startedAt: now,
        targetEndTime: now + 3600000,
        updatedAt: now,
      });

      mockOnline = true;

      // Mock Supabase to return a database rejection error (non-network server failure)
      vi.spyOn(supabase, 'from').mockImplementation(((table: string) => {
        if (table === 'attempts') {
          return {
            insert: () => ({
              select: () => ({
                single: async () => ({
                  data: null,
                  error: { message: 'Database validation error: Student registration expired' },
                }),
              }),
            }),
          } as any;
        }
        return originalSupabaseFrom(table);
      }) as any);

      const harness = renderHook(() => useExamPageVM(examId));

      await harness.result.handleSubmit({ '1': 'B' }, 75, {}, 1, now);

      // Submission must not transition to submitted state
      expect(harness.result.submitted).toBe(false);

      // STORAGE PROTECTION ASSERTIONS:
      // LocalStorage and db.sessions MUST NOT be deleted
      const preservedSession = await db.sessions.get(examId);
      expect(preservedSession).toBeDefined();
      expect(preservedSession?.answers['1']).toBe('B');

      expect(mockStorage.getItem(`exaprep_exam_${examId}`)).not.toBeNull();
      expect(mockStorage.getItem(`exaprep_violations_${examId}`)).toBe('1');
      expect(mockStorage.getItem(`exaprep_violations_${examId}_${studentId}`)).toBe('1');

      harness.unmount();
    });

    it('verifies that db.sessions and localStorage are deleted ONLY after online submission succeeds', async () => {
      const examId = 'exam-2pc-online-success';
      const studentId = 'STU-ONLINE-SUCCESS';
      const now = Date.now();

      mockStorage.setItem('exaprep_student', JSON.stringify({ id: studentId, name: 'Student Online' }));
      mockStorage.setItem(`exaprep_exam_${examId}`, JSON.stringify({ answers: { '1': 'A' } }));
      mockStorage.setItem(`exaprep_violations_${examId}`, '1');
      mockStorage.setItem(`exaprep_violations_${examId}_${studentId}`, '1');

      await db.sessions.put({
        examId,
        studentId,
        answers: { '1': 'A' },
        startedAt: now,
        targetEndTime: now + 3600000,
        updatedAt: now,
      });

      mockOnline = true;

      // Mock successful Supabase insertion
      vi.spyOn(supabase, 'from').mockImplementation(((table: string) => {
        if (table === 'attempts') {
          return {
            insert: () => ({
              select: () => ({
                single: async () => ({
                  data: { id: 'attempt-online-commit-001' },
                  error: null,
                }),
              }),
            }),
          } as any;
        }
        return originalSupabaseFrom(table);
      }) as any);

      const harness = renderHook(() => useExamPageVM(examId));

      await harness.result.handleSubmit({ '1': 'A' }, 90, {}, 1, now);

      // Successful state transition
      expect(harness.result.submitted).toBe(true);
      expect(harness.result.finalScore).toBe(90);

      // PHASE 2 COMMIT ASSERTIONS:
      // db.sessions and localStorage session cache must be deleted
      const deletedSession = await db.sessions.get(examId);
      expect(deletedSession).toBeUndefined();
      expect(mockStorage.getItem(`exaprep_exam_${examId}`)).toBeNull();
      expect(mockStorage.getItem(`exaprep_finished_${examId}`)).toBe('attempt-online-commit-001');

      harness.unmount();
    });

    it('verifies that db.sessions and localStorage are deleted ONLY after offline submission is successfully enqueued', async () => {
      const examId = 'exam-2pc-offline-success';
      const studentId = 'STU-OFFLINE-SUCCESS';
      const now = Date.now();

      mockStorage.setItem('exaprep_student', JSON.stringify({ id: studentId, name: 'Student Offline' }));
      mockStorage.setItem(`exaprep_exam_${examId}`, JSON.stringify({ answers: { '1': 'C' } }));
      mockStorage.setItem(`exaprep_violations_${examId}`, '0');

      await db.sessions.put({
        examId,
        studentId,
        answers: { '1': 'C' },
        startedAt: now,
        targetEndTime: now + 3600000,
        updatedAt: now,
      });

      // Browser is offline
      mockOnline = false;

      const harness = renderHook(() => useExamPageVM(examId));

      await harness.result.handleSubmit({ '1': 'C' }, 85, {}, 0, now);

      expect(harness.result.submitted).toBe(true);
      expect(harness.result.isOfflineSync).toBe(true);
      expect(harness.result.finalScore).toBe(85);

      // Enqueued in offlineSubmissions
      const pending = await db.offlineSubmissions.where('examId').equals(examId).toArray();
      expect(pending.length).toBe(1);
      expect(pending[0].status).toBe('pending');
      expect(pending[0].payload.responses).toEqual({ '1': 'C' });

      // Session cleaned up
      const deletedSession = await db.sessions.get(examId);
      expect(deletedSession).toBeUndefined();
      expect(mockStorage.getItem(`exaprep_exam_${examId}`)).toBeNull();

      harness.unmount();
    });

    it('verifies that db.sessions and localStorage are NOT deleted if offline fallback submission fails', async () => {
      const examId = 'exam-2pc-offline-fail';
      const studentId = 'STU-OFFLINE-FAIL';
      const now = Date.now();

      mockStorage.setItem('exaprep_student', JSON.stringify({ id: studentId, name: 'Student Fail' }));
      mockStorage.setItem(`exaprep_exam_${examId}`, JSON.stringify({ answers: { '1': 'D' } }));
      mockStorage.setItem(`exaprep_violations_${examId}`, '1');

      await db.sessions.put({
        examId,
        studentId,
        answers: { '1': 'D' },
        startedAt: now,
        targetEndTime: now + 3600000,
        updatedAt: now,
      });

      mockOnline = false;

      // Mock offline enqueue failure
      vi.spyOn(batchSyncManager, 'enqueueSubmission').mockRejectedValueOnce(
        new Error('IndexedDB storage quota exceeded')
      );

      const harness = renderHook(() => useExamPageVM(examId));

      await harness.result.handleSubmit({ '1': 'D' }, 60, {}, 1, now);

      expect(harness.result.submitted).toBe(false);

      // Verify db.sessions and localStorage are protected from deletion
      const preservedSession = await db.sessions.get(examId);
      expect(preservedSession).toBeDefined();
      expect(preservedSession?.answers['1']).toBe('D');
      expect(mockStorage.getItem(`exaprep_exam_${examId}`)).not.toBeNull();

      harness.unmount();
    });
  });

  /* --------------------------------------------------------------------------
   * 5. Scoped Violation Cleanup
   * -------------------------------------------------------------------------- */
  describe('5. Scoped Violation Cleanup', () => {
    it('verifies that upon successful submission, exaprep_violations_${examId} and exaprep_violations_${examId}_${studentId} are purged so future exams do not start with residual violations', async () => {
      const examId = 'exam-purge-test';
      const studentId = 'STU-PURGE-99';
      const now = Date.now();

      // Seed student identity and violations
      mockStorage.setItem('exaprep_student', JSON.stringify({ id: studentId, name: 'Student Purge' }));
      mockStorage.setItem(`exaprep_violations_${examId}`, '2');
      mockStorage.setItem(`exaprep_violations_${examId}_${studentId}`, '2');
      mockStorage.setItem(`exaprep_exam_${examId}`, JSON.stringify({ answers: { '1': 'A' } }));
      mockStorage.setItem(`exaprep_exam_${examId}_${studentId}`, JSON.stringify({ answers: { '1': 'A' } }));

      // Seed an unrelated exam violation to verify scoped cleanup specificity
      mockStorage.setItem('exaprep_violations_exam-other', '2');
      mockStorage.setItem(`exaprep_violations_exam-other_${studentId}`, '2');

      await db.sessions.put({
        examId,
        studentId,
        answers: { '1': 'A' },
        startedAt: now,
        targetEndTime: now + 3600000,
        updatedAt: now,
      });

      mockOnline = true;

      vi.spyOn(supabase, 'from').mockImplementation(((table: string) => {
        if (table === 'attempts') {
          return {
            insert: () => ({
              select: () => ({
                single: async () => ({
                  data: { id: 'attempt-online-purge-001' },
                  error: null,
                }),
              }),
            }),
          } as any;
        }
        return originalSupabaseFrom(table);
      }) as any);

      const harness = renderHook(() => useExamPageVM(examId));

      await harness.result.handleSubmit({ '1': 'A' }, 100, {}, 2, now);

      expect(harness.result.submitted).toBe(true);

      // SCOPED VIOLATION PURGE ASSERTIONS:
      // Both general and student-scoped violation tokens for examId must be purged
      expect(mockStorage.getItem(`exaprep_violations_${examId}`)).toBeNull();
      expect(mockStorage.getItem(`exaprep_violations_${examId}_${studentId}`)).toBeNull();
      expect(mockStorage.getItem(`exaprep_exam_${examId}_${studentId}`)).toBeNull();

      // Unrelated exam violations must remain intact
      expect(mockStorage.getItem('exaprep_violations_exam-other')).toBe('2');
      expect(mockStorage.getItem(`exaprep_violations_exam-other_${studentId}`)).toBe('2');

      harness.unmount();

      // VERIFY FUTURE EXAM INTEGRITY:
      // Future exam session initialized with the same examId and studentId must start with 0 violations
      const futureHarness = renderHook(() => useFocusTrackerVM(examId, undefined, studentId));

      expect(futureHarness.result.violationCount).toBe(0);
      expect(futureHarness.result.isFocused).toBe(true);

      futureHarness.unmount();
    });
  });
});

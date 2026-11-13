import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// --- Global DOM & Storage Setup for Node Environment ---
class LocalStorageMock {
  private store: Record<string, string> = {};
  getItem(key: string) { return this.store[key] || null; }
  setItem(key: string, value: string) { this.store[key] = String(value); }
  removeItem(key: string) { delete this.store[key]; }
  clear() { this.store = {}; }
}

const mockStorage = new LocalStorageMock();
let docListeners: Record<string, Function[]> = {};
let winListeners: Record<string, Function[]> = {};

(global as any).localStorage = mockStorage;
(global as any).document = {
  hidden: false,
  addEventListener: (event: string, cb: Function) => {
    docListeners[event] = docListeners[event] || [];
    docListeners[event].push(cb);
  },
  removeEventListener: (event: string, cb: Function) => {
    if (docListeners[event]) {
      docListeners[event] = docListeners[event].filter(fn => fn !== cb);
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
      winListeners[event] = winListeners[event].filter(fn => fn !== cb);
    }
  },
};

// --- React Hooks Test Harness for Node Environment ---
let stateMap = new Map<number, any>();
let refMap = new Map<number, any>();
let callbackMap = new Map<number, { fn: any; deps: any[] }>();
let prevDepsMap = new Map<number, any[] | undefined>();
let cleanupsMap = new Map<number, (() => void) | void>();
let effectQueue: Array<{ id: number; effect: () => any; deps?: any[] }> = [];

let stateIdx = 0;
let refIdx = 0;
let callbackIdx = 0;
let effectIdx = 0;
let pendingRerender = false;
let currentHookRunner: (() => any) | null = null;
let currentResult: any = null;

function runEffects() {
  const queue = [...effectQueue];
  effectQueue = [];
  for (const item of queue) {
    const prevDeps = prevDepsMap.get(item.id);
    let shouldRun = false;
    if (!prevDepsMap.has(item.id) || !item.deps) {
      shouldRun = true;
    } else if (item.deps.length !== prevDeps?.length || item.deps.some((d, i) => d !== prevDeps[i])) {
      shouldRun = true;
    }

    if (shouldRun) {
      const prevCleanup = cleanupsMap.get(item.id);
      if (typeof prevCleanup === 'function') prevCleanup();
      prevDepsMap.set(item.id, item.deps ? [...item.deps] : undefined);
      const cleanup = item.effect();
      cleanupsMap.set(item.id, cleanup);
    }
  }
}

function flushRender() {
  let loops = 0;
  while (loops < 10 && (loops === 0 || pendingRerender)) {
    loops++;
    pendingRerender = false;
    stateIdx = 0;
    refIdx = 0;
    callbackIdx = 0;
    effectIdx = 0;
    effectQueue = [];

    if (currentHookRunner) {
      currentResult = currentHookRunner();
    }
    runEffects();
  }
}

vi.mock('react', () => ({
  useState: (initial: any) => {
    const id = stateIdx++;
    if (!stateMap.has(id)) {
      stateMap.set(id, typeof initial === 'function' ? initial() : initial);
    }
    const setState = (nextVal: any) => {
      const current = stateMap.get(id);
      const computed = typeof nextVal === 'function' ? nextVal(current) : nextVal;
      stateMap.set(id, computed);
      pendingRerender = true;
      flushRender();
    };
    return [stateMap.get(id), setState];
  },
  useRef: (initial: any) => {
    const id = refIdx++;
    if (!refMap.has(id)) {
      refMap.set(id, { current: initial });
    }
    return refMap.get(id);
  },
  useCallback: (fn: any, deps: any[]) => {
    const id = callbackIdx++;
    const prev = callbackMap.get(id);
    if (!prev || deps.some((d, i) => d !== prev.deps[i])) {
      callbackMap.set(id, { fn, deps });
      return fn;
    }
    return prev.fn;
  },
  useEffect: (effect: () => any, deps?: any[]) => {
    const id = effectIdx++;
    effectQueue.push({ id, effect, deps });
  },
}));

import { useFocusTrackerVM } from '../src/viewmodels/useFocusTrackerVM';

describe('useFocusTrackerVM Viewmodel Unit & Contract Test Suite', () => {
  const rootDir = path.resolve(__dirname, '..');
  const targetFilePath = path.join(rootDir, 'src/viewmodels/useFocusTrackerVM.ts');
  let originalDateNow: typeof Date.now;
  let mockCurrentTime = 1000;

  beforeEach(() => {
    docListeners = {};
    winListeners = {};
    mockStorage.clear();
    mockCurrentTime = 1000;

    stateMap.clear();
    refMap.clear();
    callbackMap.clear();
    prevDepsMap.clear();
    cleanupsMap.clear();
    effectQueue = [];
    currentHookRunner = null;
    currentResult = null;
    pendingRerender = false;

    (global as any).document.hidden = false;

    originalDateNow = Date.now;
    Date.now = vi.fn(() => mockCurrentTime);
  });

  afterEach(() => {
    Date.now = originalDateNow;
    vi.restoreAllMocks();
  });

  function renderHookHarness(initialExamId: string, initialOnMax?: () => void) {
    let examId = initialExamId;
    let onMax = initialOnMax;

    currentHookRunner = () => useFocusTrackerVM(examId, onMax);
    flushRender();

    return {
      get result() { return currentResult; },
      rerender(newExamId: string, newOnMax?: () => void) {
        examId = newExamId;
        onMax = newOnMax;
        pendingRerender = true;
        flushRender();
      },
      unmount() {
        cleanupsMap.forEach(cleanup => {
          if (typeof cleanup === 'function') cleanup();
        });
      },
    };
  }

  /* --------------------------------------------------------------------------
   * 1. Architectural & AST Invariants
   * -------------------------------------------------------------------------- */
  describe('1. Architectural & AST Invariants', () => {
    it('enforces file line count ceiling strictly < 150 lines (Rule #5)', () => {
      expect(fs.existsSync(targetFilePath)).toBe(true);
      const content = fs.readFileSync(targetFilePath, 'utf8');
      const lines = content.split('\n');
      expect(lines.length).toBeLessThan(150);
    });

    it('contains dual-event listeners for visibilitychange and window blur', () => {
      const content = fs.readFileSync(targetFilePath, 'utf8');
      expect(content).toMatch(/document\.addEventListener\(['"]visibilitychange['"]/);
      expect(content).toMatch(/window\.addEventListener\(['"]blur['"]/);
      expect(content).toMatch(/document\.removeEventListener\(['"]visibilitychange['"]/);
      expect(content).toMatch(/window\.removeEventListener\(['"]blur['"]/);
    });

    it('contains onMaxRef and lastViolationTimeRef with 500ms debounce threshold', () => {
      const content = fs.readFileSync(targetFilePath, 'utf8');
      expect(content).toMatch(/onMaxRef\s*=\s*useRef/);
      expect(content).toMatch(/lastViolationTimeRef\s*=\s*useRef\s*\(\s*0\s*\)/);
      expect(content).toMatch(/500/);
    });

    it('enforces ANTI AUTO-DISMISS invariant (never resets isFocused to true on visibilitychange / focus)', () => {
      const content = fs.readFileSync(targetFilePath, 'utf8');
      expect(content).not.toMatch(/else\s*\{\s*setIsFocused\s*\(\s*true\s*\)\s*;\s*\}/);
      expect(content).toMatch(/acknowledgeWarning[\s\S]*setIsFocused\s*\(\s*true\s*\)/);
    });

    it('restores violations from localStorage and triggers callback if savedCount >= MAX_VIOLATIONS on mount', () => {
      const content = fs.readFileSync(targetFilePath, 'utf8');
      expect(content).toMatch(/localStorage\.getItem\(`exaprep_violations_\$\{examId\}`\)/);
      expect(content).toMatch(/savedCount\s*>=\s*MAX_VIOLATIONS/);
      expect(content).toMatch(/onMaxRef\.current\?\.(\(\))/);
    });
  });

  /* --------------------------------------------------------------------------
   * 2. Behavioral Unit Execution with Actual Hook
   * -------------------------------------------------------------------------- */
  describe('2. Behavioral Hook Lifecycle & Edge Cases', () => {
    it('debounces rapid dual events within 500ms threshold (blur + visibilitychange)', () => {
      const onMax = vi.fn();
      const harness = renderHookHarness('exam-101', onMax);

      expect(harness.result.isFocused).toBe(true);
      expect(harness.result.violationCount).toBe(0);

      // Event 1: window blur at t=1000ms
      winListeners['blur']?.[0]?.();
      expect(harness.result.isFocused).toBe(false);
      expect(harness.result.violationCount).toBe(1);
      expect(mockStorage.getItem('exaprep_violations_exam-101')).toBe('1');

      // Event 2: document hidden at t=1050ms (50ms later, within 500ms threshold)
      mockCurrentTime = 1050;
      (global as any).document.hidden = true;
      docListeners['visibilitychange']?.[0]?.();

      // Violation count must NOT increment twice
      expect(harness.result.violationCount).toBe(1);
      expect(mockStorage.getItem('exaprep_violations_exam-101')).toBe('1');

      // Event 3: window blur at t=1600ms (550ms after first event, outside threshold)
      mockCurrentTime = 1600;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(2);
      expect(mockStorage.getItem('exaprep_violations_exam-101')).toBe('2');

      harness.unmount();
    });

    it('enforces ANTI AUTO-DISMISS: returning to window does NOT restore isFocused until acknowledgeWarning()', () => {
      const harness = renderHookHarness('exam-102');

      // Trigger violation
      winListeners['blur']?.[0]?.();
      expect(harness.result.isFocused).toBe(false);

      // Student switches back to tab
      (global as any).document.hidden = false;
      docListeners['visibilitychange']?.[0]?.();

      // ANTI AUTO-DISMISS ASSERTION: modal remains locked
      expect(harness.result.isFocused).toBe(false);

      // Student clicks "Kembali ke Ujian" button
      harness.result.acknowledgeWarning();
      expect(harness.result.isFocused).toBe(true);

      harness.unmount();
    });

    it('triggers onMaxViolations and persists when reaching MAX_VIOLATIONS (3)', () => {
      const onMax = vi.fn();
      const harness = renderHookHarness('exam-103', onMax);

      // 1st violation at t=1000
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(1);
      expect(onMax).not.toHaveBeenCalled();

      // 2nd violation at t=1600
      mockCurrentTime = 1600;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(2);
      expect(onMax).not.toHaveBeenCalled();

      // 3rd violation at t=2200
      mockCurrentTime = 2200;
      winListeners['blur']?.[0]?.();
      expect(harness.result.violationCount).toBe(3);
      expect(onMax).toHaveBeenCalledTimes(1);
      expect(mockStorage.getItem('exaprep_violations_exam-103')).toBe('3');

      harness.unmount();
    });

    it('restores disqualified state on mount if saved violations >= MAX_VIOLATIONS', () => {
      mockStorage.setItem('exaprep_violations_exam-disqualified', '3');
      const onMax = vi.fn();

      const harness = renderHookHarness('exam-disqualified', onMax);

      expect(harness.result.violationCount).toBe(3);
      expect(harness.result.isFocused).toBe(false);
      expect(onMax).toHaveBeenCalledTimes(1);

      harness.unmount();
    });

    it('updates onMaxViolations via ref without re-attaching event listeners', () => {
      const onMaxInitial = vi.fn();
      const harness = renderHookHarness('exam-ref-test', onMaxInitial);

      const initialBlurListener = winListeners['blur']?.[0];
      const initialVisListener = docListeners['visibilitychange']?.[0];

      // Re-render with new callback
      const onMaxUpdated = vi.fn();
      harness.rerender('exam-ref-test', onMaxUpdated);

      // Listeners must be the exact same function references
      expect(winListeners['blur']?.[0]).toBe(initialBlurListener);
      expect(docListeners['visibilitychange']?.[0]).toBe(initialVisListener);

      // Trigger 3 violations to ensure updated callback is invoked
      mockCurrentTime = 1000;
      winListeners['blur']?.[0]?.();
      mockCurrentTime = 1600;
      winListeners['blur']?.[0]?.();
      mockCurrentTime = 2200;
      winListeners['blur']?.[0]?.();

      expect(onMaxInitial).not.toHaveBeenCalled();
      expect(onMaxUpdated).toHaveBeenCalledTimes(1);

      harness.unmount();
    });
  });
});

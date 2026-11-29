import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { CourseExercise, Question } from '@/lib/types';

type Listener = (...args: unknown[]) => void;

const stateMap = new Map<number, unknown>();
const refMap = new Map<number, { current: unknown }>();
const memoMap = new Map<number, { value: unknown; deps: unknown[] }>();
const callbackMap = new Map<number, { fn: unknown; deps: unknown[] }>();
const prevDepsMap = new Map<number, unknown[] | undefined>();
const cleanupsMap = new Map<number, (() => void) | void>();
let effectQueue: Array<{ id: number; effect: () => (() => void) | void; deps?: unknown[] }> = [];

let stateIdx = 0;
let refIdx = 0;
let memoIdx = 0;
let callbackIdx = 0;
let effectIdx = 0;
let isFlushing = false;
let pendingRerender = false;
let currentHookRunner: (() => unknown) | null = null;
let currentResult: unknown = null;

function runEffects() {
  const queue = [...effectQueue];
  effectQueue = [];
  for (const item of queue) {
    const prevDeps = prevDepsMap.get(item.id);
    let shouldRun = false;
    if (!prevDepsMap.has(item.id) || !item.deps) {
      shouldRun = true;
    } else if (
      item.deps.length !== prevDeps?.length ||
      item.deps.some((d, i) => !Object.is(d, prevDeps[i]))
    ) {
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
  if (isFlushing) {
    pendingRerender = true;
    return;
  }
  isFlushing = true;
  try {
    let loops = 0;
    while (loops < 10 && (loops === 0 || pendingRerender)) {
      loops++;
      pendingRerender = false;
      stateIdx = 0;
      refIdx = 0;
      memoIdx = 0;
      callbackIdx = 0;
      effectIdx = 0;
      effectQueue = [];

      if (currentHookRunner) {
        currentResult = currentHookRunner();
      }
      runEffects();
    }
  } finally {
    isFlushing = false;
  }
}

function resetHookHarness() {
  for (const cleanup of cleanupsMap.values()) {
    if (typeof cleanup === 'function') cleanup();
  }
  stateMap.clear();
  refMap.clear();
  memoMap.clear();
  callbackMap.clear();
  prevDepsMap.clear();
  cleanupsMap.clear();
  effectQueue = [];
  stateIdx = 0;
  refIdx = 0;
  memoIdx = 0;
  callbackIdx = 0;
  effectIdx = 0;
  isFlushing = false;
  pendingRerender = false;
  currentHookRunner = null;
  currentResult = null;
}

vi.mock('react', () => ({
  useState: (initial: unknown) => {
    const id = stateIdx++;
    if (!stateMap.has(id)) {
      stateMap.set(id, typeof initial === 'function' ? (initial as () => unknown)() : initial);
    }
    const setState = (nextVal: unknown) => {
      const current = stateMap.get(id);
      const computed =
        typeof nextVal === 'function' ? (nextVal as (prev: unknown) => unknown)(current) : nextVal;
      if (!Object.is(computed, current)) {
        stateMap.set(id, computed);
        pendingRerender = true;
        flushRender();
      }
    };
    return [stateMap.get(id), setState];
  },
  useRef: (initial: unknown) => {
    const id = refIdx++;
    if (!refMap.has(id)) {
      refMap.set(id, { current: initial });
    }
    return refMap.get(id)!;
  },
  useMemo: (factory: () => unknown, deps: unknown[]) => {
    const id = memoIdx++;
    const prev = memoMap.get(id);
    if (
      !prev ||
      !deps ||
      deps.length !== prev.deps.length ||
      deps.some((d, i) => !Object.is(d, prev.deps[i]))
    ) {
      const value = factory();
      memoMap.set(id, { value, deps: deps ? [...deps] : [] });
      return value;
    }
    return prev.value;
  },
  useCallback: (fn: unknown, deps: unknown[]) => {
    const id = callbackIdx++;
    const prev = callbackMap.get(id);
    if (!prev || !deps || deps.some((d, i) => !Object.is(d, prev.deps[i]))) {
      callbackMap.set(id, { fn, deps });
      return fn;
    }
    return prev.fn;
  },
  useEffect: (effect: () => (() => void) | void, deps?: unknown[]) => {
    const id = effectIdx++;
    effectQueue.push({ id, effect, deps });
  },
  useTransition: () => [false, (cb: () => void) => cb()],
}));

const mockResolveQuestionsFromIds = vi.fn();
const mockEnqueueCourseDelta = vi.fn();
const mockGetCourseProgressLocal = vi.fn();
const mockSaveCourseProgressLocal = vi.fn();

vi.mock('@/lib/questionResolver', () => ({
  resolveQuestionsFromIds: (...args: unknown[]) => mockResolveQuestionsFromIds(...args),
}));

vi.mock('@/lib/db', () => ({
  enqueueCourseDelta: (...args: unknown[]) => mockEnqueueCourseDelta(...args),
  getCourseProgressLocal: (...args: unknown[]) => mockGetCourseProgressLocal(...args),
  saveCourseProgressLocal: (...args: unknown[]) => mockSaveCourseProgressLocal(...args),
}));

vi.mock('@/lib/batchSyncManager', () => ({
  batchSyncManager: {
    syncCourseMilestone: vi.fn().mockResolvedValue(undefined),
  },
}));

vi.mock('@/lib/coursesMockData', () => ({
  getCourseByIdOrSlug: vi.fn().mockReturnValue(undefined),
}));

vi.mock('@/lib/parser', () => ({
  parseMarkdown: vi.fn().mockReturnValue([]),
}));

import { useOpenBookSession } from '@/components/course/openbook/useOpenBookSession';

function renderHook<T>(hookFn: () => T) {
  resetHookHarness();
  currentHookRunner = hookFn;
  flushRender();
  return {
    result: {
      get current(): T {
        return currentResult as T;
      },
    },
    unmount: () => {
      resetHookHarness();
    },
  };
}

async function act(fn: () => void | Promise<void>) {
  await fn();
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

function createDeferred<T>() {
  let resolve!: (value: T | PromiseLike<T>) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useOpenBookSession (global mode grading)', () => {
  const originalWindow = globalThis.window;
  const originalSessionStorage = globalThis.sessionStorage;
  const originalFetch = globalThis.fetch;

  let storageStore: Record<string, string>;
  let winListeners: Record<string, Listener[]>;
  let mockFetch: ReturnType<typeof vi.fn>;

  const globalQuestion: Question = {
    id: 'q-101',
    type: 'MCQ',
    body: [{ type: 'text', content: 'Berapakah percepatan gravitasi standar?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: '8.9 m/s^2' }] },
      { key: 'B', body: [{ type: 'text', content: '9.8 m/s^2' }] },
      { key: 'C', body: [{ type: 'text', content: '10.5 m/s^2' }] },
    ],
  };

  const baseExercise: CourseExercise = {
    id: 'ex-global-1',
    subchapter_id: 'sub-1',
    title: 'Latihan Global Mode',
    order_index: 1,
    question_ids: ['q-101'],
  };

  beforeEach(() => {
    storageStore = {};
    winListeners = {};

    const mockStorage = {
      getItem: vi.fn((key: string) => (key in storageStore ? storageStore[key] : null)),
      setItem: vi.fn((key: string, value: string) => {
        storageStore[key] = value;
      }),
      removeItem: vi.fn((key: string) => {
        delete storageStore[key];
      }),
      clear: vi.fn(() => {
        storageStore = {};
      }),
      key: vi.fn((idx: number) => Object.keys(storageStore)[idx] ?? null),
      get length() {
        return Object.keys(storageStore).length;
      },
    };

    const mockWindow = {
      addEventListener: vi.fn((event: string, cb: Listener) => {
        winListeners[event] = winListeners[event] || [];
        winListeners[event].push(cb);
      }),
      removeEventListener: vi.fn((event: string, cb: Listener) => {
        if (winListeners[event]) {
          winListeners[event] = winListeners[event].filter((fn) => fn !== cb);
        }
      }),
    };

    (globalThis as unknown as { window: unknown }).window = mockWindow;
    (globalThis as unknown as { sessionStorage: unknown }).sessionStorage = mockStorage;

    mockFetch = vi.fn();
    (globalThis as unknown as { fetch: unknown }).fetch = mockFetch;

    mockResolveQuestionsFromIds.mockReset();
    mockResolveQuestionsFromIds.mockResolvedValue([globalQuestion]);
    mockEnqueueCourseDelta.mockReset();
    mockEnqueueCourseDelta.mockResolvedValue(undefined);
    mockGetCourseProgressLocal.mockReset();
    mockGetCourseProgressLocal.mockResolvedValue(null);
    mockSaveCourseProgressLocal.mockReset();
    mockSaveCourseProgressLocal.mockResolvedValue(undefined);
  });

  afterEach(() => {
    resetHookHarness();
    (globalThis as unknown as { window: unknown }).window = originalWindow;
    (globalThis as unknown as { sessionStorage: unknown }).sessionStorage = originalSessionStorage;
    (globalThis as unknown as { fetch: unknown }).fetch = originalFetch;
  });

  it('calls POST /api/questions/grade in global mode, updates correctCount, and merges correctAnswer + discussion', async () => {
    const serverDiscussion = [{ type: 'text' as const, content: 'Nilai g standar adalah 9.8 m/s^2.' }];
    mockFetch.mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          results: {
            'q-101': {
              isCorrect: true,
              correctAnswer: 'B',
              explanation: serverDiscussion,
            },
          },
        },
      }),
    });

    const { result } = renderHook(() =>
      useOpenBookSession({
        courseId: 'course-1',
        subChapterId: 'sub-1',
        userId: 'user-1',
        exercise: baseExercise,
      }),
    );

    await act(async () => {});
    expect(result.current.questions).toHaveLength(1);
    expect(result.current.questions[0].correctAnswer).toBeUndefined();

    await act(async () => {
      await result.current.handleSubmitAnswer('q-101', 'B', false);
    });

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/questions/grade',
      expect.objectContaining({
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionIds: ['q-101'],
          answers: { 'q-101': 'B' },
        }),
        signal: expect.any(AbortSignal),
      }),
    );

    expect(result.current.correctCount).toBe(1);
    expect(result.current.gradedCount).toBe(1);
    expect(result.current.submittedStatus['q-101']).toBe(true);
    expect(result.current.questions[0].correctAnswer).toBe('B');
    expect(result.current.questions[0].discussion).toEqual(serverDiscussion);
    expect(mockEnqueueCourseDelta).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          questionId: 'q-101',
          selectedAnswer: 'B',
          isCorrect: true,
        }),
      }),
    );
  });

  it('handles HTTP 500 and network failure gracefully without crashing and cleans up in-flight state', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 500,
      json: async () => ({ error: 'Internal Server Error' }),
    });

    const { result } = renderHook(() =>
      useOpenBookSession({
        courseId: 'course-1',
        subChapterId: 'sub-1',
        userId: 'user-1',
        exercise: baseExercise,
      }),
    );

    await act(async () => {});

    await expect(
      act(async () => {
        await result.current.handleSubmitAnswer('q-101', 'A', false);
      }),
    ).resolves.toBeUndefined();

    expect(result.current.submittedStatus['q-101']).toBeUndefined();
    expect(result.current.correctCount).toBe(0);
    expect(result.current.questions[0].correctAnswer).toBeUndefined();
    expect(mockEnqueueCourseDelta).not.toHaveBeenCalled();

    const firstSignal = mockFetch.mock.calls[0][1].signal as AbortSignal;
    expect(firstSignal.aborted).toBe(false);

    mockFetch.mockRejectedValueOnce(new Error('Network failure'));

    await expect(
      act(async () => {
        await result.current.handleSubmitAnswer('q-101', 'A', false);
      }),
    ).resolves.toBeUndefined();

    expect(firstSignal.aborted).toBe(false);
    const secondSignal = mockFetch.mock.calls[1][1].signal as AbortSignal;
    expect(secondSignal.aborted).toBe(false);
    expect(result.current.submittedStatus['q-101']).toBeUndefined();
    expect(result.current.correctCount).toBe(0);

    mockFetch.mockResolvedValueOnce({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          results: {
            'q-101': {
              isCorrect: true,
              correctAnswer: 'B',
              explanation: [{ type: 'text', content: 'Recovered after retry' }],
            },
          },
        },
      }),
    });

    await act(async () => {
      await result.current.handleSubmitAnswer('q-101', 'B', false);
    });

    expect(secondSignal.aborted).toBe(false);
    expect(result.current.submittedStatus['q-101']).toBe(true);
    expect(result.current.correctCount).toBe(1);
    expect(result.current.questions[0].correctAnswer).toBe('B');
  });

  it('aborts the first AbortController signal on rapid double-check and applies only the latest response', async () => {
    const signals: AbortSignal[] = [];
    const firstDeferred = createDeferred<Response>();
    const secondDeferred = createDeferred<Response>();

    mockFetch.mockImplementation((_url: string, init?: RequestInit) => {
      const signal = init?.signal as AbortSignal;
      signals.push(signal);
      const deferred = signals.length === 1 ? firstDeferred : secondDeferred;

      if (signal) {
        signal.addEventListener('abort', () => {
          const abortErr = new Error('The operation was aborted.');
          abortErr.name = 'AbortError';
          deferred.reject(abortErr);
        });
      }

      return deferred.promise;
    });

    const { result } = renderHook(() =>
      useOpenBookSession({
        courseId: 'course-1',
        subChapterId: 'sub-1',
        userId: 'user-1',
        exercise: baseExercise,
      }),
    );

    await act(async () => {});

    const latestDiscussion = [{ type: 'text' as const, content: 'Jawaban terbaru diproses.' }];

    await act(async () => {
      const firstCall = result.current.handleSubmitAnswer('q-101', 'A', false);
      const secondCall = result.current.handleSubmitAnswer('q-101', 'C', false);

      expect(signals).toHaveLength(2);
      expect(signals[0].aborted).toBe(true);
      expect(signals[1].aborted).toBe(false);

      secondDeferred.resolve({
        ok: true,
        status: 200,
        json: async () => ({
          data: {
            results: {
              'q-101': {
                isCorrect: true,
                correctAnswer: 'C',
                explanation: latestDiscussion,
              },
            },
          },
        }),
      } as unknown as Response);

      await Promise.all([firstCall, secondCall]);
    });

    expect(result.current.submittedStatus['q-101']).toBe(true);
    expect(result.current.correctCount).toBe(1);
    expect(result.current.questions[0].correctAnswer).toBe('C');
    expect(result.current.questions[0].discussion).toEqual(latestDiscussion);
    expect(mockEnqueueCourseDelta).toHaveBeenCalledTimes(1);
    expect(mockEnqueueCourseDelta).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.objectContaining({
          selectedAnswer: 'C',
          isCorrect: true,
        }),
      }),
    );
  });
});

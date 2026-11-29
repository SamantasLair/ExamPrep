import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { ContentBlock, Question, QuestionRow, TestRow } from '@/lib/types';

let stateMap = new Map<number, unknown>();
let refMap = new Map<number, { current: unknown }>();
let callbackMap = new Map<number, { fn: unknown; deps: unknown[] }>();
let prevDepsMap = new Map<number, unknown[] | undefined>();
let cleanupsMap = new Map<number, (() => void) | void>();
let effectQueue: Array<{ id: number; effect: () => (() => void) | void; deps?: unknown[] }> = [];

let stateIdx = 0;
let refIdx = 0;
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
    const shouldRun =
      !prevDepsMap.has(item.id) ||
      !item.deps ||
      item.deps.length !== prevDeps?.length ||
      item.deps.some((d, i) => d !== prevDeps[i]);

    if (shouldRun) {
      const prevCleanup = cleanupsMap.get(item.id);
      if (typeof prevCleanup === 'function') {
        try {
          prevCleanup();
        } catch {
          // ignore cleanup errors in harness
        }
      }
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
  let loops = 0;
  while (loops < 20 && (loops === 0 || pendingRerender)) {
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
  isFlushing = false;
}

function resetHookHarness() {
  for (const cleanup of cleanupsMap.values()) {
    if (typeof cleanup === 'function') {
      try {
        cleanup();
      } catch {
        // ignore cleanup errors in harness
      }
    }
  }
  stateMap.clear();
  refMap.clear();
  callbackMap.clear();
  prevDepsMap.clear();
  cleanupsMap.clear();
  effectQueue = [];
  stateIdx = 0;
  refIdx = 0;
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
      if (computed !== current) {
        stateMap.set(id, computed);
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
    return refMap.get(id);
  },
  useCallback: (fn: unknown, deps: unknown[]) => {
    const id = callbackIdx++;
    const prev = callbackMap.get(id);
    if (!prev || !deps || deps.some((d, i) => d !== prev.deps[i])) {
      callbackMap.set(id, { fn, deps });
      return fn;
    }
    return prev.fn;
  },
  useEffect: (effect: () => (() => void) | void, deps?: unknown[]) => {
    const id = effectIdx++;
    effectQueue.push({ id, effect, deps });
  },
}));

vi.mock('@/lib/supabase', () => ({
  isLocalLanMode: false,
  isMockMode: false,
  supabase: {
    from: vi.fn(),
  },
}));

import { useAdminTests } from '@/viewmodels/admin/useAdminTests';
import { useBankSoalVM } from '@/viewmodels/useBankSoalVM';
import { getPromptSnippet } from '@/components/admin/bankSoal/bankSoalUtils';

function renderHook<T>(hookFn: () => T) {
  resetHookHarness();
  currentHookRunner = hookFn;
  flushRender();
  return {
    get result(): T {
      return currentResult as T;
    },
  };
}

function makeTextResponse(status: number, rawBody: string): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    text: vi.fn().mockResolvedValue(rawBody),
    json: vi.fn().mockImplementation(async () => JSON.parse(rawBody)),
  } as unknown as Response;
}

function makeJsonResponse(status: number, body: unknown): Response {
  return makeTextResponse(status, JSON.stringify(body));
}

function createDeferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const sampleTestForm = {
  examTitle: 'Tryout SNBT Resilience',
  examDescription: 'Deskripsi uji',
  rawMarkdown: '## Soal 1\n1+1=?\nA. 1\nB. 2\nJawaban: B',
  duration: 60,
  passingGrade: 600,
  startAt: '',
  endAt: '',
  showAnswer: true,
  immediateFeedback: false,
  enableTipPenalty: false,
  penaltyTheoryConfig: '{}',
  penaltyPracticeConfig: '{}',
};

const sampleQuestions: Question[] = [
  {
    id: 1,
    type: 'MCQ',
    body: [{ type: 'text', content: '1+1=?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: '1' }] },
      { key: 'B', body: [{ type: 'text', content: '2' }] },
    ],
    correctAnswer: 'B',
  },
];

describe('Admin Resilience Suite', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    fetchMock = vi.fn().mockResolvedValue(makeJsonResponse(200, { data: [], count: 0 }));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    resetHookHarness();
    vi.unstubAllGlobals();
  });

  describe('1. Null, undefined, and malformed API payloads resolve to safe defaults', () => {
    it('getPromptSnippet handles null, undefined, and non-array inputs without TypeError', () => {
      expect(() => getPromptSnippet(null as unknown as ContentBlock[])).not.toThrow();
      expect(getPromptSnippet(null as unknown as ContentBlock[])).toBe('');
      expect(getPromptSnippet(undefined)).toBe('');
      expect(getPromptSnippet({} as unknown as ContentBlock[])).toBe('');
      expect(getPromptSnippet([{ type: 'text', content: 'Soal Matematika' }])).toBe('Soal Matematika');
    });

    it('useAdminTests.loadTests resolves { data: null }, { data: undefined }, and malformed JSON to empty array', async () => {
      const hook = renderHook(() => useAdminTests());

      fetchMock.mockResolvedValueOnce(makeJsonResponse(200, { data: null }));
      await hook.result.loadTests();
      expect(hook.result.testList).toEqual([]);
      expect(hook.result.saveMsg).toBe('');

      fetchMock.mockResolvedValueOnce(makeJsonResponse(200, {}));
      await hook.result.loadTests();
      expect(hook.result.testList).toEqual([]);

      fetchMock.mockResolvedValueOnce(makeTextResponse(200, '{invalid-json'));
      await hook.result.loadTests();
      expect(hook.result.testList).toEqual([]);
    });

    it('useBankSoalVM.loadQuestions resolves { data: null } and malformed JSON to empty list with loading=false', async () => {
      const hook = renderHook(() => useBankSoalVM());
      await Promise.resolve();

      fetchMock.mockResolvedValueOnce(makeJsonResponse(200, { data: null, count: null }));
      await hook.result.loadQuestions(1);
      expect(hook.result.questionsList).toEqual([]);
      expect(hook.result.totalQuestions).toBe(0);
      expect(hook.result.loading).toBe(false);
      expect(hook.result.errorMsg).toBe('');

      fetchMock.mockResolvedValueOnce(makeTextResponse(200, 'not-json-at-all'));
      await hook.result.loadQuestions(1);
      expect(hook.result.questionsList).toEqual([]);
      expect(hook.result.totalQuestions).toBe(0);
      expect(hook.result.loading).toBe(false);
    });
  });

  describe('2. Race condition guard discards slow out-of-order fetch responses', () => {
    it('useAdminTests.loadTests discards stale slow response in favor of newer request', async () => {
      const hook = renderHook(() => useAdminTests());

      const slowDeferred = createDeferred<Response>();
      const fastDeferred = createDeferred<Response>();

      fetchMock
        .mockReturnValueOnce(slowDeferred.promise)
        .mockReturnValueOnce(fastDeferred.promise);

      const slowReq = hook.result.loadTests();
      const fastReq = hook.result.loadTests();

      const freshTests: TestRow[] = [
        { id: 'test-new', title: 'Ujian Terbaru' } as TestRow,
      ];
      const staleTests: TestRow[] = [
        { id: 'test-old', title: 'Ujian Lama' } as TestRow,
      ];

      fastDeferred.resolve(makeJsonResponse(200, { data: freshTests }));
      await fastReq;
      expect(hook.result.testList).toEqual(freshTests);

      slowDeferred.resolve(makeJsonResponse(200, { data: staleTests }));
      await slowReq;
      expect(hook.result.testList).toEqual(freshTests);
    });

    it('useBankSoalVM.loadQuestions discards stale slow response in favor of newer request', async () => {
      const hook = renderHook(() => useBankSoalVM());
      await Promise.resolve();

      const slowDeferred = createDeferred<Response>();
      const fastDeferred = createDeferred<Response>();

      fetchMock
        .mockReturnValueOnce(slowDeferred.promise)
        .mockReturnValueOnce(fastDeferred.promise);

      const slowReq = hook.result.loadQuestions(1, 'lama');
      const fastReq = hook.result.loadQuestions(2, 'baru');

      const freshRows: QuestionRow[] = [
        { id: 'q-new', type: 'MCQ', body: 'Soal Baru', created_at: '2026-01-02T00:00:00Z' } as QuestionRow,
      ];
      const staleRows: QuestionRow[] = [
        { id: 'q-old', type: 'MCQ', body: 'Soal Lama', created_at: '2026-01-01T00:00:00Z' } as QuestionRow,
      ];

      fastDeferred.resolve(makeJsonResponse(200, { data: freshRows, count: 1 }));
      await fastReq;
      expect(hook.result.questionsList).toEqual(freshRows);
      expect(hook.result.currentPage).toBe(2);
      expect(hook.result.loading).toBe(false);

      slowDeferred.resolve(makeJsonResponse(200, { data: staleRows, count: 99 }));
      await slowReq;
      expect(hook.result.questionsList).toEqual(freshRows);
      expect(hook.result.totalQuestions).toBe(1);
      expect(hook.result.currentPage).toBe(2);
      expect(hook.result.loading).toBe(false);
    });
  });

  describe('3. Network throw, HTTP 500, and non-JSON error bodies reset loading/saving and set clean error state', () => {
    it('useAdminTests.loadTests handles network throw, HTTP 500 JSON, and HTTP 502 non-JSON cleanly', async () => {
      const hook = renderHook(() => useAdminTests());

      fetchMock.mockRejectedValueOnce(new Error('Network offline'));
      await hook.result.loadTests();
      expect(hook.result.saveMsg).toBe('Network offline');

      fetchMock.mockResolvedValueOnce(makeJsonResponse(500, { error: 'Internal Server Error' }));
      await hook.result.loadTests();
      expect(hook.result.saveMsg).toBe('Internal Server Error');

      fetchMock.mockResolvedValueOnce(makeTextResponse(502, '<html>502 Bad Gateway</html>'));
      await hook.result.loadTests();
      expect(hook.result.saveMsg).toBe('Gagal memuat daftar ujian (HTTP 502).');
    });

    it('useAdminTests.handleSaveTest catches network throw and HTTP 500 non-JSON while resetting saving=false', async () => {
      const hook = renderHook(() => useAdminTests());

      fetchMock.mockRejectedValueOnce(new Error('ECONNRESET'));
      await hook.result.handleSaveTest(null, sampleTestForm, sampleQuestions);
      expect(hook.result.saving).toBe(false);
      expect(hook.result.saveMsg).toBe('ECONNRESET');

      fetchMock.mockResolvedValueOnce(makeTextResponse(500, 'Internal Server Error plain text'));
      await hook.result.handleSaveTest(null, sampleTestForm, sampleQuestions);
      expect(hook.result.saving).toBe(false);
      expect(hook.result.saveMsg).toBe('Gagal menyimpan ujian (HTTP 500).');
    });

    it('useBankSoalVM.loadQuestions catches network throw, HTTP 500 JSON, and HTTP 500 non-JSON with loading=false', async () => {
      const hook = renderHook(() => useBankSoalVM());
      await Promise.resolve();

      fetchMock.mockRejectedValueOnce(new Error('Failed to fetch'));
      await hook.result.loadQuestions(1);
      expect(hook.result.loading).toBe(false);
      expect(hook.result.errorMsg).toBe('Failed to fetch');

      fetchMock.mockResolvedValueOnce(makeJsonResponse(500, { error: 'Database timeout' }));
      await hook.result.loadQuestions(1);
      expect(hook.result.loading).toBe(false);
      expect(hook.result.errorMsg).toBe('Database timeout');

      fetchMock.mockResolvedValueOnce(makeTextResponse(500, '<html>Server Error</html>'));
      await hook.result.loadQuestions(1);
      expect(hook.result.loading).toBe(false);
      expect(hook.result.errorMsg).toBe('HTTP 500');
    });
  });
});

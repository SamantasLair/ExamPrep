import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Question } from '@/lib/types';

let stateMap = new Map<number, unknown>();
let callbackMap = new Map<number, { fn: unknown; deps: unknown[] }>();
let stateIdx = 0;
let callbackIdx = 0;
let currentHookRunner: (() => unknown) | null = null;
let currentResult: unknown = null;

function flushRender() {
  stateIdx = 0;
  callbackIdx = 0;
  if (currentHookRunner) {
    currentResult = currentHookRunner();
  }
}

function resetHookHarness() {
  stateMap.clear();
  callbackMap.clear();
  stateIdx = 0;
  callbackIdx = 0;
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
      const computed = typeof nextVal === 'function' ? (nextVal as (prev: unknown) => unknown)(current) : nextVal;
      if (computed !== current) {
        stateMap.set(id, computed);
        flushRender();
      }
    };
    return [stateMap.get(id), setState];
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
}));

const { limitMock, orderMock, selectMock, insertMock, updateMock, deleteMock, fromMock } = vi.hoisted(() => {
  const limitMock = vi.fn();
  const orderMock = vi.fn(() => ({ limit: limitMock }));
  const selectMock = vi.fn(() => ({ order: orderMock }));
  const insertMock = vi.fn();
  const updateMock = vi.fn();
  const deleteMock = vi.fn();
  const fromMock = vi.fn(() => ({
    select: selectMock,
    insert: insertMock,
    update: updateMock,
    delete: deleteMock,
  }));
  return { limitMock, orderMock, selectMock, insertMock, updateMock, deleteMock, fromMock };
});

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: fromMock,
  },
}));

import { useAdminTests } from '@/viewmodels/admin/useAdminTests';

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

function makeFetchResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: vi.fn().mockResolvedValue(body),
  } as unknown as Response;
}

const baseTestData = {
  examTitle: 'Tryout UTBK SNBT 2026',
  examDescription: 'Simulasi penalaran umum',
  rawMarkdown: '## Soal 1\nBerapa 1+1?\nA. 1\nB. 2\nJawaban: B',
  duration: 90,
  passingGrade: 650,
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
    body: [{ type: 'text', content: 'Berapa 1+1?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: '1' }] },
      { key: 'B', body: [{ type: 'text', content: '2' }] },
    ],
    correctAnswer: 'B',
  },
];

describe('useAdminTests', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let confirmMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.clearAllMocks();
    resetHookHarness();
    limitMock.mockResolvedValue({ data: [{ id: 'test-1' }], error: null });
    fetchMock = vi.fn().mockResolvedValue(makeFetchResponse(201, { data: [{ id: 'test-1' }], error: null }));
    confirmMock = vi.fn(() => true);
    vi.stubGlobal('fetch', fetchMock);
    vi.stubGlobal('window', { confirm: confirmMock });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('calls POST /api/admin/tests with explicit boolean enable_proctoring: false when unset on insert', async () => {
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleSaveTest(null, { ...baseTestData }, sampleQuestions);

    expect(insertMock).not.toHaveBeenCalled();
    expect(updateMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/admin/tests');
    expect(init.method).toBe('POST');
    const parsedBody = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(parsedBody.enable_proctoring).toBe(false);
    expect(typeof parsedBody.enable_proctoring).toBe('boolean');
    expect(harness.result.saveMsg).toBe('Ujian berhasil disimpan.');
    expect(harness.result.saving).toBe(false);
  });

  it('calls POST /api/admin/tests with enable_proctoring: true when explicitly enabled on insert', async () => {
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleSaveTest(
      null,
      { ...baseTestData, enableProctoring: true },
      sampleQuestions
    );

    expect(insertMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/admin/tests');
    expect(init.method).toBe('POST');
    const parsedBody = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(parsedBody.enable_proctoring).toBe(true);
    expect(harness.result.saveMsg).toBe('Ujian berhasil disimpan.');
  });

  it('calls PATCH /api/admin/tests with id and explicit boolean enable_proctoring: false when unset on update', async () => {
    fetchMock.mockResolvedValueOnce(makeFetchResponse(200, { data: [{ id: 'test-123' }], error: null }));
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleSaveTest('test-123', { ...baseTestData }, sampleQuestions);

    expect(updateMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/admin/tests');
    expect(init.method).toBe('PATCH');
    const parsedBody = JSON.parse(init.body as string) as Record<string, unknown>;
    expect(parsedBody.id).toBe('test-123');
    expect(parsedBody.enable_proctoring).toBe(false);
    expect(typeof parsedBody.enable_proctoring).toBe('boolean');
    expect(harness.result.saveMsg).toBe('Ujian berhasil disimpan.');
  });

  it('surfaces HTTP 400 error message via saveMsg on POST without calling onSuccess', async () => {
    const schemaErrorMsg = "Could not find the 'enable_proctoring' column of 'tests' in the schema cache";
    fetchMock.mockResolvedValueOnce(makeFetchResponse(400, { data: null, error: schemaErrorMsg }));

    const onSuccess = vi.fn();
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleSaveTest(
      null,
      { ...baseTestData, enableProctoring: true },
      sampleQuestions,
      onSuccess
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(harness.result.saveMsg).toBe(schemaErrorMsg);
    expect(harness.result.saving).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('surfaces HTTP 401 error message via saveMsg on PATCH without calling onSuccess', async () => {
    const authErrorMsg = 'Unauthorized: Admin session required';
    fetchMock.mockResolvedValueOnce(makeFetchResponse(401, { data: null, error: authErrorMsg }));

    const onSuccess = vi.fn();
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleSaveTest(
      'test-123',
      { ...baseTestData, enableProctoring: false },
      sampleQuestions,
      onSuccess
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(harness.result.saveMsg).toBe(authErrorMsg);
    expect(harness.result.saving).toBe(false);
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('calls DELETE /api/admin/tests and reloads tests instead of direct supabase delete', async () => {
    fetchMock.mockResolvedValueOnce(makeFetchResponse(200, { data: null, error: null }));
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleDeleteTest('test-123');

    expect(confirmMock).toHaveBeenCalledTimes(1);
    expect(deleteMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('/api/admin/tests');
    expect(init.method).toBe('DELETE');
    expect(JSON.parse(init.body as string)).toEqual({ id: 'test-123' });
    expect(fromMock).toHaveBeenCalledWith('tests');
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(harness.result.saveMsg).toBe('');
  });

  it('surfaces HTTP 401 error message via saveMsg on DELETE and skips reload', async () => {
    const authErrorMsg = 'Unauthorized: Admin session required';
    fetchMock.mockResolvedValueOnce(makeFetchResponse(401, { error: authErrorMsg }));
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleDeleteTest('test-123');

    expect(deleteMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(harness.result.saveMsg).toBe(authErrorMsg);
    expect(selectMock).not.toHaveBeenCalled();
  });

  it('surfaces HTTP 400 error message via saveMsg on DELETE and skips reload', async () => {
    const badRequestMsg = 'Invalid test id';
    fetchMock.mockResolvedValueOnce(makeFetchResponse(400, { error: badRequestMsg }));
    const harness = renderHook(() => useAdminTests());

    await harness.result.handleDeleteTest('');

    expect(deleteMock).not.toHaveBeenCalled();
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(harness.result.saveMsg).toBe(badRequestMsg);
    expect(selectMock).not.toHaveBeenCalled();
  });
});

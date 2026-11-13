import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { mockSupabaseClient, resetMockData } from '@/lib/mockSupabase';

// --- Lightweight React Hooks Test Harness for Node Environment ---
let stateMap = new Map<number, any>();
let callbackMap = new Map<number, { fn: any; deps: any[] }>();
let prevDepsMap = new Map<number, any[] | undefined>();
let cleanupsMap = new Map<number, (() => void) | void>();
let effectQueue: Array<{ id: number; effect: () => any; deps?: any[] }> = [];

let stateIdx = 0;
let callbackIdx = 0;
let effectIdx = 0;
let isFlushing = false;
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
      if (typeof prevCleanup === 'function') {
        try { prevCleanup(); } catch { /* ignore */ }
      }
      prevDepsMap.set(item.id, item.deps ? [...item.deps] : undefined);
      try {
        const cleanup = item.effect();
        cleanupsMap.set(item.id, cleanup);
      } catch (err) {
        console.error('Effect execution error:', err);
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
  cleanupsMap.forEach(cleanup => {
    if (typeof cleanup === 'function') {
      try { cleanup(); } catch { /* ignore */ }
    }
  });
  stateMap.clear();
  callbackMap.clear();
  prevDepsMap.clear();
  cleanupsMap.clear();
  effectQueue = [];
  stateIdx = 0;
  callbackIdx = 0;
  effectIdx = 0;
  pendingRerender = false;
  isFlushing = false;
  currentHookRunner = null;
  currentResult = null;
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
      if (computed !== current) {
        stateMap.set(id, computed);
        pendingRerender = true;
        flushRender();
      }
    };
    return [stateMap.get(id), setState];
  },
  useCallback: (fn: any, deps: any[]) => {
    const id = callbackIdx++;
    const prev = callbackMap.get(id);
    if (!prev || !deps || deps.some((d, i) => d !== prev.deps[i])) {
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

import { useBankSoalVM } from '@/viewmodels/useBankSoalVM';

function renderHook<T>(hookFn: () => T) {
  resetHookHarness();
  currentHookRunner = hookFn;
  flushRender();
  return {
    get result(): T {
      return currentResult;
    },
    rerender() {
      pendingRerender = true;
      flushRender();
    }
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

describe('useBankSoalVM Unit & Integration Test Suite', () => {
  beforeEach(() => {
    resetMockData();
    resetHookHarness();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debounces searchTerm by 300ms before triggering loadQuestions on micro keystrokes', async () => {
    const harness = renderHook(() => useBankSoalVM());

    // Wait for initial load
    await waitFor(() => harness.result.questionsList.length > 0);
    const initialCount = harness.result.questionsList.length;
    expect(initialCount).toBeGreaterThan(0);
    expect(harness.result.searchTerm).toBe('');
    expect(harness.result.debouncedSearchTerm).toBe('');

    // Simulate micro keystrokes in rapid succession (under 300ms intervals)
    harness.result.setSearchTerm('P');
    expect(harness.result.searchTerm).toBe('P');
    expect(harness.result.debouncedSearchTerm).toBe(''); // Not updated yet

    await new Promise((r) => setTimeout(r, 100));
    harness.result.setSearchTerm('Pe');
    expect(harness.result.searchTerm).toBe('Pe');
    expect(harness.result.debouncedSearchTerm).toBe(''); // Reset debounce timer

    await new Promise((r) => setTimeout(r, 100));
    harness.result.setSearchTerm('Pena');
    expect(harness.result.searchTerm).toBe('Pena');
    expect(harness.result.debouncedSearchTerm).toBe(''); // Still debouncing

    // Wait for debounce timer (300ms) to fire
    await waitFor(() => harness.result.debouncedSearchTerm === 'Pena', 600);
    expect(harness.result.debouncedSearchTerm).toBe('Pena');

    // Wait for query to complete with debounced search term
    await waitFor(() => harness.result.loading === false);
    // Verified that all returned questions contain 'Pena' (e.g. Penalaran)
    expect(harness.result.questionsList.length).toBeGreaterThan(0);
    for (const q of harness.result.questionsList) {
      expect(q.body.toLowerCase()).toContain('pena');
    }
  });

  it('preserves and updates selected questions across different pagination pages on handleBulkApplyLabels', async () => {
    const harness = renderHook(() => useBankSoalVM());

    // 1. Initial Page 1 load with itemsPerPage = 5
    harness.result.setItemsPerPage(5);
    await waitFor(() => harness.result.questionsList.length === 5 && harness.result.currentPage === 1);
    
    const page1Question = harness.result.questionsList[0];
    const page1QuestionId = page1Question.id;
    
    // Select question from page 1
    harness.result.toggleSelection(page1QuestionId);
    expect(harness.result.selectedIds).toContain(page1QuestionId);

    // 2. Navigate to Page 2
    harness.result.handleNextPage();
    await waitFor(() => harness.result.currentPage === 2 && harness.result.questionsList.length === 5);

    const page2Question = harness.result.questionsList[0];
    const page2QuestionId = page2Question.id;
    expect(page2QuestionId).not.toBe(page1QuestionId);

    // Select question from page 2
    harness.result.toggleSelection(page2QuestionId);
    expect(harness.result.selectedIds).toEqual([page1QuestionId, page2QuestionId]);

    // Currently on page 2: questionsList does NOT contain page1Question
    expect(harness.result.questionsList.some(q => q.id === page1QuestionId)).toBe(false);

    // 3. Apply bulk labels to both selected items
    await harness.result.handleBulkApplyLabels({
      difficulty: ['Sulit'],
      subject: ['Komputasi Lanjut']
    });

    // Cart is cleared
    expect(harness.result.selectedIds).toHaveLength(0);

    // 4. Verify in Supabase store that BOTH page 1 and page 2 questions were updated
    const { data: updatedQuestions, error } = await mockSupabaseClient
      .from('questions')
      .select('*')
      .in('id', [page1QuestionId, page2QuestionId]);

    expect(error).toBeNull();
    expect(updatedQuestions).toHaveLength(2);

    const updatedP1 = updatedQuestions?.find((q: any) => q.id === page1QuestionId);
    const updatedP2 = updatedQuestions?.find((q: any) => q.id === page2QuestionId);

    expect(updatedP1?.labels?.difficulty).toContain('Sulit');
    expect(updatedP1?.labels?.subject).toContain('Komputasi Lanjut');

    expect(updatedP2?.labels?.difficulty).toContain('Sulit');
    expect(updatedP2?.labels?.subject).toContain('Komputasi Lanjut');
  });

  it('refines JSONB filterLabels query handling for difficulty, ageRange, and subject', async () => {
    const harness = renderHook(() => useBankSoalVM());

    await waitFor(() => harness.result.questionsList.length > 0);

    // Filter by difficulty = ['Sulit']
    harness.result.setFilterLabels({
      difficulty: ['Sulit'],
      ageRange: [],
      subject: []
    });

    await waitFor(() => harness.result.loading === false && harness.result.questionsList.length > 0);
    for (const q of harness.result.questionsList) {
      expect(q.labels?.difficulty).toContain('Sulit');
    }

    // Filter by subject = ['Pemecahan Masalah']
    harness.result.setFilterLabels({
      difficulty: [],
      ageRange: [],
      subject: ['Pemecahan Masalah']
    });

    await waitFor(() => harness.result.loading === false && harness.result.questionsList.length > 0);
    for (const q of harness.result.questionsList) {
      expect(q.labels?.subject).toContain('Pemecahan Masalah');
    }

    // Filter by ageRange = ['SMA / UTBK']
    harness.result.setFilterLabels({
      difficulty: [],
      ageRange: ['SMA / UTBK'],
      subject: []
    });

    await waitFor(() => harness.result.loading === false && harness.result.questionsList.length > 0);
    for (const q of harness.result.questionsList) {
      expect(q.labels?.ageRange).toContain('SMA / UTBK');
    }
  });
});

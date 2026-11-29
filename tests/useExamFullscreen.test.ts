import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

type Listener = (...args: unknown[]) => void;

const stateMap = new Map<number, unknown>();
const refMap = new Map<number, { current: unknown }>();
const callbackMap = new Map<number, { fn: unknown; deps: unknown[] }>();
const prevDepsMap = new Map<number, unknown[] | undefined>();
const cleanupsMap = new Map<number, (() => void) | void>();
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
    let shouldRun = false;
    if (!prevDepsMap.has(item.id) || !item.deps) {
      shouldRun = true;
    } else if (
      item.deps.length !== prevDeps?.length ||
      item.deps.some((d, i) => d !== prevDeps[i])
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

import { useExamFullscreen } from '@/components/exam/parts/useExamFullscreen';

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
}

describe('useExamFullscreen', () => {
  const originalDocument = globalThis.document;
  let docListeners: Record<string, Listener[]>;
  let mockDocument: {
    fullscreenElement: Element | null;
    documentElement: {
      requestFullscreen?: () => Promise<void>;
    };
    exitFullscreen?: () => Promise<void>;
    addEventListener: (event: string, cb: Listener) => void;
    removeEventListener: (event: string, cb: Listener) => void;
    dispatchEvent: (event: { type: string }) => void;
  };

  beforeEach(() => {
    docListeners = {};
    mockDocument = {
      fullscreenElement: null,
      documentElement: {
        requestFullscreen: vi.fn().mockResolvedValue(undefined),
      },
      exitFullscreen: vi.fn().mockResolvedValue(undefined),
      addEventListener: vi.fn((event: string, cb: Listener) => {
        docListeners[event] = docListeners[event] || [];
        docListeners[event].push(cb);
      }),
      removeEventListener: vi.fn((event: string, cb: Listener) => {
        if (docListeners[event]) {
          docListeners[event] = docListeners[event].filter((fn) => fn !== cb);
        }
      }),
      dispatchEvent: (event: { type: string }) => {
        const listeners = docListeners[event.type] || [];
        for (const cb of [...listeners]) {
          cb(event);
        }
      },
    };
    (globalThis as unknown as { document: unknown }).document = mockDocument;
  });

  afterEach(() => {
    resetHookHarness();
    (globalThis as unknown as { document: unknown }).document = originalDocument;
  });

  it('sets fullscreenDenied=true and isFullscreen=false when requestFullscreen rejects', async () => {
    mockDocument.documentElement.requestFullscreen = vi
      .fn()
      .mockRejectedValue(new Error('Permission denied'));

    const { result } = renderHook(() => useExamFullscreen());

    expect(result.current.isFullscreen).toBe(false);
    expect(result.current.fullscreenDenied).toBe(false);

    await act(() => {
      result.current.toggleFullscreen();
    });

    expect(result.current.fullscreenDenied).toBe(true);
    expect(result.current.isFullscreen).toBe(false);
  });

  it('sets fullscreenDenied=true and isFullscreen=false when requestFullscreen is unsupported', async () => {
    mockDocument.documentElement.requestFullscreen = undefined;

    const { result } = renderHook(() => useExamFullscreen());

    await act(() => {
      result.current.toggleFullscreen();
    });

    expect(result.current.fullscreenDenied).toBe(true);
    expect(result.current.isFullscreen).toBe(false);
  });

  it('tracks fullscreen entry and ESC exit via fullscreenchange without setting fullscreenDenied', async () => {
    const { result } = renderHook(() => useExamFullscreen());

    await act(() => {
      result.current.toggleFullscreen();
    });

    mockDocument.fullscreenElement = mockDocument.documentElement as unknown as Element;
    await act(() => {
      mockDocument.dispatchEvent({ type: 'fullscreenchange' });
    });

    expect(result.current.isFullscreen).toBe(true);
    expect(result.current.fullscreenDenied).toBe(false);
    expect(result.current.exitCount).toBe(0);

    mockDocument.fullscreenElement = null;
    await act(() => {
      mockDocument.dispatchEvent({ type: 'fullscreenchange' });
    });

    expect(result.current.isFullscreen).toBe(false);
    expect(result.current.exitCount).toBe(1);
    expect(result.current.fullscreenDenied).toBe(false);
  });

  it('sets fullscreenBypassed=true when continueWithoutFullscreen is called', async () => {
    const { result } = renderHook(() => useExamFullscreen());

    expect(result.current.fullscreenBypassed).toBe(false);

    await act(() => {
      result.current.continueWithoutFullscreen();
    });

    expect(result.current.fullscreenBypassed).toBe(true);
  });
});

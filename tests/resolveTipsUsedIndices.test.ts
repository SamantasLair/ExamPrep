import { describe, it, expect, beforeEach, vi } from 'vitest';
import type { Question } from '@/lib/types';

vi.mock('@/lib/db', () => ({
  db: {
    sessions: {
      get: vi.fn(),
    },
  },
}));

import { db } from '@/lib/db';
import { resolveTipsUsedIndices } from '@/viewmodels/useExamPageVM';

function createLocalStorageMock() {
  let store: Record<string, string> = {};
  return {
    getItem: (key: string) => (key in store ? store[key] : null),
    setItem: (key: string, value: string) => {
      store[key] = String(value);
    },
    removeItem: (key: string) => {
      delete store[key];
    },
    clear: () => {
      store = {};
    },
  };
}

const localStorageMock = createLocalStorageMock();
vi.stubGlobal('localStorage', localStorageMock);
vi.stubGlobal('window', { localStorage: localStorageMock });

const sampleQuestions: Question[] = [
  {
    id: '1',
    type: 'MCQ',
    body: [{ type: 'text', content: 'Sample question' }],
    tips: [
      { type: 'THEORY', content: [{ type: 'text', content: 'Theory tip 1' }] },
      { type: 'THEORY', content: [{ type: 'text', content: 'Theory tip 2' }] },
      { type: 'THEORY', content: [{ type: 'text', content: 'Theory tip 3 (-30%)' }] },
      { type: 'PRACTICE', content: [{ type: 'text', content: 'Practice tip 1' }] },
    ],
  },
];

describe('resolveTipsUsedIndices', () => {
  const examId = 'exam-tips-test';
  const getSessionMock = vi.mocked(db.sessions.get);

  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it('returns exact non-sequential tip index from localStorage when Dexie session is empty', async () => {
    getSessionMock.mockResolvedValueOnce(undefined);
    localStorage.setItem(
      `exaprep_exam_${examId}`,
      JSON.stringify({ tipsUsed: { '1': [2] } })
    );

    const result = await resolveTipsUsedIndices(
      examId,
      { '1': { theory: 1, practice: 0 } },
      sampleQuestions
    );

    expect(getSessionMock).toHaveBeenCalledWith(examId);
    expect(result).toEqual({ '1': [2] });
    expect(result['1']).not.toEqual([0]);
  });

  it('falls back to reconstructing indices from theory and practice counts when both Dexie and localStorage are empty', async () => {
    getSessionMock.mockResolvedValueOnce(undefined);

    const result = await resolveTipsUsedIndices(
      examId,
      { '1': { theory: 2, practice: 1 } },
      sampleQuestions
    );

    expect(result).toEqual({ '1': [0, 1, 3] });
  });

  it('prefers Dexie session tipsUsed over localStorage when both are present', async () => {
    getSessionMock.mockResolvedValueOnce({
      examId,
      answers: {},
      tipsUsed: { '1': [1] },
      timeLeft: 1200,
      startedAt: Date.now(),
      updatedAt: Date.now(),
    });
    localStorage.setItem(
      `exaprep_exam_${examId}`,
      JSON.stringify({ tipsUsed: { '1': [2] } })
    );

    const result = await resolveTipsUsedIndices(
      examId,
      { '1': { theory: 1, practice: 0 } },
      sampleQuestions
    );

    expect(result).toEqual({ '1': [1] });
  });
});

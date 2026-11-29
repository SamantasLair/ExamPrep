import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
  mockAttemptsMaybeSingle,
  mockTestsMaybeSingle,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockAttemptsMaybeSingle = vi.fn();
  const mockTestsMaybeSingle = vi.fn();

  const createChain = (maybeSingleFn: ReturnType<typeof vi.fn>) => {
    const chain = {
      select: vi.fn(),
      eq: vi.fn(),
      order: vi.fn(),
      limit: vi.fn(),
      maybeSingle: maybeSingleFn,
    };
    chain.select.mockReturnValue(chain);
    chain.eq.mockReturnValue(chain);
    chain.order.mockReturnValue(chain);
    chain.limit.mockReturnValue(chain);
    return chain;
  };

  const mockFrom = vi.fn((table: string) => {
    if (table === 'attempts') {
      return createChain(mockAttemptsMaybeSingle);
    }
    if (table === 'tests') {
      return createChain(mockTestsMaybeSingle);
    }
    return createChain(vi.fn());
  });

  return {
    mockAttemptsMaybeSingle,
    mockTestsMaybeSingle,
    mockFrom,
    mockGetSupabaseAdmin: vi.fn(() => ({ from: mockFrom })),
  };
});

vi.mock('server-only', () => ({}));

vi.mock('@/lib/supabase', () => ({
  isLocalLanMode: false,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { GET } from '@/app/api/exam/[id]/review/route';

const SAMPLE_MARKDOWN = `# Q1 (PILGAN)
Berapakah hasil dari 2 + 2?
[[A]] 3
[[B]] 4
[[C]] 5
ANSWER: B
DISCUSSION: Karena 2 + 2 = 4.`;

function makeRequest(url: string) {
  return new NextRequest(url, { method: 'GET' });
}

function makeContext(id = 'test-1') {
  return { params: Promise.resolve({ id }) };
}

describe('/api/exam/[id]/review GET route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 400 when studentId is missing', async () => {
    const req = makeRequest('http://localhost/api/exam/test-1/review');
    const res = await GET(req, makeContext('test-1'));
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toContain('studentId');
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });

  it('returns 403 when student has no completed attempt', async () => {
    mockAttemptsMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const req = makeRequest('http://localhost/api/exam/test-1/review?studentId=student-1');
    const res = await GET(req, makeContext('test-1'));
    const json = await res.json();

    expect(res.status).toBe(403);
    expect(json.error).toContain('Forbidden');
    expect(mockFrom).toHaveBeenCalledWith('attempts');
    expect(mockFrom).not.toHaveBeenCalledWith('tests');
  });

  it('returns 200 with keys and discussions when completed attempt exists and show_answer=true', async () => {
    const attempt = {
      id: 'attempt-1',
      test_id: 'test-1',
      student_id: 'student-1',
      status: 'finished',
      answers: { '1': 'B' },
      score: 100,
    };
    const testRow = {
      id: 'test-1',
      title: 'Tryout Matematika',
      raw_markdown: SAMPLE_MARKDOWN,
      correct_answers: { '1': 'B' },
      show_answer: true,
    };

    mockAttemptsMaybeSingle.mockResolvedValueOnce({ data: attempt, error: null });
    mockTestsMaybeSingle.mockResolvedValueOnce({ data: testRow, error: null });

    const req = makeRequest('http://localhost/api/exam/test-1/review?studentId=student-1');
    const res = await GET(req, makeContext('test-1'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.attempt).toEqual(attempt);
    expect(json.test.correct_answers).toEqual({ '1': 'B' });
    expect(json.test.raw_markdown).toContain('ANSWER: B');
    expect(json.test.raw_markdown).toContain('DISCUSSION: Karena 2 + 2 = 4.');
    expect(json.questions).toHaveLength(1);
    expect(json.questions[0].correctAnswer).toBe('B');
    expect(JSON.stringify(json.questions[0].discussion)).toContain('2 + 2 = 4');
  });

  it('returns 200 with sanitized payload when show_answer=false', async () => {
    const attempt = {
      id: 'attempt-1',
      test_id: 'test-1',
      student_id: 'student-1',
      status: 'finished',
      answers: { '1': 'B' },
      score: 100,
    };
    const testRow = {
      id: 'test-1',
      title: 'Tryout Matematika',
      raw_markdown: SAMPLE_MARKDOWN,
      correct_answers: { '1': 'B' },
      show_answer: false,
    };

    mockAttemptsMaybeSingle.mockResolvedValueOnce({ data: attempt, error: null });
    mockTestsMaybeSingle.mockResolvedValueOnce({ data: testRow, error: null });

    const req = makeRequest('http://localhost/api/exam/test-1/review?studentId=student-1');
    const res = await GET(req, makeContext('test-1'));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.attempt).toEqual(attempt);
    expect('correct_answers' in json.test).toBe(false);
    expect(json.test.raw_markdown).not.toContain('ANSWER:');
    expect(json.test.raw_markdown).not.toContain('DISCUSSION:');
    expect(json.questions).toHaveLength(1);
    expect('correctAnswer' in json.questions[0]).toBe(false);
    expect('discussion' in json.questions[0]).toBe(false);
  });
});

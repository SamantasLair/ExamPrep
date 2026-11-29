import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const {
  mockTestsMaybeSingle,
  mockAttemptsMaybeSingle,
  mockAttemptsInsertSingle,
  mockInsert,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockTestsMaybeSingle = vi.fn();
  const mockAttemptsMaybeSingle = vi.fn();
  const mockAttemptsInsertSingle = vi.fn();

  const mockInsert = vi.fn((_payload: Record<string, unknown>) => ({
    select: vi.fn(() => ({
      single: mockAttemptsInsertSingle,
    })),
  }));

  const mockFrom = vi.fn((table: string) => {
    if (table === 'tests') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: mockTestsMaybeSingle,
          })),
        })),
      };
    }

    if (table === 'attempts') {
      return {
        select: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: mockAttemptsMaybeSingle,
          })),
        })),
        insert: mockInsert,
      };
    }

    throw new Error(`Unexpected table: ${table}`);
  });

  return {
    mockTestsMaybeSingle,
    mockAttemptsMaybeSingle,
    mockAttemptsInsertSingle,
    mockInsert,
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

import { POST } from '@/app/api/exam/submit/route';

const SAMPLE_MARKDOWN = `
# Q1 (PILGAN)
2 + 2 = ?
[[A]] 3
[[B]] 4
ANSWER: B

# Q2 (PILGAN)
3 + 3 = ?
[[A]] 5
[[B]] 6
ANSWER: B
`.trim();

const SAMPLE_TEST = {
  id: 'test-1',
  title: 'Math Tryout',
  raw_markdown: SAMPLE_MARKDOWN,
  passing_grade: 70,
  enable_tip_penalty: false,
  penalty_theory_config: null,
  penalty_practice_config: null,
};

function makePostRequest(body: unknown) {
  return new NextRequest('http://localhost/api/exam/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

describe('/api/exam/submit POST route', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockTestsMaybeSingle.mockResolvedValue({ data: SAMPLE_TEST, error: null });
    mockAttemptsMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockAttemptsInsertSingle.mockResolvedValue({ data: { id: 'attempt-generated-1' }, error: null });
  });

  it('returns 400 on invalid zod payload', async () => {
    const res = await POST(
      makePostRequest({
        testId: '',
        studentId: 'student-1',
        clientAttemptId: 'not-a-uuid',
      })
    );
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toContain('Validation failed');
    expect(mockFrom).not.toHaveBeenCalled();
  });

  it('returns 400 on malformed JSON body', async () => {
    const res = await POST(makePostRequest('{invalid-json'));
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toBe('Invalid JSON request body');
  });

  it('returns 404 when testId does not exist', async () => {
    mockTestsMaybeSingle.mockResolvedValueOnce({ data: null, error: null });

    const res = await POST(
      makePostRequest({
        testId: 'unknown-test',
        studentId: 'student-1',
        answers: { '1': 'B' },
      })
    );
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.error).toBe('Test not found');
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('returns 201 with server-computed score and ignores forged client score', async () => {
    const res = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B', '2': 'A' },
        score: 100,
        passed: true,
      })
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.attemptId).toBe('attempt-generated-1');
    expect(json.score).toBe(50);
    expect(json.kkm).toBe(70);
    expect(json.passed).toBe(false);
    expect(json.stats).toMatchObject({
      correctCount: 1,
      wrongCount: 1,
      blankCount: 0,
      totalQuestions: 2,
    });

    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        test_id: 'test-1',
        student_id: 'student-1',
        score: 50,
        status: 'finished',
      })
    );
  });

  it('returns idempotent 200 response when clientAttemptId already exists (pre-check)', async () => {
    const clientAttemptId = '11111111-1111-4111-8111-111111111111';
    mockAttemptsMaybeSingle.mockResolvedValueOnce({
      data: {
        id: clientAttemptId,
        test_id: 'test-1',
        student_id: 'student-1',
        responses: { '1': 'B', '2': 'B' },
        tips_used: {},
        score: 100,
      },
      error: null,
    });

    const res = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'A', '2': 'A' },
        clientAttemptId,
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.duplicate).toBe(true);
    expect(json.attemptId).toBe(clientAttemptId);
    expect(json.score).toBe(100);
    expect(json.passed).toBe(true);
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('returns idempotent 200 response on 23505 unique violation race', async () => {
    const clientAttemptId = '22222222-2222-4222-8222-222222222222';
    mockAttemptsMaybeSingle
      .mockResolvedValueOnce({ data: null, error: null })
      .mockResolvedValueOnce({
        data: {
          id: clientAttemptId,
          test_id: 'test-1',
          student_id: 'student-1',
          responses: { '1': 'B', '2': 'B' },
          tips_used: {},
          score: 100,
        },
        error: null,
      });

    mockAttemptsInsertSingle.mockResolvedValueOnce({
      data: null,
      error: { code: '23505', message: 'duplicate key value violates unique constraint' },
    });

    const res = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B', '2': 'B' },
        clientAttemptId,
      })
    );
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.duplicate).toBe(true);
    expect(json.attemptId).toBe(clientAttemptId);
    expect(json.score).toBe(100);
    expect(json.passed).toBe(true);
    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockAttemptsMaybeSingle).toHaveBeenCalledTimes(2);
  });

  it('persists valid fullscreenTelemetry in tips_used._fullscreenTelemetry without affecting server grading', async () => {
    const fullscreenTelemetry = {
      exitCount: 2,
      fullscreenDenied: false,
      fullscreenBypassed: false,
    };

    const res = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B', '2': 'A' },
        tipsUsed: { '1': [0] },
        fullscreenTelemetry,
      })
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.score).toBe(50);
    expect(json.passed).toBe(false);
    expect(json.stats).toMatchObject({
      correctCount: 1,
      wrongCount: 1,
      blankCount: 0,
      totalQuestions: 2,
    });

    expect(mockInsert).toHaveBeenCalledTimes(1);
    expect(mockInsert).toHaveBeenCalledWith(
      expect.objectContaining({
        tips_used: {
          '1': [0],
          _fullscreenTelemetry: fullscreenTelemetry,
        },
      })
    );
  });

  it('returns 400 when fullscreenTelemetry has invalid fields', async () => {
    const negativeExitRes = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B' },
        fullscreenTelemetry: {
          exitCount: -1,
          fullscreenDenied: false,
          fullscreenBypassed: false,
        },
      })
    );
    const negativeExitJson = await negativeExitRes.json();

    expect(negativeExitRes.status).toBe(400);
    expect(negativeExitJson.error).toContain('Validation failed');

    const nonBooleanDeniedRes = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B' },
        fullscreenTelemetry: {
          exitCount: 1,
          fullscreenDenied: 'false',
          fullscreenBypassed: false,
        },
      })
    );
    const nonBooleanDeniedJson = await nonBooleanDeniedRes.json();

    expect(nonBooleanDeniedRes.status).toBe(400);
    expect(nonBooleanDeniedJson.error).toContain('Validation failed');
    expect(mockFrom).not.toHaveBeenCalled();
    expect(mockInsert).not.toHaveBeenCalled();
  });

  it('succeeds with 201 and does not inject _fullscreenTelemetry into tips_used when omitted', async () => {
    const res = await POST(
      makePostRequest({
        testId: 'test-1',
        studentId: 'student-1',
        answers: { '1': 'B', '2': 'B' },
      })
    );
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.score).toBe(100);
    expect(mockInsert).toHaveBeenCalledTimes(1);

    const insertedPayload = mockInsert.mock.calls[0]?.[0] as { tips_used: Record<string, unknown> };
    expect(insertedPayload.tips_used).toEqual({});
    expect(insertedPayload.tips_used).not.toHaveProperty('_fullscreenTelemetry');
  });
});

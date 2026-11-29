import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { mockMaybeSingle, mockEq, mockSelect, mockFrom, mockGetSupabaseAdmin } =
  vi.hoisted(() => {
    const mockMaybeSingle = vi.fn();
    const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
    const mockSelect = vi.fn(() => ({ eq: mockEq }));
    const mockFrom = vi.fn(() => ({ select: mockSelect }));

    return {
      mockMaybeSingle,
      mockEq,
      mockSelect,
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

import { GET } from '@/app/api/exam/[id]/route';

function makeGetRequest(id: string) {
  return new NextRequest(`http://localhost/api/exam/${encodeURIComponent(id)}`, {
    method: 'GET',
  });
}

describe('/api/exam/[id] GET route handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 200 with sanitized test and questions containing zero answer or discussion leaks', async () => {
    const rawMarkdown = [
      '# Q1 (PILGAN)',
      'What is 2 + 2?',
      '[[A]] 3',
      '[[B]] 4',
      '[[C]] 5',
      'ANSWER: B',
      'DISCUSSION: Because 2 + 2 equals 4.',
      '',
      '# Q2 (ESSAY)',
      'Explain photosynthesis.',
      'ANSWER: Conversion of light energy into chemical energy.',
      'DISCUSSION: Plants use chlorophyll to convert CO2 and water.',
      'Additional discussion line.',
    ].join('\n');

    mockMaybeSingle.mockResolvedValueOnce({
      data: {
        id: 'test-123',
        title: 'Sanitized Exam',
        duration_minutes: 60,
        raw_markdown: rawMarkdown,
        correct_answers: { '1': 'B', '2': 'Conversion of light energy into chemical energy.' },
        enable_proctoring: true,
        is_published: true,
        created_at: '2026-01-01T00:00:00Z',
      },
      error: null,
    });

    const res = await GET(makeGetRequest('test-123'), {
      params: Promise.resolve({ id: 'test-123' }),
    });
    const json = await res.json();
    const serialized = JSON.stringify(json);

    expect(res.status).toBe(200);
    expect(json.test.id).toBe('test-123');
    expect(json.questions).toHaveLength(2);

    expect(serialized).not.toContain('correctAnswer');
    expect(serialized).not.toContain('discussion');
    expect(serialized).not.toContain('correct_answers');
    expect(serialized).not.toContain('ANSWER:');
    expect(serialized).not.toContain('DISCUSSION:');
  });

  it('returns 404 when test ID is not found', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: null,
      error: null,
    });

    const res = await GET(makeGetRequest('unknown-id'), {
      params: Promise.resolve({ id: 'unknown-id' }),
    });
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.error).toBe('Test not found');
  });

  it('returns 400 when id is empty', async () => {
    const res = await GET(makeGetRequest(''), {
      params: Promise.resolve({ id: '' }),
    });
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toBe('Test id is required');
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });

  it('returns 400 when id is whitespace only', async () => {
    const res = await GET(makeGetRequest('   '), {
      params: Promise.resolve({ id: '   ' }),
    });
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json.error).toBe('Test id is required');
    expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
  });

  it('returns 500 when Supabase query fails', async () => {
    mockMaybeSingle.mockResolvedValueOnce({
      data: null,
      error: { message: 'Database connection failed' },
    });

    const res = await GET(makeGetRequest('test-err'), {
      params: Promise.resolve({ id: 'test-err' }),
    });
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.error).toBe('Database connection failed');
  });
});

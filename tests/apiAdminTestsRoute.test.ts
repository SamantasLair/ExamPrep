import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockSelect,
  mockLimit,
  mockOrder,
  mockMaybeSingle,
  mockEqAfterSelect,
  mockFromSelect,
  mockInsert,
  mockEqAfterUpdate,
  mockUpdate,
  mockEqAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockLimit = vi.fn();
  const mockOrder = vi.fn(() => ({ limit: mockLimit }));
  const mockMaybeSingle = vi.fn();
  const mockEqAfterSelect = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
  const mockFromSelect = vi.fn(() => ({
    order: mockOrder,
    eq: mockEqAfterSelect,
  }));
  const mockInsert = vi.fn(() => ({ select: mockSelect }));
  const mockEqAfterUpdate = vi.fn(() => ({ select: mockSelect }));
  const mockUpdate = vi.fn(() => ({ eq: mockEqAfterUpdate }));
  const mockEqAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({ eq: mockEqAfterDelete }));
  const mockFrom = vi.fn(() => ({
    select: mockFromSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockSelect,
    mockLimit,
    mockOrder,
    mockMaybeSingle,
    mockEqAfterSelect,
    mockFromSelect,
    mockInsert,
    mockEqAfterUpdate,
    mockUpdate,
    mockEqAfterDelete,
    mockDelete,
    mockFrom,
    mockGetSupabaseAdmin: vi.fn(() => ({ from: mockFrom })),
  };
});

vi.mock('server-only', () => ({}));

vi.mock('@/lib/supabase', () => ({
  isLocalLanMode: false,
}));

vi.mock('@/lib/adminAuthGuard', () => ({
  requireAdminRequest: mockRequireAdminRequest,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { GET, POST, PATCH, DELETE } from '@/app/api/admin/tests/route';

function makeGetRequest(url = 'http://localhost/api/admin/tests') {
  return new NextRequest(url, { method: 'GET' });
}

function makeJsonRequest(method: 'POST' | 'PATCH' | 'DELETE', body: unknown, url = 'http://localhost/api/admin/tests') {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
}

function unauthenticatedResult() {
  return {
    ok: false as const,
    response: NextResponse.json(
      { error: 'Unauthorized: Admin session required' },
      { status: 401 }
    ),
  };
}

function authenticatedResult() {
  return {
    ok: true as const,
    session: { role: 'admin', iat: 1_700_000_000, exp: 1_900_000_000 },
    response: null,
  };
}

describe('/api/admin/tests route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockSelect.mockResolvedValue({ data: [{ id: 'test-1' }], error: null });
    mockLimit.mockResolvedValue({ data: [], error: null });
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
    mockEqAfterDelete.mockResolvedValue({ data: null, error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated GET', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const res = await GET(makeGetRequest());
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('POST', {
        title: 'Tryout 1',
        raw_markdown: 'Q1',
        enable_proctoring: true,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated PATCH', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('PATCH', {
        id: 'test-1',
        title: 'Updated Title',
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('DELETE', { id: 'test-1' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('invalid payloads (400)', () => {
    it('returns 400 on POST with invalid JSON body', async () => {
      const req = makeJsonRequest('POST', '{not-valid-json');

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Invalid JSON request body');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on POST when required fields or enable_proctoring type are invalid', async () => {
      const req = makeJsonRequest('POST', {
        title: '   ',
        raw_markdown: 'Q1',
        enable_proctoring: 'yes',
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed:');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on PATCH when id is missing or no update fields are provided', async () => {
      const missingIdRes = await PATCH(makeJsonRequest('PATCH', { title: 'Only title' }));
      expect(missingIdRes.status).toBe(400);

      const noFieldsRes = await PATCH(makeJsonRequest('PATCH', { id: 'test-1' }));
      const noFieldsJson = await noFieldsRes.json();
      expect(noFieldsRes.status).toBe(400);
      expect(noFieldsJson.error).toBe('At least one field to update is required');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when id is empty or missing', async () => {
      const emptyIdRes = await DELETE(makeJsonRequest('DELETE', { id: '' }));
      expect(emptyIdRes.status).toBe(400);

      const invalidJsonNoQueryRes = await DELETE(makeJsonRequest('DELETE', '{bad'));
      expect(invalidJsonNoQueryRes.status).toBe(400);
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('valid POST payload (201)', () => {
    it('returns 201 and forwards explicit boolean enable_proctoring to Supabase insert', async () => {
      const createdRecord = {
        id: 'test-123',
        title: 'UTBK Physics Simulation',
        raw_markdown: '## Question 1\nWhat is F=ma?',
        duration_minutes: 90,
        passing_grade: 75,
        show_answer: true,
        immediate_feedback: false,
        enable_proctoring: true,
        enable_tip_penalty: false,
      };
      mockSelect.mockResolvedValueOnce({ data: [createdRecord], error: null });

      const req = makeJsonRequest('POST', {
        title: 'UTBK Physics Simulation',
        raw_markdown: '## Question 1\nWhat is F=ma?',
        duration_minutes: 90,
        passing_grade: 75,
        enable_proctoring: true,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: [createdRecord], error: null });
      expect(mockFrom).toHaveBeenCalledWith('tests');
      expect(mockInsert).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'UTBK Physics Simulation',
          raw_markdown: '## Question 1\nWhat is F=ma?',
          duration_minutes: 90,
          passing_grade: 75,
          enable_proctoring: true,
        })
      );
    });
  });

  describe('GET /api/admin/tests', () => {
    it('returns 200 with full raw_markdown and correct_answers when authenticated', async () => {
      const dbRow = {
        id: 'test-1',
        title: 'UTBK Physics Simulation',
        raw_markdown: '## Question 1\nWhat is F=ma?\n- [x] Force',
        correct_answers: { '1': 'A', '2': 'C' },
        duration_minutes: 90,
        passing_grade: 75,
        show_answer: 1,
        immediate_feedback: 0,
        enable_proctoring: 1,
        enable_tip_penalty: 0,
      };
      mockLimit.mockResolvedValueOnce({ data: [dbRow], error: null });

      const res = await GET(makeGetRequest());
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toHaveLength(1);
      expect(json.data[0].raw_markdown).toBe('## Question 1\nWhat is F=ma?\n- [x] Force');
      expect(json.data[0].correct_answers).toEqual({ '1': 'A', '2': 'C' });
      expect(mockFrom).toHaveBeenCalledWith('tests');
      expect(mockFromSelect).toHaveBeenCalledWith('*');
      expect(mockOrder).toHaveBeenCalledWith('created_at', { ascending: false });
      expect(mockLimit).toHaveBeenCalledWith(50);
    });

    it('returns 500 with sanitized JSON error when DB throws without leaking raw error', async () => {
      const rawDbSecretError = 'FATAL: password authentication failed for user postgres at 10.0.0.5';
      mockLimit.mockRejectedValueOnce(new Error(rawDbSecretError));

      const res = await GET(makeGetRequest());
      const json = await res.json();

      expect(res.status).toBe(500);
      expect(json).toEqual({ data: null, error: 'Internal server error' });
      expect(JSON.stringify(json)).not.toContain(rawDbSecretError);
      expect(JSON.stringify(json)).not.toContain('postgres');
    });
  });
});

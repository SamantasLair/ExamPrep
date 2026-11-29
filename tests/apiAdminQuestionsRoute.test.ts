import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockSelect,
  mockGetSelect,
  mockInAfterSelect,
  mockEqAfterSelect,
  mockIlike,
  mockRange,
  mockInsert,
  mockEqAfterUpdate,
  mockUpdate,
  mockEqAfterDelete,
  mockInAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockInAfterSelect = vi.fn();
  const mockEqAfterSelect = vi.fn();
  const mockIlike = vi.fn();
  const mockRange = vi.fn();
  const mockGetSelect = vi.fn();
  const mockInsert = vi.fn(() => ({ select: mockSelect }));
  const mockEqAfterUpdate = vi.fn(() => ({ select: mockSelect }));
  const mockUpdate = vi.fn(() => ({ eq: mockEqAfterUpdate }));
  const mockEqAfterDelete = vi.fn();
  const mockInAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({
    eq: mockEqAfterDelete,
    in: mockInAfterDelete,
  }));
  const mockFrom = vi.fn(() => ({
    select: mockGetSelect,
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockSelect,
    mockGetSelect,
    mockInAfterSelect,
    mockEqAfterSelect,
    mockIlike,
    mockRange,
    mockInsert,
    mockEqAfterUpdate,
    mockUpdate,
    mockEqAfterDelete,
    mockInAfterDelete,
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

import { GET, POST, PATCH, DELETE } from '@/app/api/admin/questions/route';

function makeJsonRequest(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: unknown,
  url = 'http://localhost/api/admin/questions'
) {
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

describe('/api/admin/questions route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    const selectChain = {
      in: mockInAfterSelect,
      eq: mockEqAfterSelect,
      ilike: mockIlike,
      range: mockRange,
    };
    mockInAfterSelect.mockReturnValue(selectChain);
    mockEqAfterSelect.mockReturnValue(selectChain);
    mockIlike.mockReturnValue(selectChain);
    mockGetSelect.mockReturnValue(selectChain);
    mockRange.mockResolvedValue({ data: [], count: null, error: null });
    mockSelect.mockResolvedValue({ data: [{ id: 'q-1' }], error: null });
    mockEqAfterDelete.mockResolvedValue({ data: null, error: null });
    mockInAfterDelete.mockResolvedValue({ data: null, error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated GET', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = new NextRequest('http://localhost/api/admin/questions');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('POST', {
        body: 'What is 2 + 2?',
        type: 'MCQ',
        labels: { topic: ['math'] },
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
        id: 'q-1',
        body: 'Updated question body',
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('DELETE', { id: 'q-1' });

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

    it('returns 400 on PATCH when no update fields are provided', async () => {
      const res = await PATCH(makeJsonRequest('PATCH', { id: 'q-1' }));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('At least one field to update is required');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when id is empty', async () => {
      const res = await DELETE(makeJsonRequest('DELETE', { id: '' }));
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated POST mutation (201)', () => {
    it('returns 201 on authenticated single-question POST', async () => {
      const createdQuestion = {
        id: 'q-101',
        body: 'What is the SI unit of force?',
        type: 'MCQ',
        labels: { subject: ['physics'] },
        stimulus_id: null,
        chain_index: null,
      };
      mockSelect.mockResolvedValueOnce({ data: [createdQuestion], error: null });

      const req = makeJsonRequest('POST', {
        body: 'What is the SI unit of force?',
        type: 'MCQ',
        labels: { subject: ['physics'] },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: [createdQuestion], count: null, error: null });
      expect(mockFrom).toHaveBeenCalledWith('questions');
      expect(mockInsert).toHaveBeenCalledWith([
        {
          body: 'What is the SI unit of force?',
          type: 'MCQ',
          labels: { subject: ['physics'] },
        },
      ]);
    });

    it('returns 201 on authenticated batch items POST', async () => {
      const createdQuestions = [
        { id: 'q-201', body: 'Question A', type: 'MCQ', labels: {} },
        { id: 'q-202', body: 'Question B', type: 'ESSAY', labels: { tag: ['essay'] } },
      ];
      mockSelect.mockResolvedValueOnce({ data: createdQuestions, error: null });

      const req = makeJsonRequest('POST', {
        items: [
          { body: 'Question A', type: 'MCQ' },
          { body: 'Question B', type: 'ESSAY', labels: { tag: ['essay'] } },
        ],
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: createdQuestions, count: null, error: null });
      expect(mockFrom).toHaveBeenCalledWith('questions');
      expect(mockInsert).toHaveBeenCalledWith([
        { body: 'Question A', type: 'MCQ', labels: {} },
        { body: 'Question B', type: 'ESSAY', labels: { tag: ['essay'] } },
      ]);
    });
  });

  describe('authenticated GET queries (200 / 400 / 500)', () => {
    it('returns 200 with questions array and count when authenticated', async () => {
      const questions = [
        { id: 'q-1', body: 'Force = m * a', type: 'MCQ', labels: {} },
        { id: 'q-2', body: 'Explain inertia', type: 'ESSAY', labels: {} },
      ];
      mockRange.mockResolvedValueOnce({ data: questions, count: 42, error: null });

      const req = new NextRequest(
        'http://localhost/api/admin/questions?count=exact&offset=10&limit=5'
      );
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: questions, count: 42, error: null });
      expect(mockFrom).toHaveBeenCalledWith('questions');
      expect(mockGetSelect).toHaveBeenCalledWith('*', { count: 'exact' });
      expect(mockRange).toHaveBeenCalledWith(10, 14);
    });

    it('applies ?ids=, ?type=, and ?search= filters when authenticated', async () => {
      const question = { id: 'q-1', body: 'Force = m * a', type: 'MCQ', labels: {} };
      mockRange.mockResolvedValueOnce({ data: [question], count: null, error: null });

      const req = new NextRequest(
        'http://localhost/api/admin/questions?ids=q-1,%20,q-2&type=MCQ&search=force'
      );
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: [question], count: null, error: null });
      expect(mockGetSelect).toHaveBeenCalledWith('*', undefined);
      expect(mockInAfterSelect).toHaveBeenCalledWith('id', ['q-1', 'q-2']);
      expect(mockEqAfterSelect).toHaveBeenCalledWith('type', 'MCQ');
      expect(mockIlike).toHaveBeenCalledWith('body', '%force%');
      expect(mockRange).toHaveBeenCalledWith(0, 19);
    });

    it('returns 400 on GET with invalid type query parameter', async () => {
      const req = new NextRequest('http://localhost/api/admin/questions?type=INVALID');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json).toEqual({ data: null, count: null, error: 'Invalid question type' });
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 500 with sanitized JSON error when DB returns an error', async () => {
      mockRange.mockResolvedValueOnce({
        data: null,
        count: null,
        error: { message: 'relation "questions" does not exist; secret_db_detail' },
      });

      const req = new NextRequest('http://localhost/api/admin/questions');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(500);
      expect(json).toEqual({ data: null, count: null, error: 'Failed to fetch questions' });
      expect(JSON.stringify(json)).not.toContain('secret_db_detail');
      expect(JSON.stringify(json)).not.toContain('relation');
    });

    it('returns 500 with sanitized JSON error when DB throws', async () => {
      mockRange.mockRejectedValueOnce(
        new Error('ECONNREFUSED postgres://admin:secret@localhost:5432/db')
      );

      const req = new NextRequest('http://localhost/api/admin/questions');
      const res = await GET(req);
      const json = await res.json();

      expect(res.status).toBe(500);
      expect(json).toEqual({ data: null, count: null, error: 'Internal server error' });
      expect(JSON.stringify(json)).not.toContain('ECONNREFUSED');
      expect(JSON.stringify(json)).not.toContain('postgres://');
    });
  });
});

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockSelect,
  mockUpsert,
  mockEqSecondAfterDelete,
  mockEqFirstAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockUpsert = vi.fn(() => ({ select: mockSelect }));
  const mockEqSecondAfterDelete = vi.fn();
  const mockEqFirstAfterDelete = vi.fn(() => ({ eq: mockEqSecondAfterDelete }));
  const mockDelete = vi.fn(() => ({ eq: mockEqFirstAfterDelete }));
  const mockFrom = vi.fn(() => ({
    upsert: mockUpsert,
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockSelect,
    mockUpsert,
    mockEqSecondAfterDelete,
    mockEqFirstAfterDelete,
    mockDelete,
    mockFrom,
    mockGetSupabaseAdmin: vi.fn(() => ({ from: mockFrom })),
  };
});

vi.mock('server-only', () => ({}));

vi.mock('@/lib/supabase', () => ({
  isLocalLanMode: false,
}));

vi.mock('@/lib/localDb/engine', () => ({
  executeLocalQuery: vi.fn(),
}));

vi.mock('@/lib/adminAuthGuard', () => ({
  requireAdminRequest: mockRequireAdminRequest,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { POST, DELETE } from '@/app/api/admin/enrollments/route';

function makeJsonRequest(
  method: 'POST' | 'DELETE',
  body?: unknown,
  url = 'http://localhost/api/admin/enrollments'
) {
  return new NextRequest(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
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

describe('/api/admin/enrollments route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockSelect.mockResolvedValue({
      data: [{ user_id: 'stu-1', course_id: 'course-1', status: 'assigned' }],
      error: null,
    });
    mockEqSecondAfterDelete.mockResolvedValue({ error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('POST', {
        user_id: 'stu-1',
        course_id: 'course-1',
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('DELETE', {
        user_id: 'stu-1',
        course_id: 'course-1',
      });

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
      expect(json.error).toBe('Invalid JSON body');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on POST when required zod fields are missing or invalid', async () => {
      const req = makeJsonRequest('POST', {
        user_id: '   ',
        course_id: '',
        progress_pct: 150,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on POST when batch items array is empty', async () => {
      const req = makeJsonRequest('POST', { items: [] });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when course_id or user_id is missing', async () => {
      const req = makeJsonRequest('DELETE', { course_id: 'course-1', user_id: '' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated mutations', () => {
    it('returns 201 on authenticated single-item POST upsert', async () => {
      const enrollment = {
        user_id: 'stu-101',
        course_id: 'course-math',
        status: 'assigned',
        progress_pct: 0,
      };
      mockSelect.mockResolvedValueOnce({ data: [enrollment], error: null });

      const req = makeJsonRequest('POST', enrollment);

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: enrollment, error: null });
      expect(mockFrom).toHaveBeenCalledWith('course_enrollments');
      expect(mockUpsert).toHaveBeenCalledWith([enrollment], {
        onConflict: 'user_id,course_id',
      });
    });

    it('returns 201 on authenticated batch POST upsert', async () => {
      const items = [
        { user_id: 'stu-201', course_id: 'course-1', status: 'assigned' },
        { user_id: 'stu-202', course_id: 'course-1', status: 'in_progress', progress_pct: 40 },
      ];
      mockSelect.mockResolvedValueOnce({ data: items, error: null });

      const req = makeJsonRequest('POST', { items });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: items, error: null });
      expect(mockFrom).toHaveBeenCalledWith('course_enrollments');
      expect(mockUpsert).toHaveBeenCalledWith(items, {
        onConflict: 'user_id,course_id',
      });
    });

    it('returns 200 on authenticated DELETE with JSON body', async () => {
      const req = makeJsonRequest('DELETE', {
        course_id: 'course-1',
        user_id: 'stu-1',
      });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({
        data: { course_id: 'course-1', user_id: 'stu-1' },
        error: null,
      });
      expect(mockFrom).toHaveBeenCalledWith('course_enrollments');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqFirstAfterDelete).toHaveBeenCalledWith('course_id', 'course-1');
      expect(mockEqSecondAfterDelete).toHaveBeenCalledWith('user_id', 'stu-1');
    });

    it('returns 200 on authenticated DELETE with query params', async () => {
      const req = makeJsonRequest(
        'DELETE',
        undefined,
        'http://localhost/api/admin/enrollments?course_id=course-2&user_id=stu-2'
      );

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({
        data: { course_id: 'course-2', user_id: 'stu-2' },
        error: null,
      });
      expect(mockFrom).toHaveBeenCalledWith('course_enrollments');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqFirstAfterDelete).toHaveBeenCalledWith('course_id', 'course-2');
      expect(mockEqSecondAfterDelete).toHaveBeenCalledWith('user_id', 'stu-2');
    });
  });
});

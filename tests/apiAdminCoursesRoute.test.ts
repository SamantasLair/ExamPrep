import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockSingle,
  mockSelectAfterInsert,
  mockInsert,
  mockSelectAfterUpdate,
  mockEqAfterUpdate,
  mockUpdate,
  mockEqAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockSingle = vi.fn();
  const mockSelectAfterInsert = vi.fn(() => ({ single: mockSingle }));
  const mockInsert = vi.fn(() => ({ select: mockSelectAfterInsert }));
  const mockSelectAfterUpdate = vi.fn();
  const mockEqAfterUpdate = vi.fn(() => ({ select: mockSelectAfterUpdate }));
  const mockUpdate = vi.fn(() => ({ eq: mockEqAfterUpdate }));
  const mockEqAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({ eq: mockEqAfterDelete }));
  const mockFrom = vi.fn(() => ({
    insert: mockInsert,
    update: mockUpdate,
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockSingle,
    mockSelectAfterInsert,
    mockInsert,
    mockSelectAfterUpdate,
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

vi.mock('@/lib/localDb/engine', () => ({
  executeLocalQuery: vi.fn(),
}));

vi.mock('@/lib/adminAuthGuard', () => ({
  requireAdminRequest: mockRequireAdminRequest,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { POST, PATCH, DELETE } from '@/app/api/admin/courses/route';

function makeJsonRequest(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: unknown,
  url = 'http://localhost/api/admin/courses'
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

describe('/api/admin/courses route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockSingle.mockResolvedValue({
      data: { id: 'course-1', title: 'Matematika Dasar', level: 'SMA' },
      error: null,
    });
    mockSelectAfterUpdate.mockResolvedValue({
      data: [{ id: 'course-1', title: 'Matematika Lanjut' }],
      error: null,
    });
    mockEqAfterDelete.mockResolvedValue({ data: null, error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('POST', { title: 'Matematika Dasar' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated PATCH', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('PATCH', { id: 'course-1', title: 'Updated' });
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('DELETE', { id: 'course-1' });
      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('invalid zod payloads (400)', () => {
    it('returns 400 on POST with invalid JSON body', async () => {
      const req = makeJsonRequest('POST', '{not-valid-json');
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Invalid JSON request body');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on POST when title is empty or whitespace', async () => {
      const req = makeJsonRequest('POST', { title: '   ' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed:');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on POST when level or estimated_hours fails zod validation', async () => {
      const req = makeJsonRequest('POST', {
        title: 'Fisika',
        level: 'INVALID_LEVEL',
        estimated_hours: -2,
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed:');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on PATCH when id is missing or empty', async () => {
      const req = makeJsonRequest('PATCH', { id: '', title: 'Fisika' });
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed:');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on PATCH when no update fields are provided', async () => {
      const req = makeJsonRequest('PATCH', { id: 'course-1' });
      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('At least one field to update is required');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when id is empty', async () => {
      const req = makeJsonRequest('DELETE', { id: '   ' });
      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed:');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated mutations', () => {
    it('returns 201 on authenticated POST mutation', async () => {
      const createdCourse = {
        id: 'course-101',
        title: 'Kalkulus Integral',
        slug: 'kalkulus-integral',
        level: 'UTBK',
        estimated_hours: 12,
      };
      mockSingle.mockResolvedValueOnce({ data: createdCourse, error: null });

      const req = makeJsonRequest('POST', {
        title: 'Kalkulus Integral',
        slug: 'kalkulus-integral',
        level: 'UTBK',
        estimated_hours: 12,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: createdCourse, error: null });
      expect(mockFrom).toHaveBeenCalledWith('courses');
      expect(mockInsert).toHaveBeenCalledWith({
        title: 'Kalkulus Integral',
        slug: 'kalkulus-integral',
        level: 'UTBK',
        estimated_hours: 12,
      });
    });

    it('returns 200 on authenticated PATCH mutation', async () => {
      const updatedCourses = [{ id: 'course-1', title: 'Matematika Lanjut', level: 'OLIMPIADE' }];
      mockSelectAfterUpdate.mockResolvedValueOnce({ data: updatedCourses, error: null });

      const req = makeJsonRequest('PATCH', {
        id: 'course-1',
        title: 'Matematika Lanjut',
        level: 'OLIMPIADE',
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: updatedCourses, error: null });
      expect(mockFrom).toHaveBeenCalledWith('courses');
      expect(mockUpdate).toHaveBeenCalledWith({
        title: 'Matematika Lanjut',
        level: 'OLIMPIADE',
      });
      expect(mockEqAfterUpdate).toHaveBeenCalledWith('id', 'course-1');
    });

    it('returns 200 on authenticated DELETE mutation', async () => {
      const req = makeJsonRequest('DELETE', { id: 'course-1' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: null, error: null });
      expect(mockFrom).toHaveBeenCalledWith('courses');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqAfterDelete).toHaveBeenCalledWith('id', 'course-1');
    });
  });
});

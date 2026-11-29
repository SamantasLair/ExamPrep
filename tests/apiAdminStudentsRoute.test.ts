import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockSelect,
  mockInsert,
  mockUpsert,
  mockMaybeSingle,
  mockSelectAfterUpdate,
  mockEqAfterUpdate,
  mockUpdate,
  mockEqAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockSelect = vi.fn();
  const mockInsert = vi.fn(() => ({ select: mockSelect }));
  const mockUpsert = vi.fn(() => ({ select: mockSelect }));
  const mockMaybeSingle = vi.fn();
  const mockSelectAfterUpdate = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
  const mockEqAfterUpdate = vi.fn(() => ({ select: mockSelectAfterUpdate }));
  const mockUpdate = vi.fn(() => ({ eq: mockEqAfterUpdate }));
  const mockEqAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({ eq: mockEqAfterDelete }));
  const mockFrom = vi.fn(() => ({
    insert: mockInsert,
    upsert: mockUpsert,
    update: mockUpdate,
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockSelect,
    mockInsert,
    mockUpsert,
    mockMaybeSingle,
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

vi.mock('@/lib/adminAuthGuard', () => ({
  requireAdminRequest: mockRequireAdminRequest,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { POST, PATCH, DELETE } from '@/app/api/admin/students/route';

function makeJsonRequest(
  method: 'POST' | 'PATCH' | 'DELETE',
  body: unknown,
  url = 'http://localhost/api/admin/students'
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

describe('/api/admin/students route handlers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockSelect.mockResolvedValue({ data: [{ id: 'stu-1', name: 'Sem' }], error: null });
    mockMaybeSingle.mockResolvedValue({ data: { id: 'stu-1', name: 'Sem Updated' }, error: null });
    mockEqAfterDelete.mockResolvedValue({ error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('POST', {
        id: 'stu-1',
        name: 'Sem',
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
        id: 'stu-1',
        name: 'Updated Name',
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest('DELETE', { id: 'stu-1' });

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

    it('returns 400 on POST when required student fields are missing', async () => {
      const req = makeJsonRequest('POST', {
        id: '   ',
        name: '',
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on PATCH when no update fields are provided', async () => {
      const res = await PATCH(makeJsonRequest('PATCH', { id: 'stu-1' }));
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
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated mutations', () => {
    it('returns 201 on authenticated POST mutation', async () => {
      const createdStudent = {
        id: 'stu-101',
        name: 'Budi Santoso',
        birthday: '2008-05-12',
        avatar_url: null,
      };
      mockSelect.mockResolvedValueOnce({ data: [createdStudent], error: null });

      const req = makeJsonRequest('POST', {
        id: 'stu-101',
        name: 'Budi Santoso',
        birthday: '2008-05-12',
        avatar_url: null,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: createdStudent, error: null });
      expect(mockFrom).toHaveBeenCalledWith('students');
      expect(mockInsert).toHaveBeenCalledWith([
        {
          id: 'stu-101',
          name: 'Budi Santoso',
          birthday: '2008-05-12',
          avatar_url: null,
        },
      ]);
    });

    it('returns 201 on authenticated batch upsert POST mutation', async () => {
      const batchStudents = [
        { id: 'stu-201', name: 'Ani' },
        { id: 'stu-202', name: 'Citra' },
      ];
      mockSelect.mockResolvedValueOnce({ data: batchStudents, error: null });

      const req = makeJsonRequest('POST', {
        items: batchStudents,
        upsert: true,
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(201);
      expect(json).toEqual({ data: batchStudents, error: null });
      expect(mockFrom).toHaveBeenCalledWith('students');
      expect(mockUpsert).toHaveBeenCalledWith(batchStudents, { onConflict: 'id' });
    });

    it('returns 200 on authenticated PATCH mutation', async () => {
      const updatedStudent = { id: 'stu-1', name: 'Sem Updated' };
      mockMaybeSingle.mockResolvedValueOnce({ data: updatedStudent, error: null });

      const req = makeJsonRequest('PATCH', {
        id: 'stu-1',
        name: 'Sem Updated',
      });

      const res = await PATCH(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: updatedStudent, error: null });
      expect(mockFrom).toHaveBeenCalledWith('students');
      expect(mockUpdate).toHaveBeenCalledWith({ name: 'Sem Updated' });
      expect(mockEqAfterUpdate).toHaveBeenCalledWith('id', 'stu-1');
    });

    it('returns 200 on authenticated DELETE mutation', async () => {
      const req = makeJsonRequest('DELETE', { id: 'stu-1' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: { id: 'stu-1' }, error: null });
      expect(mockFrom).toHaveBeenCalledWith('students');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqAfterDelete).toHaveBeenCalledWith('id', 'stu-1');
    });
  });
});

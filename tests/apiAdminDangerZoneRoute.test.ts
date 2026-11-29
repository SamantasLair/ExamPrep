import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockNeqAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockNeqAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({ neq: mockNeqAfterDelete }));
  const mockFrom = vi.fn((_table: string) => ({ delete: mockDelete }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockNeqAfterDelete,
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

import { POST } from '@/app/api/admin/danger-zone/route';

const NIL_UUID = '00000000-0000-0000-0000-000000000000';

function makeJsonRequest(
  body: unknown,
  url = 'http://localhost/api/admin/danger-zone'
) {
  return new NextRequest(url, {
    method: 'POST',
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

describe('/api/admin/danger-zone route handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockNeqAfterDelete.mockResolvedValue({ error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated POST', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeJsonRequest({ target: 'questions', confirm: 'DELETE' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('invalid payloads (400)', () => {
    it('returns 400 on invalid JSON body', async () => {
      const req = makeJsonRequest('{invalid-json');
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Invalid JSON request body');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 when confirm token is missing', async () => {
      const req = makeJsonRequest({ target: 'questions' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 when confirm token is invalid', async () => {
      const req = makeJsonRequest({ target: 'questions', confirm: 'delete' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 when target is invalid', async () => {
      const req = makeJsonRequest({ target: 'users', confirm: 'DELETE' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBeTruthy();
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated purge (200)', () => {
    it.each(['questions', 'tests', 'attempts', 'students'] as const)(
      'returns 200 on authenticated scoped purge for %s',
      async (target) => {
        const req = makeJsonRequest({ target, confirm: 'DELETE' });
        const res = await POST(req);
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json).toEqual({ data: { target, deleted: true }, error: null });
        expect(mockFrom).toHaveBeenCalledTimes(1);
        expect(mockFrom).toHaveBeenCalledWith(target);
        expect(mockDelete).toHaveBeenCalledTimes(1);
        expect(mockNeqAfterDelete).toHaveBeenCalledWith(
          'id',
          target === 'students' ? '' : NIL_UUID
        );
      }
    );

    it('returns 200 on authenticated all purge in order attempts -> tests -> questions -> students', async () => {
      const req = makeJsonRequest({ target: 'all', confirm: 'DELETE' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: { target: 'all', deleted: true }, error: null });
      expect(mockFrom.mock.calls.map(([table]) => table)).toEqual([
        'attempts',
        'tests',
        'questions',
        'students',
      ]);
      expect(mockDelete).toHaveBeenCalledTimes(4);
      expect(mockNeqAfterDelete).toHaveBeenNthCalledWith(1, 'id', NIL_UUID);
      expect(mockNeqAfterDelete).toHaveBeenNthCalledWith(2, 'id', NIL_UUID);
      expect(mockNeqAfterDelete).toHaveBeenNthCalledWith(3, 'id', NIL_UUID);
      expect(mockNeqAfterDelete).toHaveBeenNthCalledWith(4, 'id', '');
    });

    it('returns 400 when Supabase delete returns an error', async () => {
      mockNeqAfterDelete.mockResolvedValueOnce({
        error: { message: 'Foreign key constraint violation' },
      });

      const req = makeJsonRequest({ target: 'questions', confirm: 'DELETE' });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Foreign key constraint violation');
    });
  });
});

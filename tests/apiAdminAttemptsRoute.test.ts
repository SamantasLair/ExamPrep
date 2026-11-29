import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NextRequest, NextResponse } from 'next/server';

const {
  mockRequireAdminRequest,
  mockExecuteLocalQuery,
  mockEqAfterDelete,
  mockDelete,
  mockFrom,
  mockGetSupabaseAdmin,
} = vi.hoisted(() => {
  const mockEqAfterDelete = vi.fn();
  const mockDelete = vi.fn(() => ({ eq: mockEqAfterDelete }));
  const mockFrom = vi.fn(() => ({
    delete: mockDelete,
  }));

  return {
    mockRequireAdminRequest: vi.fn(),
    mockExecuteLocalQuery: vi.fn(),
    mockEqAfterDelete: mockEqAfterDelete,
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
  executeLocalQuery: mockExecuteLocalQuery,
}));

vi.mock('@/lib/adminAuthGuard', () => ({
  requireAdminRequest: mockRequireAdminRequest,
}));

vi.mock('@/lib/supabaseAdmin', () => ({
  getSupabaseAdmin: mockGetSupabaseAdmin,
}));

import { DELETE } from '@/app/api/admin/attempts/route';

function makeDeleteRequest(
  body?: unknown,
  url = 'http://localhost/api/admin/attempts'
) {
  if (body === undefined) {
    return new NextRequest(url, { method: 'DELETE' });
  }
  return new NextRequest(url, {
    method: 'DELETE',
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

describe('/api/admin/attempts route handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRequireAdminRequest.mockResolvedValue(authenticatedResult());
    mockEqAfterDelete.mockResolvedValue({ data: null, error: null });
  });

  describe('unauthenticated requests (401)', () => {
    it('returns 401 on unauthenticated DELETE', async () => {
      mockRequireAdminRequest.mockResolvedValueOnce(unauthenticatedResult());

      const req = makeDeleteRequest({ id: 'att-1' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.error).toContain('Unauthorized');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('invalid payloads (400)', () => {
    it('returns 400 on DELETE with invalid JSON body and no query id', async () => {
      const req = makeDeleteRequest('{not-valid-json');

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Invalid JSON request body');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when id is missing', async () => {
      const req = makeDeleteRequest({});

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });

    it('returns 400 on DELETE when id is empty or whitespace', async () => {
      const req = makeDeleteRequest({ id: '   ' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Validation failed');
      expect(mockGetSupabaseAdmin).not.toHaveBeenCalled();
    });
  });

  describe('authenticated mutations (200)', () => {
    it('returns 200 on authenticated DELETE with JSON body', async () => {
      const req = makeDeleteRequest({ id: 'att-1' });

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: null, error: null });
      expect(mockFrom).toHaveBeenCalledWith('attempts');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqAfterDelete).toHaveBeenCalledWith('id', 'att-1');
    });

    it('returns 200 on authenticated DELETE with query id fallback', async () => {
      const req = makeDeleteRequest(
        undefined,
        'http://localhost/api/admin/attempts?id=att-2'
      );

      const res = await DELETE(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json).toEqual({ data: null, error: null });
      expect(mockFrom).toHaveBeenCalledWith('attempts');
      expect(mockDelete).toHaveBeenCalled();
      expect(mockEqAfterDelete).toHaveBeenCalledWith('id', 'att-2');
    });
  });
});

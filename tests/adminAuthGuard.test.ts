import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { signAdminSession } from '@/lib/adminSession';

describe('requireAdminRequest (adminAuthGuard)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('returns 401 JSON response when admin_session cookie and Authorization header are missing', async () => {
    const req = new Request('http://localhost/api/admin/exams');
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(401);
      const body = await result.response.json();
      expect(body).toEqual({ error: 'Unauthorized: Admin session required' });
    }
  });

  it('returns 401 JSON response when admin_session cookie in Cookie header is tampered', async () => {
    const validToken = signAdminSession({ role: 'admin' });
    const [payloadB64, sig] = validToken.split('.');
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    decoded.role = 'superadmin';
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString('base64url');
    const tamperedToken = `${tamperedPayload}.${sig}`;

    const req = new Request('http://localhost/api/admin/exams', {
      headers: {
        cookie: `admin_session=${tamperedToken}`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(401);
      expect(await result.response.json()).toEqual({ error: 'Unauthorized: Admin session required' });
    }
  });

  it('returns 401 JSON response when Authorization Bearer token is tampered', async () => {
    const validToken = signAdminSession({ role: 'admin' });
    const [payloadB64, sig] = validToken.split('.');
    const tamperedSig = sig.slice(0, -1) + (sig.endsWith('a') ? 'b' : 'a');
    const tamperedToken = `${payloadB64}.${tamperedSig}`;

    const req = new Request('http://localhost/api/admin/exams', {
      headers: {
        authorization: `Bearer ${tamperedToken}`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(401);
      expect(await result.response.json()).toEqual({ error: 'Unauthorized: Admin session required' });
    }
  });

  it('returns 401 JSON response when admin_session token is expired', async () => {
    const expiredToken = signAdminSession({ role: 'admin', expSeconds: -60 });
    const req = new NextRequest('http://localhost/api/admin/exams', {
      headers: {
        cookie: `admin_session=${expiredToken}`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(401);
      expect(await result.response.json()).toEqual({ error: 'Unauthorized: Admin session required' });
    }
  });

  it('returns ok=true with valid session payload when valid signed admin_session cookie is provided via Request', async () => {
    const token = signAdminSession({ role: 'admin', expSeconds: 3600 });
    const req = new Request('http://localhost/api/admin/exams', {
      headers: {
        cookie: `other=1; admin_session=${token}; theme=dark`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.response).toBeNull();
      expect(result.session.role).toBe('admin');
      expect(typeof result.session.iat).toBe('number');
      expect(typeof result.session.exp).toBe('number');
      expect(result.session.exp).toBeGreaterThan(result.session.iat);
    }
  });

  it('returns ok=true with valid session payload when valid signed admin_session cookie is provided via NextRequest', async () => {
    const token = signAdminSession({ role: 'superadmin', expSeconds: 7200 });
    const req = new NextRequest('http://localhost/api/admin/exams', {
      headers: {
        cookie: `admin_session=${token}`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.response).toBeNull();
      expect(result.session.role).toBe('superadmin');
      expect(result.session.exp - result.session.iat).toBe(7200);
    }
  });

  it('returns ok=true with valid session payload when valid signed admin_session is provided via Bearer header', async () => {
    const token = signAdminSession({ role: 'admin' });
    const req = new Request('http://localhost/api/admin/exams', {
      headers: {
        authorization: `Bearer ${token}`,
      },
    });
    const result = await requireAdminRequest(req);

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.response).toBeNull();
      expect(result.session.role).toBe('admin');
    }
  });
});

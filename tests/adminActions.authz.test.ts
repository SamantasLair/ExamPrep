import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import {
  requireAdminSession,
  loginAdminAction,
  logoutAdminAction,
  checkAdminAuthAction,
} from '@/app/actions';
import {
  signAdminSession,
  verifyAdminSession,
} from '@/lib/adminSession';

const mockCookieMap = new Map<string, { value: string; options?: any }>();

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (key: string) => {
      const item = mockCookieMap.get(key);
      return item ? { name: key, value: item.value } : undefined;
    },
    set: (key: string, value: string, options?: any) => {
      mockCookieMap.set(key, { value, options });
    },
    delete: (key: string) => {
      mockCookieMap.delete(key);
    },
  }),
}));

describe('adminActions Authorization & Session Guard Tests (requireAdminSession & logoutAdminAction)', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    mockCookieMap.clear();
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    mockCookieMap.clear();
    process.env = { ...originalEnv };
  });

  it('1. requireAdminSession fails closed when cookie is missing', async () => {
    expect(mockCookieMap.has('admin_session')).toBe(false);

    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
    await expect(checkAdminAuthAction()).resolves.toBe(false);
  });

  it('2. requireAdminSession fails closed when cookie has tampered signature', async () => {
    const validToken = signAdminSession({ role: 'admin' });
    const [payload, signature] = validToken.split('.');
    const tamperedSig = signature.slice(0, -1) + (signature.slice(-1) === 'x' ? 'y' : 'x');
    const tamperedToken = `${payload}.${tamperedSig}`;

    mockCookieMap.set('admin_session', { value: tamperedToken });

    expect(verifyAdminSession(tamperedToken)).toBe(false);
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
    await expect(checkAdminAuthAction()).resolves.toBe(false);
  });

  it('3. requireAdminSession fails closed when cookie has tampered payload', async () => {
    const validToken = signAdminSession({ role: 'admin' });
    const [payloadBase64, signature] = validToken.split('.');
    const decoded = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
    decoded.role = 'root_escalated';
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString('base64url');
    const tamperedToken = `${tamperedPayload}.${signature}`;

    mockCookieMap.set('admin_session', { value: tamperedToken });

    expect(verifyAdminSession(tamperedToken)).toBe(false);
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
    await expect(checkAdminAuthAction()).resolves.toBe(false);
  });

  it('4. requireAdminSession fails closed when cookie is expired', async () => {
    const expiredToken = signAdminSession({ expSeconds: -3600 });
    mockCookieMap.set('admin_session', { value: expiredToken });

    expect(verifyAdminSession(expiredToken)).toBe(false);
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
    await expect(checkAdminAuthAction()).resolves.toBe(false);
  });

  it('5. requireAdminSession fails closed when cookie is malformed or empty', async () => {
    mockCookieMap.set('admin_session', { value: '' });
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');

    mockCookieMap.set('admin_session', { value: 'malformed-token-without-dot' });
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');

    mockCookieMap.set('admin_session', { value: 'part1.part2.part3' });
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
  });

  it('6. requireAdminSession succeeds when valid signed session cookie is present', async () => {
    const validToken = signAdminSession({ role: 'admin', expSeconds: 3600 });
    mockCookieMap.set('admin_session', { value: validToken });

    expect(verifyAdminSession(validToken)).toBe(true);
    await expect(checkAdminAuthAction()).resolves.toBe(true);

    const session = await requireAdminSession();
    expect(session).toBeDefined();
    expect(session.role).toBe('admin');
    expect(typeof session.iat).toBe('number');
    expect(typeof session.exp).toBe('number');
    expect(session.exp).toBeGreaterThan(Math.floor(Date.now() / 1000));
  });

  it('7. loginAdminAction creates valid signed session and requireAdminSession succeeds', async () => {
    const loginResult = await loginAdminAction('superSeecreetPassword');
    expect(loginResult).toBe(true);
    expect(mockCookieMap.has('admin_session')).toBe(true);

    const cookieEntry = mockCookieMap.get('admin_session');
    expect(cookieEntry?.options?.httpOnly).toBe(true);
    expect(cookieEntry?.options?.sameSite).toBe('lax');

    const session = await requireAdminSession();
    expect(session.role).toBe('admin');
    await expect(checkAdminAuthAction()).resolves.toBe(true);
  });

  it('8. logoutAdminAction removes/revokes cookie so subsequent checks fail closed', async () => {
    // 1. Establish session
    const loginResult = await loginAdminAction('superSeecreetPassword');
    expect(loginResult).toBe(true);
    expect(mockCookieMap.has('admin_session')).toBe(true);
    await expect(checkAdminAuthAction()).resolves.toBe(true);
    await expect(requireAdminSession()).resolves.toBeDefined();

    // 2. Perform logout
    await logoutAdminAction();

    // 3. Verify fail-closed enforcement
    expect(mockCookieMap.has('admin_session')).toBe(false);
    await expect(checkAdminAuthAction()).resolves.toBe(false);
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
  });

  it('9. loginAdminAction fails closed with invalid password and does not set cookie', async () => {
    const loginResult = await loginAdminAction('invalid_password_attempt');
    expect(loginResult).toBe(false);
    expect(mockCookieMap.has('admin_session')).toBe(false);

    await expect(checkAdminAuthAction()).resolves.toBe(false);
    await expect(requireAdminSession()).rejects.toThrow('Unauthorized: Admin session required');
  });
});

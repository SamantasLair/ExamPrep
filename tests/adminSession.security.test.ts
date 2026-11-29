import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import crypto from 'crypto';
import {
  signAdminSession,
  verifyAdminSession,
  getAdminSessionSecret,
} from '@/lib/adminSession';

describe('adminSession Security & Integrity Unit Tests', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  it('1. Valid token sign & verify returns true', () => {
    const token = signAdminSession();
    expect(typeof token).toBe('string');
    expect(token.includes('.')).toBe(true);
    expect(verifyAdminSession(token)).toBe(true);

    const customToken = signAdminSession({ role: 'superadmin', expSeconds: 7200 });
    expect(verifyAdminSession(customToken)).toBe(true);
  });

  it('2. Tampered payload (signature intact) returns false', () => {
    const token = signAdminSession({ role: 'admin' });
    const [payloadBase64, signature] = token.split('.');
    const decoded = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
    decoded.role = 'root';
    const tamperedPayload = Buffer.from(JSON.stringify(decoded)).toString('base64url');
    const tamperedToken = `${tamperedPayload}.${signature}`;

    expect(verifyAdminSession(tamperedToken)).toBe(false);
  });

  it('3. Tampered signature returns false', () => {
    const token = signAdminSession();
    const [payload, signature] = token.split('.');
    const tamperedSig = signature.slice(0, -1) + (signature.slice(-1) === 'a' ? 'b' : 'a');
    const tamperedToken = `${payload}.${tamperedSig}`;

    expect(verifyAdminSession(tamperedToken)).toBe(false);
  });

  it('4. Expired token (exp in past) returns false', () => {
    const expiredToken = signAdminSession({ expSeconds: -3600 });
    expect(verifyAdminSession(expiredToken)).toBe(false);

    const zeroSecToken = signAdminSession({ expSeconds: 0 });
    expect(verifyAdminSession(zeroSecToken)).toBe(false);
  });

  it('5. Missing/null/undefined/empty string token returns false', () => {
    expect(verifyAdminSession(null)).toBe(false);
    expect(verifyAdminSession(undefined)).toBe(false);
    expect(verifyAdminSession('')).toBe(false);
    expect(verifyAdminSession('   ')).toBe(false);
    expect(verifyAdminSession(12345 as unknown as string)).toBe(false);
    expect(verifyAdminSession({} as unknown as string)).toBe(false);
  });

  it('6. Malformed tokens (e.g. no dot, 3 dots, random string) returns false', () => {
    expect(verifyAdminSession('nodothere')).toBe(false);
    expect(verifyAdminSession('one.two.three')).toBe(false);
    expect(verifyAdminSession('one.two.three.four')).toBe(false);
    expect(verifyAdminSession('.')).toBe(false);
    expect(verifyAdminSession('payload.')).toBe(false);
    expect(verifyAdminSession('.signature')).toBe(false);

    // Invalid base64/JSON payload
    const invalidJsonPayload = Buffer.from('not-a-valid-json').toString('base64url');
    const fakeSig = crypto.createHmac('sha256', getAdminSessionSecret()).update(invalidJsonPayload).digest('base64url');
    expect(verifyAdminSession(`${invalidJsonPayload}.${fakeSig}`)).toBe(false);

    // Payload without exp number
    const noExpPayload = Buffer.from(JSON.stringify({ role: 'admin' })).toString('base64url');
    const noExpSig = crypto.createHmac('sha256', getAdminSessionSecret()).update(noExpPayload).digest('base64url');
    expect(verifyAdminSession(`${noExpPayload}.${noExpSig}`)).toBe(false);
  });

  it('7. Token signed with different secret returns false', () => {
    const payload = {
      role: 'admin',
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 3600,
    };
    const encodedPayload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const foreignSecret = 'completely-different-signing-secret-key-32b!';
    const foreignSignature = crypto
      .createHmac('sha256', foreignSecret)
      .update(encodedPayload)
      .digest('base64url');
    const foreignToken = `${encodedPayload}.${foreignSignature}`;

    expect(verifyAdminSession(foreignToken)).toBe(false);

    // Also test changing ADMIN_SESSION_SECRET across sign and verify
    process.env.ADMIN_SESSION_SECRET = 'secret-session-key-alpha-1234567890';
    const tokenAlpha = signAdminSession();
    process.env.ADMIN_SESSION_SECRET = 'secret-session-key-beta-0987654321';
    expect(verifyAdminSession(tokenAlpha)).toBe(false);
  });

  it('8. Timing-safe verification does not throw on unequal buffer lengths', () => {
    const token = signAdminSession();
    const [payload] = token.split('.');

    expect(() => verifyAdminSession(`${payload}.short`)).not.toThrow();
    expect(verifyAdminSession(`${payload}.short`)).toBe(false);

    const veryLongSig = 'a'.repeat(512);
    expect(() => verifyAdminSession(`${payload}.${veryLongSig}`)).not.toThrow();
    expect(verifyAdminSession(`${payload}.${veryLongSig}`)).toBe(false);
  });

  it('9. Fail-closed behavior when ADMIN_SESSION_SECRET is missing in non-mock environment', () => {
    delete process.env.ADMIN_SESSION_SECRET;
    delete process.env.NEXT_PUBLIC_USE_MOCK;
    (process.env as Record<string, string | undefined>).NODE_ENV = 'production';

    expect(() => getAdminSessionSecret()).toThrow('ADMIN_SESSION_SECRET is not configured in non-mock environment');
    expect(() => signAdminSession()).toThrow('ADMIN_SESSION_SECRET is not configured in non-mock environment');
    expect(() => verifyAdminSession('some.token')).toThrow('ADMIN_SESSION_SECRET is not configured in non-mock environment');
  });
});

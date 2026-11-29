import crypto from 'crypto';

const FALLBACK_MOCK_SECRET = 'mock-secret-for-test-and-dev-session-signing-key-32b';

export interface AdminSessionOptions {
  role?: string;
  expSeconds?: number;
}

export interface AdminSessionPayload {
  role: string;
  iat: number;
  exp: number;
  [key: string]: unknown;
}

export async function requireAdminSession(tokenOrReq?: string | Request | null): Promise<AdminSessionPayload> {
  let token: string | null | undefined = null;
  if (typeof tokenOrReq === 'string') {
    token = tokenOrReq;
  } else if (tokenOrReq && typeof tokenOrReq === 'object') {
    const reqWithCookies = tokenOrReq as { cookies?: { get?: (name: string) => { value?: string } | undefined } };
    if ('cookies' in tokenOrReq && typeof reqWithCookies.cookies?.get === 'function') {
      token = reqWithCookies.cookies.get('admin_session')?.value;
    }
    if (!token && 'headers' in tokenOrReq && tokenOrReq.headers) {
      const auth = tokenOrReq.headers.get('authorization');
      if (auth && auth.toLowerCase().startsWith('bearer ')) {
        token = auth.slice(7).trim();
      } else {
        const cookieHeader = tokenOrReq.headers.get('cookie') || '';
        const match = cookieHeader.match(/admin_session=([^;]+)/);
        if (match) {
          token = match[1];
        }
      }
    }
  }

  if (!token) {
    try {
      const { cookies } = await import('next/headers');
      const cookieStore = await cookies();
      token = cookieStore.get('admin_session')?.value;
    } catch {
      // Context without next/headers cookies
    }
  }

  if (!token || !verifyAdminSession(token)) {
    throw new Error('Unauthorized: Admin session required');
  }

  const [encodedPayload] = token.split('.');
  const payloadRaw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
  const parsed = JSON.parse(payloadRaw) as AdminSessionPayload;
  return parsed;
}

export function getAdminSessionSecret(): string {
  const envSecret = process.env.ADMIN_SESSION_SECRET;
  if (envSecret && envSecret.trim().length > 0) {
    return envSecret;
  }

  if (
    process.env.NEXT_PUBLIC_USE_MOCK === 'true' ||
    process.env.NODE_ENV === 'test'
  ) {
    return FALLBACK_MOCK_SECRET;
  }

  throw new Error('ADMIN_SESSION_SECRET is not configured in non-mock environment');
}

export function signAdminSession(payload?: AdminSessionOptions): string {
  const secret = getAdminSessionSecret();
  const now = Math.floor(Date.now() / 1000);
  const expSeconds = payload?.expSeconds ?? 86400;

  const sessionPayload: AdminSessionPayload = {
    role: payload?.role ?? 'admin',
    iat: now,
    exp: now + expSeconds,
  };

  const encodedPayload = Buffer.from(JSON.stringify(sessionPayload)).toString('base64url');
  const signature = crypto
    .createHmac('sha256', secret)
    .update(encodedPayload)
    .digest('base64url');

  return `${encodedPayload}.${signature}`;
}

export function verifyAdminSession(token: string | null | undefined): boolean {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const secret = getAdminSessionSecret();

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [encodedPayload, signature] = parts;
  if (!encodedPayload || !signature) {
    return false;
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(encodedPayload)
      .digest('base64url');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expectedBuf = Buffer.from(expectedSignature, 'utf8');

    if (sigBuf.length !== expectedBuf.length) {
      return false;
    }

    if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) {
      return false;
    }

    const payloadRaw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(payloadRaw) as AdminSessionPayload;

    if (!parsed || typeof parsed !== 'object') {
      return false;
    }

    if (typeof parsed.exp !== 'number' || !Number.isFinite(parsed.exp)) {
      return false;
    }

    const now = Math.floor(Date.now() / 1000);
    if (parsed.exp <= now) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
}

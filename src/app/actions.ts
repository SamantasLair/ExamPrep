'use server';

import { cookies } from 'next/headers';
import crypto from 'crypto';
import { signAdminSession, verifyAdminSession } from '@/lib/adminSession';

function getAdminPassword(): string | null {
  if (process.env.ADMIN_PASSWORD) {
    return process.env.ADMIN_PASSWORD;
  }
  if (
    process.env.NEXT_PUBLIC_USE_MOCK === 'true' ||
    process.env.NODE_ENV === 'test'
  ) {
    return 'superSeecreetPassword';
  }
  return null;
}

function safeCompare(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export async function loginAdminAction(password: string): Promise<boolean> {
  const adminPassword = getAdminPassword();
  if (!adminPassword || typeof password !== 'string') {
    return false;
  }

  if (!safeCompare(password, adminPassword)) {
    return false;
  }

  const token = await signAdminSession({ role: 'admin' });
  const cookieStore = await cookies();
  cookieStore.set('admin_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 86400,
    path: '/',
  });
  return true;
}

export async function checkAdminAuthAction(): Promise<boolean> {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  if (!session?.value) {
    return false;
  }
  return Boolean(await verifyAdminSession(session.value));
}

export async function logoutAdminAction(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete('admin_session');
}

export interface AdminSession {
  role: string;
  iat: number;
  exp: number;
}

export async function requireAdminSession(): Promise<AdminSession> {
  const cookieStore = await cookies();
  const session = cookieStore.get('admin_session');
  if (!session?.value || typeof session.value !== 'string') {
    throw new Error('Unauthorized: Admin session required');
  }

  let isValid = false;
  try {
    isValid = verifyAdminSession(session.value);
  } catch {
    throw new Error('Unauthorized: Admin session required');
  }

  if (!isValid) {
    throw new Error('Unauthorized: Admin session required');
  }

  try {
    const [encodedPayload] = session.value.split('.');
    const payloadRaw = Buffer.from(encodedPayload, 'base64url').toString('utf8');
    const parsed = JSON.parse(payloadRaw);
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      typeof parsed.role !== 'string' ||
      typeof parsed.iat !== 'number' ||
      typeof parsed.exp !== 'number'
    ) {
      throw new Error('Unauthorized: Admin session required');
    }
    return {
      role: parsed.role,
      iat: parsed.iat,
      exp: parsed.exp,
    };
  } catch {
    throw new Error('Unauthorized: Admin session required');
  }
}


import { NextResponse, type NextRequest } from 'next/server';
import { requireAdminSession, type AdminSessionPayload } from '@/lib/adminSession';

export type AdminRequestGuardResult =
  | { ok: true; session: AdminSessionPayload; response: null }
  | { ok: false; response: NextResponse<{ error: string }> };

/**
 * Validates an incoming admin API request using the signed `admin_session` cookie
 * or Bearer token via `requireAdminSession`.
 */
export async function requireAdminRequest(
  req: Request | NextRequest
): Promise<AdminRequestGuardResult> {
  try {
    const session = await requireAdminSession(req);
    return { ok: true, session, response: null };
  } catch {
    return {
      ok: false,
      response: NextResponse.json(
        { error: 'Unauthorized: Admin session required' },
        { status: 401 }
      ),
    };
  }
}

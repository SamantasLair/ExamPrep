import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const WIPE_ORDER = ['attempts', 'tests', 'questions', 'students'] as const;
type WipeTable = (typeof WIPE_ORDER)[number];

const DangerZoneSchema = z.object({
  target: z.enum(['questions', 'tests', 'attempts', 'students', 'all']),
  confirm: z.literal('DELETE'),
});

const NIL_UUID = '00000000-0000-0000-0000-000000000000';

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ data: null, error: message }, { status });
}

async function wipeTable(table: WipeTable): Promise<{ error: unknown | null }> {
  if (isLocalLanMode) {
    const res = await executeLocalQuery(table, {
      type: 'delete',
      filters: [],
    });
    return { error: res.error ?? null };
  }

  const sentinel = table === 'students' ? '' : NIL_UUID;
  const { error } = await getSupabaseAdmin().from(table).delete().neq('id', sentinel);
  return { error: error ?? null };
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return errorResponse('Invalid JSON request body', 400);
  }

  const validation = DangerZoneSchema.safeParse(rawBody);
  if (!validation.success) {
    const message = validation.error.issues.map((i) => i.message).join('; ') || 'Validation failed';
    return errorResponse(message, 400);
  }

  const { target } = validation.data;
  const tables: readonly WipeTable[] = target === 'all' ? WIPE_ORDER : [target];

  try {
    for (const table of tables) {
      const { error } = await wipeTable(table);
      if (error) {
        return errorResponse(extractErrorMessage(error), 400);
      }
    }

    return NextResponse.json({ data: { target, deleted: true }, error: null }, { status: 200 });
  } catch (err: unknown) {
    console.error('[api/admin/danger-zone] POST error:', err);
    return errorResponse('Internal server error', 500);
  }
}

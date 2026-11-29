import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const DeleteAttemptSchema = z.object({
  id: z.string().trim().min(1, 'Attempt id is required'),
});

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

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    const queryId = new URL(req.url).searchParams.get('id');
    if (!queryId) {
      return errorResponse('Invalid JSON request body', 400);
    }
    rawBody = { id: queryId };
  }

  const validation = DeleteAttemptSchema.safeParse(rawBody);
  if (!validation.success) {
    return errorResponse(`Validation failed: ${validation.error.message}`, 400);
  }

  const { id } = validation.data;

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('attempts', {
          type: 'delete',
          filters: [{ type: 'eq', column: 'id', value: id }],
        })
      : await getSupabaseAdmin().from('attempts').delete().eq('id', id);

    if (result.error) {
      return errorResponse(extractErrorMessage(result.error), 400);
    }

    return NextResponse.json({ data: result.data ?? null, error: null }, { status: 200 });
  } catch (err: unknown) {
    console.error('[api/admin/attempts] DELETE error:', err);
    return errorResponse('Internal server error', 500);
  }
}

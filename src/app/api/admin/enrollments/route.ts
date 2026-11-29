import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const EnrollmentItemSchema = z.object({
  id: z.string().trim().min(1).optional(),
  user_id: z.string().trim().min(1, 'user_id is required'),
  course_id: z.string().trim().min(1, 'course_id is required'),
  status: z.string().trim().min(1).optional(),
  policy: z.string().trim().min(1).optional(),
  assigned_at: z.string().nullable().optional(),
  due_date: z.string().nullable().optional(),
  completed_at: z.string().nullable().optional(),
  progress_pct: z.number().min(0).max(100).optional(),
});

const PostEnrollmentBodySchema = z.union([
  z.object({
    items: z.array(EnrollmentItemSchema).min(1, 'At least one enrollment is required'),
  }),
  EnrollmentItemSchema,
]);

const DeleteEnrollmentSchema = z.object({
  course_id: z.string().trim().min(1, 'course_id is required'),
  user_id: z.string().trim().min(1, 'user_id is required'),
});

async function parseJsonBody(req: NextRequest): Promise<{ ok: true; body: unknown } | { ok: false }> {
  try {
    const body = await req.json();
    return { ok: true, body };
  } catch {
    return { ok: false };
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  const parsedJson = await parseJsonBody(req);
  if (!parsedJson.ok) {
    return NextResponse.json({ data: null, error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = PostEnrollmentBodySchema.safeParse(parsedJson.body);
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'Invalid enrollment payload' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const isBatch = 'items' in payload;
  const rows = isBatch ? payload.items : [payload];

  if (isLocalLanMode) {
    const result = await executeLocalQuery('course_enrollments', {
      type: 'upsert',
      data: isBatch ? rows : rows[0],
      upsertOptions: { onConflict: 'user_id,course_id' },
    });
    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error.message || 'Local DB error' },
        { status: 400 }
      );
    }
    return NextResponse.json({ data: result.data, error: null }, { status: 201 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('course_enrollments')
      .upsert(rows, { onConflict: 'user_id,course_id' })
      .select();

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data: isBatch ? data : (data?.[0] ?? null), error: null }, { status: 201 });
  } catch (err) {
    console.error('[api/admin/enrollments] POST error:', err);
    return NextResponse.json(
      { data: null, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  const parsedJson = await parseJsonBody(req);
  const bodyObj =
    parsedJson.ok && parsedJson.body && typeof parsedJson.body === 'object'
      ? (parsedJson.body as Record<string, unknown>)
      : null;
  const searchParams = new URL(req.url).searchParams;

  const parsed = DeleteEnrollmentSchema.safeParse({
    course_id: bodyObj?.course_id ?? searchParams.get('course_id'),
    user_id: bodyObj?.user_id ?? searchParams.get('user_id'),
  });
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'course_id and user_id are required' },
      { status: 400 }
    );
  }

  const { course_id, user_id } = parsed.data;

  if (isLocalLanMode) {
    const result = await executeLocalQuery('course_enrollments', {
      type: 'delete',
      filters: [
        { type: 'eq', column: 'course_id', value: course_id },
        { type: 'eq', column: 'user_id', value: user_id },
      ],
    });
    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error.message || 'Local DB error' },
        { status: 400 }
      );
    }
    return NextResponse.json({ data: { course_id, user_id }, error: null }, { status: 200 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin
      .from('course_enrollments')
      .delete()
      .eq('course_id', course_id)
      .eq('user_id', user_id);

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data: { course_id, user_id }, error: null }, { status: 200 });
  } catch (err) {
    console.error('[api/admin/enrollments] POST error:', err);
    return NextResponse.json(
      { data: null, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const StudentItemSchema = z.object({
  id: z.string().trim().min(1, 'Student id is required'),
  name: z.string().trim().min(1, 'Student name is required'),
  birthday: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
});

const PostStudentBodySchema = z.union([
  z.object({
    items: z.array(StudentItemSchema).min(1, 'At least one student is required'),
    upsert: z.boolean().optional(),
  }),
  StudentItemSchema.extend({
    upsert: z.boolean().optional(),
  }),
]);

const PatchStudentBodySchema = z
  .object({
    id: z.string().trim().min(1, 'Student id is required'),
    name: z.string().trim().min(1).optional(),
    birthday: z.string().nullable().optional(),
    avatar_url: z.string().nullable().optional(),
  })
  .refine(
    (v) => v.name !== undefined || v.birthday !== undefined || v.avatar_url !== undefined,
    { message: 'At least one field to update is required' }
  );

const DeleteStudentBodySchema = z.object({
  id: z.string().trim().min(1, 'Student id is required'),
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

  const parsed = PostStudentBodySchema.safeParse(parsedJson.body);
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'Invalid student payload' },
      { status: 400 }
    );
  }

  const payload = parsed.data;
  const isBatch = 'items' in payload;
  const upsert = Boolean(payload.upsert);
  const rows = 'items' in payload
    ? payload.items
    : [{
        id: payload.id,
        name: payload.name,
        ...(payload.birthday !== undefined ? { birthday: payload.birthday } : {}),
        ...(payload.avatar_url !== undefined ? { avatar_url: payload.avatar_url } : {}),
      }];

  if (isLocalLanMode) {
    const result = await executeLocalQuery('students', {
      type: upsert ? 'upsert' : 'insert',
      data: isBatch ? rows : rows[0],
      ...(upsert ? { upsertOptions: { onConflict: 'id' } } : {}),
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
    const query = upsert
      ? supabaseAdmin.from('students').upsert(rows, { onConflict: 'id' }).select()
      : supabaseAdmin.from('students').insert(rows).select();

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data: isBatch ? data : (data?.[0] ?? null), error: null }, { status: 201 });
  } catch (err) {
    console.error('[api/admin/students] Error:', err);
    return NextResponse.json(
      { data: null, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  const parsedJson = await parseJsonBody(req);
  if (!parsedJson.ok) {
    return NextResponse.json({ data: null, error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = PatchStudentBodySchema.safeParse(parsedJson.body);
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'Invalid student update payload' },
      { status: 400 }
    );
  }

  const { id, ...fields } = parsed.data;

  if (isLocalLanMode) {
    const result = await executeLocalQuery('students', {
      type: 'update',
      data: fields,
      filters: [{ type: 'eq', column: 'id', value: id }],
    });
    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error.message || 'Local DB error' },
        { status: 400 }
      );
    }
    return NextResponse.json({ data: result.data, error: null }, { status: 200 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { data, error } = await supabaseAdmin
      .from('students')
      .update(fields)
      .eq('id', id)
      .select()
      .maybeSingle();

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data, error: null }, { status: 200 });
  } catch (err) {
    console.error('[api/admin/students] Error:', err);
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
  const rawId =
    parsedJson.ok && parsedJson.body && typeof parsedJson.body === 'object'
      ? (parsedJson.body as Record<string, unknown>).id
      : new URL(req.url).searchParams.get('id');

  const parsed = DeleteStudentBodySchema.safeParse({ id: rawId });
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'Student id is required' },
      { status: 400 }
    );
  }

  const { id } = parsed.data;

  if (isLocalLanMode) {
    const result = await executeLocalQuery('students', {
      type: 'delete',
      filters: [{ type: 'eq', column: 'id', value: id }],
    });
    if (result.error) {
      return NextResponse.json(
        { data: null, error: result.error.message || 'Local DB error' },
        { status: 400 }
      );
    }
    return NextResponse.json({ data: { id }, error: null }, { status: 200 });
  }

  try {
    const supabaseAdmin = getSupabaseAdmin();
    const { error } = await supabaseAdmin.from('students').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ data: null, error: error.message }, { status: 400 });
    }
    return NextResponse.json({ data: { id }, error: null }, { status: 200 });
  } catch (err) {
    console.error('[api/admin/students] Error:', err);
    return NextResponse.json(
      { data: null, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

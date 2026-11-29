import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const QuestionTypeSchema = z.enum(['MCQ', 'ESSAY', 'MULTI', 'MATCHING', 'FILL_BLANK']);
const LabelsSchema = z.record(z.string(), z.array(z.string()));

const QuestionItemSchema = z.object({
  id: z.string().min(1).optional(),
  body: z.string().min(1),
  type: QuestionTypeSchema,
  labels: LabelsSchema.default({}),
  stimulus_id: z.string().nullable().optional(),
  chain_index: z.number().int().nullable().optional(),
});

const PostBodySchema = z.union([
  z.object({ items: z.array(QuestionItemSchema).min(1) }),
  QuestionItemSchema,
]);

const PatchBodySchema = z
  .object({
    id: z.string().min(1),
    body: z.string().min(1).optional(),
    type: QuestionTypeSchema.optional(),
    labels: LabelsSchema.optional(),
    stimulus_id: z.string().nullable().optional(),
    chain_index: z.number().int().nullable().optional(),
  })
  .refine(
    (val) =>
      val.body !== undefined ||
      val.type !== undefined ||
      val.labels !== undefined ||
      val.stimulus_id !== undefined ||
      val.chain_index !== undefined,
    { message: 'At least one field to update is required' }
  );

const DeleteBodySchema = z.union([
  z.object({ id: z.string().min(1) }),
  z.object({ ids: z.array(z.string().min(1)).min(1) }),
]);

function jsonError(error: string, status: number) {
  return NextResponse.json({ data: null, count: null, error }, { status });
}

function parsePagination(searchParams: URLSearchParams) {
  const rawOffset = searchParams.get('offset');
  const rawLimit = searchParams.get('limit');
  const parsedOffset = rawOffset && rawOffset.trim() !== '' ? Number(rawOffset) : 0;
  const parsedLimit = rawLimit && rawLimit.trim() !== '' ? Number(rawLimit) : 20;
  const offset = Number.isFinite(parsedOffset) ? Math.max(0, Math.floor(parsedOffset)) : 0;
  const limit = Number.isFinite(parsedLimit)
    ? Math.min(200, Math.max(1, Math.floor(parsedLimit)))
    : 20;
  return { offset, limit, from: offset, to: offset + limit - 1 };
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get('ids');
    const ids = idsParam ? idsParam.split(',').map((s) => s.trim()).filter(Boolean) : [];
    const typeParam = searchParams.get('type')?.trim();
    const searchParam = searchParams.get('search')?.trim();
    const countExact = searchParams.get('count') === 'exact';
    const { from, to } = parsePagination(searchParams);

    let validatedType: z.infer<typeof QuestionTypeSchema> | undefined;
    if (typeParam) {
      const parsedType = QuestionTypeSchema.safeParse(typeParam);
      if (!parsedType.success) {
        return jsonError('Invalid question type', 400);
      }
      validatedType = parsedType.data;
    }

    if (isLocalLanMode) {
      const filters: Array<
        | { type: 'in'; column: string; value: string[] }
        | { type: 'eq'; column: string; value: string }
        | { type: 'ilike'; column: string; value: string }
      > = [];
      if (ids.length > 0) filters.push({ type: 'in', column: 'id', value: ids });
      if (validatedType) filters.push({ type: 'eq', column: 'type', value: validatedType });
      if (searchParam) filters.push({ type: 'ilike', column: 'body', value: `%${searchParam}%` });

      const { data, count, error } = await executeLocalQuery('questions', {
        type: 'select',
        filters,
        range: { from, to },
        count: countExact ? 'exact' : undefined,
      });

      if (error) return jsonError('Failed to fetch questions', 500);
      return NextResponse.json({ data: data ?? [], count: count ?? null, error: null }, { status: 200 });
    }

    let query = getSupabaseAdmin()
      .from('questions')
      .select('*', countExact ? { count: 'exact' } : undefined);

    if (ids.length > 0) query = query.in('id', ids);
    if (validatedType) query = query.eq('type', validatedType);
    if (searchParam) query = query.ilike('body', `%${searchParam}%`);

    const { data, count, error } = await query.range(from, to);
    if (error) return jsonError('Failed to fetch questions', 500);
    return NextResponse.json({ data: data ?? [], count: count ?? null, error: null }, { status: 200 });
  } catch {
    return jsonError('Internal server error', 500);
  }
}

async function parseRequestBody<T>(req: NextRequest, schema: z.ZodType<T>) {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { ok: false as const, response: jsonError('Invalid JSON request body', 400) };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const message = parsed.error.issues.map((i) => i.message).join('; ') || 'Validation error';
    return { ok: false as const, response: jsonError(message, 400) };
  }
  return { ok: true as const, data: parsed.data };
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const parsed = await parseRequestBody(req, PostBodySchema);
    if (!parsed.ok) return parsed.response;

    const payload = 'items' in parsed.data ? parsed.data.items : [parsed.data];

    if (isLocalLanMode) {
      const { data, error } = await executeLocalQuery('questions', {
        type: 'insert',
        data: payload,
      });
      if (error) return jsonError('Failed to create question(s)', 400);
      return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 201 });
    }

    const { data, error } = await getSupabaseAdmin()
      .from('questions')
      .insert(payload)
      .select();

    if (error) return jsonError('Failed to create question(s)', 400);
    return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 201 });
  } catch {
    return jsonError('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const parsed = await parseRequestBody(req, PatchBodySchema);
    if (!parsed.ok) return parsed.response;

    const { id, ...fields } = parsed.data;

    if (isLocalLanMode) {
      const { data, error } = await executeLocalQuery('questions', {
        type: 'update',
        data: fields,
        filters: [{ type: 'eq', column: 'id', value: id }],
      });
      if (error) return jsonError('Failed to update question', 400);
      return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 200 });
    }

    const { data, error } = await getSupabaseAdmin()
      .from('questions')
      .update(fields)
      .eq('id', id)
      .select();

    if (error) return jsonError('Failed to update question', 400);
    return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 200 });
  } catch {
    return jsonError('Internal server error', 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const parsed = await parseRequestBody(req, DeleteBodySchema);
    if (!parsed.ok) return parsed.response;

    if (isLocalLanMode) {
      const filter =
        'ids' in parsed.data
          ? { type: 'in' as const, column: 'id', value: parsed.data.ids }
          : { type: 'eq' as const, column: 'id', value: parsed.data.id };

      const { data, error } = await executeLocalQuery('questions', {
        type: 'delete',
        filters: [filter],
      });
      if (error) return jsonError('Failed to delete question(s)', 400);
      return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 200 });
    }

    const query = getSupabaseAdmin().from('questions').delete();
    const { data, error } =
      'ids' in parsed.data
        ? await query.in('id', parsed.data.ids)
        : await query.eq('id', parsed.data.id);

    if (error) return jsonError('Failed to delete question(s)', 400);
    return NextResponse.json({ data: data ?? [], count: null, error: null }, { status: 200 });
  } catch {
    return jsonError('Internal server error', 500);
  }
}

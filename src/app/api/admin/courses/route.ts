import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const CourseLevelSchema = z.enum(['SD', 'SMP', 'SMA', 'UTBK', 'OLIMPIADE', 'UMUM', 'KULIAH']);

const CreateCourseSchema = z.object({
  title: z.string().trim().min(1, 'Course title is required'),
  slug: z.string().trim().min(1).optional(),
  description: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  level: CourseLevelSchema.optional(),
  tags: z.array(z.string()).optional(),
  estimated_hours: z.number().finite().nonnegative().optional(),
  labels: z.record(z.string(), z.unknown()).nullable().optional(),
  categories: z.array(z.unknown()).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
});

const UpdateCourseSchema = z.object({
  id: z.string().trim().min(1, 'Course id is required'),
  title: z.string().trim().min(1, 'Course title cannot be empty').optional(),
  slug: z.string().trim().min(1).optional(),
  description: z.string().nullable().optional(),
  cover_url: z.string().nullable().optional(),
  level: CourseLevelSchema.optional(),
  tags: z.array(z.string()).optional(),
  estimated_hours: z.number().finite().nonnegative().optional(),
  labels: z.record(z.string(), z.unknown()).nullable().optional(),
  categories: z.array(z.unknown()).optional(),
  settings: z.record(z.string(), z.unknown()).optional(),
  updated_at: z.string().optional(),
});

const DeleteCourseSchema = z.object({
  id: z.string().trim().min(1, 'Course id is required'),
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

async function parseJsonBody(req: NextRequest): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    const body = await req.json();
    return { ok: true, body };
  } catch {
    return { ok: false, response: errorResponse('Invalid JSON request body', 400) };
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) return parsedBody.response;

  const validation = CreateCourseSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return errorResponse(`Validation failed: ${validation.error.message}`, 400);
  }

  const payload = validation.data;

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('courses', { type: 'insert', data: payload, single: true })
      : await getSupabaseAdmin().from('courses').insert(payload).select().single();

    if (result.error) {
      return errorResponse(extractErrorMessage(result.error), 400);
    }

    return NextResponse.json({ data: result.data, error: null }, { status: 201 });
  } catch (err: unknown) {
    console.error('[api/admin/courses] Error:', err);
    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAdminRequest(req);
  if (!auth.ok) return auth.response;

  const parsedBody = await parseJsonBody(req);
  if (!parsedBody.ok) return parsedBody.response;

  const validation = UpdateCourseSchema.safeParse(parsedBody.body);
  if (!validation.success) {
    return errorResponse(`Validation failed: ${validation.error.message}`, 400);
  }

  const { id, ...updateFields } = validation.data;
  if (Object.keys(updateFields).length === 0) {
    return errorResponse('At least one field to update is required', 400);
  }

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('courses', {
          type: 'update',
          filters: [{ type: 'eq', column: 'id', value: id }],
          data: updateFields,
        })
      : await getSupabaseAdmin().from('courses').update(updateFields).eq('id', id).select();

    if (result.error) {
      return errorResponse(extractErrorMessage(result.error), 400);
    }

    return NextResponse.json({ data: result.data, error: null }, { status: 200 });
  } catch (err: unknown) {
    console.error('[api/admin/courses] Error:', err);
    return errorResponse('Internal server error', 500);
  }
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

  const validation = DeleteCourseSchema.safeParse(rawBody);
  if (!validation.success) {
    return errorResponse(`Validation failed: ${validation.error.message}`, 400);
  }

  const { id } = validation.data;

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('courses', {
          type: 'delete',
          filters: [{ type: 'eq', column: 'id', value: id }],
        })
      : await getSupabaseAdmin().from('courses').delete().eq('id', id);

    if (result.error) {
      return errorResponse(extractErrorMessage(result.error), 400);
    }

    return NextResponse.json({ data: result.data ?? null, error: null }, { status: 200 });
  } catch (err: unknown) {
    console.error('[api/admin/courses] Error:', err);
    return errorResponse('Internal server error', 500);
  }
}

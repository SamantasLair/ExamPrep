import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminRequest } from '@/lib/adminAuthGuard';
import { isLocalLanMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const CreateTestSchema = z.object({
  title: z.string().trim().min(1, 'Test title is required'),
  description: z.string().nullable().optional(),
  raw_markdown: z.string(),
  duration_minutes: z.number().finite().positive().default(60),
  passing_grade: z.number().finite().min(0).max(100).default(70),
  start_at: z.string().nullable().optional(),
  end_at: z.string().nullable().optional(),
  show_answer: z.boolean().default(true),
  immediate_feedback: z.boolean().default(false),
  enable_proctoring: z.boolean().default(false),
  enable_tip_penalty: z.boolean().default(false),
  penalty_theory_config: z.string().optional(),
  penalty_practice_config: z.string().optional(),
  correct_answers: z.record(z.string(), z.string()).optional(),
  created_by: z.string().nullable().optional(),
});

const UpdateTestSchema = z.object({
  id: z.string().trim().min(1, 'Test id is required'),
  title: z.string().trim().min(1, 'Test title cannot be empty').optional(),
  description: z.string().nullable().optional(),
  raw_markdown: z.string().optional(),
  duration_minutes: z.number().finite().positive().optional(),
  passing_grade: z.number().finite().min(0).max(100).optional(),
  start_at: z.string().nullable().optional(),
  end_at: z.string().nullable().optional(),
  show_answer: z.boolean().optional(),
  immediate_feedback: z.boolean().optional(),
  enable_proctoring: z.boolean().optional(),
  enable_tip_penalty: z.boolean().optional(),
  penalty_theory_config: z.string().optional(),
  penalty_practice_config: z.string().optional(),
  correct_answers: z.record(z.string(), z.string()).optional(),
  created_by: z.string().nullable().optional(),
});

const DeleteTestSchema = z.object({
  id: z.string().trim().min(1, 'Test id is required'),
});

function errorResponse(message: string, status = 400) {
  return NextResponse.json({ data: null, error: message }, { status });
}

function normalizeTestRow(row: Record<string, unknown>) {
  return {
    ...row,
    description: row.description ?? null,
    start_at: row.start_at ?? null,
    end_at: row.end_at ?? null,
    created_by: row.created_by ?? null,
    raw_markdown: typeof row.raw_markdown === 'string' ? row.raw_markdown : '',
    show_answer: Boolean(row.show_answer),
    immediate_feedback: Boolean(row.immediate_feedback),
    enable_proctoring: Boolean(row.enable_proctoring),
    enable_tip_penalty: Boolean(row.enable_tip_penalty),
  };
}

async function parseJsonBody(req: NextRequest): Promise<{ ok: true; body: unknown } | { ok: false; response: NextResponse }> {
  try {
    const body = await req.json();
    return { ok: true, body };
  } catch {
    return { ok: false, response: errorResponse('Invalid JSON request body', 400) };
  }
}

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const rawId = new URL(req.url).searchParams.get('id');
    const id = rawId?.trim() ?? null;
    if (rawId !== null && !id) {
      return errorResponse('Validation failed: Test id cannot be empty', 400);
    }

    if (id) {
      const result = isLocalLanMode
        ? await executeLocalQuery('tests', {
            type: 'select',
            filters: [{ type: 'eq', column: 'id', value: id }],
            maybeSingle: true,
          })
        : await getSupabaseAdmin().from('tests').select('*').eq('id', id).maybeSingle();

      if (result.error) {
        return errorResponse('Internal server error', 500);
      }

      const normalized =
        result.data && typeof result.data === 'object'
          ? normalizeTestRow(result.data as Record<string, unknown>)
          : null;

      return NextResponse.json({ data: normalized, error: null }, { status: 200 });
    }

    const result = isLocalLanMode
      ? await executeLocalQuery('tests', {
          type: 'select',
          order: { column: 'created_at', ascending: false },
          limit: 50,
        })
      : await getSupabaseAdmin().from('tests').select('*').order('created_at', { ascending: false }).limit(50);

    if (result.error) {
      return errorResponse('Internal server error', 500);
    }

    const normalizedList = Array.isArray(result.data)
      ? result.data.map((row) =>
          row && typeof row === 'object' ? normalizeTestRow(row as Record<string, unknown>) : row
        )
      : [];

    return NextResponse.json({ data: normalizedList, error: null }, { status: 200 });
  } catch {
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const validation = CreateTestSchema.safeParse(parsedBody.body);
    if (!validation.success) {
      return errorResponse(`Validation failed: ${validation.error.message}`, 400);
    }

    const payload = validation.data;
    const result = isLocalLanMode
      ? await executeLocalQuery('tests', { type: 'insert', data: payload })
      : await getSupabaseAdmin().from('tests').insert(payload).select();

    if (result.error) {
      return errorResponse('Internal server error', 500);
    }

    return NextResponse.json({ data: result.data ?? null, error: null }, { status: 201 });
  } catch {
    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAdminRequest(req);
    if (!auth.ok) return auth.response;

    const parsedBody = await parseJsonBody(req);
    if (!parsedBody.ok) return parsedBody.response;

    const validation = UpdateTestSchema.safeParse(parsedBody.body);
    if (!validation.success) {
      return errorResponse(`Validation failed: ${validation.error.message}`, 400);
    }

    const { id, ...updateFields } = validation.data;
    if (Object.keys(updateFields).length === 0) {
      return errorResponse('At least one field to update is required', 400);
    }

    const result = isLocalLanMode
      ? await executeLocalQuery('tests', {
          type: 'update',
          filters: [{ type: 'eq', column: 'id', value: id }],
          data: updateFields,
        })
      : await getSupabaseAdmin().from('tests').update(updateFields).eq('id', id).select();

    if (result.error) {
      return errorResponse('Internal server error', 500);
    }

    return NextResponse.json({ data: result.data ?? null, error: null }, { status: 200 });
  } catch {
    return errorResponse('Internal server error', 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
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

    const validation = DeleteTestSchema.safeParse(rawBody);
    if (!validation.success) {
      return errorResponse(`Validation failed: ${validation.error.message}`, 400);
    }

    const { id } = validation.data;
    const result = isLocalLanMode
      ? await executeLocalQuery('tests', {
          type: 'delete',
          filters: [{ type: 'eq', column: 'id', value: id }],
        })
      : await getSupabaseAdmin().from('tests').delete().eq('id', id);

    if (result.error) {
      return errorResponse('Internal server error', 500);
    }

    return NextResponse.json({ data: result.data ?? null, error: null }, { status: 200 });
  } catch {
    return errorResponse('Internal server error', 500);
  }
}

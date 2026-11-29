import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { requireAdminSession } from '@/lib/adminSession';
import { sanitizeTestRow, stripAnswersFromMarkdown } from '@/lib/examSanitizer';
import { executeLocalQuery, executeLocalRpc } from '@/lib/localDb/engine';
import type { TestRow } from '@/lib/types';

export const ALLOWED_TABLES = [
  'students',
  'tests',
  'questions',
  'attempts',
  'courses',
  'course_enrollments',
  'course_categories',
  'course_chapters',
  'course_subchapters',
  'course_materials',
  'course_exercises',
  'course_quizzes',
  'user_course_progress',
] as const;

export type AllowedTable = (typeof ALLOWED_TABLES)[number];

const ALLOWED_TABLE_SET = new Set<string>(ALLOWED_TABLES);

export const ALLOWED_RPCS = [
  'calculate_irt',
  'sync_course_progress_batch',
] as const;

const ALLOWED_RPC_SET = new Set<string>(ALLOWED_RPCS);

const FilterSchema = z
  .object({
    type: z.enum(['eq', 'neq', 'in', 'ilike', 'gte', 'lte', 'contains']),
    column: z.string(),
    value: z.any(),
  })
  .passthrough();

const OrderSchema = z
  .object({
    column: z.string(),
    ascending: z.boolean().optional(),
  })
  .passthrough();

const RangeSchema = z
  .object({
    from: z.number(),
    to: z.number(),
  })
  .passthrough();

const QueryPayloadSchema = z
  .object({
    type: z.enum(['select', 'insert', 'update', 'upsert', 'delete']).optional(),
    mutationType: z.enum(['select', 'insert', 'update', 'upsert', 'delete']).optional(),
    selectedColumns: z.string().optional(),
    count: z.literal('exact').optional(),
    filters: z.array(FilterSchema).optional(),
    order: OrderSchema.optional(),
    limit: z.number().optional(),
    limitCount: z.number().optional(),
    range: RangeSchema.optional(),
    rangeBounds: RangeSchema.optional(),
    single: z.boolean().optional(),
    isSingle: z.boolean().optional(),
    maybeSingle: z.boolean().optional(),
    isMaybeSingle: z.boolean().optional(),
    data: z.any().optional(),
    mutationData: z.any().optional(),
    upsertOptions: z
      .object({
        onConflict: z.string().optional(),
        ignoreDuplicates: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const RequestSchema = z
  .object({
    type: z.enum(['query', 'rpc', 'select', 'insert', 'update', 'upsert', 'delete']).optional(),
    table: z.string().optional(),
    query: QueryPayloadSchema.optional(),
    mutationType: z.enum(['select', 'insert', 'update', 'upsert', 'delete']).optional(),
    selectedColumns: z.string().optional(),
    count: z.literal('exact').optional(),
    filters: z.array(FilterSchema).optional(),
    order: OrderSchema.optional(),
    limit: z.number().optional(),
    limitCount: z.number().optional(),
    range: RangeSchema.optional(),
    rangeBounds: RangeSchema.optional(),
    single: z.boolean().optional(),
    isSingle: z.boolean().optional(),
    maybeSingle: z.boolean().optional(),
    isMaybeSingle: z.boolean().optional(),
    data: z.any().optional(),
    mutationData: z.any().optional(),
    upsertOptions: z
      .object({
        onConflict: z.string().optional(),
        ignoreDuplicates: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
    rpc: z.string().optional(),
    fnName: z.string().optional(),
    fn: z.string().optional(),
    params: z.record(z.string(), z.any()).optional(),
  })
  .passthrough();

function isPublicAllowed(
  table: string,
  action: 'select' | 'insert' | 'update' | 'upsert' | 'delete'
): boolean {
  if (action === 'select') {
    return true;
  }
  if (table === 'attempts' && action === 'insert') {
    return true;
  }
  if (table === 'user_course_progress' && action === 'upsert') {
    return true;
  }
  return false;
}

export async function POST(req: NextRequest) {
  let bodyJson: unknown;
  try {
    bodyJson = await req.json();
  } catch {
    return NextResponse.json(
      { data: null, error: 'Invalid JSON request body' },
      { status: 400 }
    );
  }

  const parseResult = RequestSchema.safeParse(bodyJson);
  if (!parseResult.success) {
    return NextResponse.json(
      { data: null, error: `Invalid payload schema: ${parseResult.error.message}` },
      { status: 400 }
    );
  }

  const body = parseResult.data;

  // Handle RPC
  const rpcName = body.rpc || body.fnName || body.fn;
  if (rpcName || body.type === 'rpc') {
    if (!rpcName) {
      return NextResponse.json(
        { data: null, error: 'RPC function name is required' },
        { status: 400 }
      );
    }

    if (!ALLOWED_RPC_SET.has(rpcName)) {
      return NextResponse.json(
        { data: null, error: `Unknown or forbidden RPC function: '${rpcName}'` },
        { status: 400 }
      );
    }

    try {
      const result = await executeLocalRpc(rpcName, body.params);
      if (result.error) {
        const errorMsg =
          typeof result.error === 'object' && result.error !== null && 'message' in result.error
            ? (result.error as { message: string }).message
            : String(result.error);
        return NextResponse.json(
          { data: null, error: errorMsg },
          { status: 400 }
        );
      }
      return NextResponse.json({ data: result.data, error: null });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Internal server error';
      return NextResponse.json(
        { data: null, error: message },
        { status: 500 }
      );
    }
  }

  // Handle Query
  const table = body.table;
  if (!table) {
    return NextResponse.json(
      { data: null, error: 'Missing required field: table' },
      { status: 400 }
    );
  }

  if (!ALLOWED_TABLE_SET.has(table)) {
    return NextResponse.json(
      { data: null, error: `Unknown or forbidden table: '${table}'` },
      { status: 400 }
    );
  }

  const rawQuery = body.query || body;
  const rawAction =
    rawQuery.type && rawQuery.type !== 'query'
      ? rawQuery.type
      : rawQuery.mutationType || (body.type && body.type !== 'query' ? body.type : 'select');
  const action = (rawAction || 'select') as 'select' | 'insert' | 'update' | 'upsert' | 'delete';

  // RBAC Enforcement
  let isAdmin = false;
  if (!isPublicAllowed(table, action)) {
    try {
      await requireAdminSession(req);
      isAdmin = true;
    } catch {
      return NextResponse.json(
        { data: null, error: 'Unauthorized: Admin session required' },
        { status: 401 }
      );
    }
  } else if (action === 'select' && (table === 'tests' || table === 'questions')) {
    try {
      await requireAdminSession(req);
      isAdmin = true;
    } catch {
      isAdmin = false;
    }
  }

  const queryPayload = {
    type: action,
    selectedColumns: rawQuery.selectedColumns,
    count: rawQuery.count,
    filters: rawQuery.filters,
    order: rawQuery.order,
    limit: rawQuery.limit ?? rawQuery.limitCount,
    range: rawQuery.range ?? rawQuery.rangeBounds,
    single: rawQuery.single ?? rawQuery.isSingle,
    maybeSingle: rawQuery.maybeSingle ?? rawQuery.isMaybeSingle,
    data: rawQuery.data ?? rawQuery.mutationData,
    upsertOptions: rawQuery.upsertOptions,
  };

  try {
    const result = await executeLocalQuery(table, queryPayload);
    if (result.error) {
      const errorMsg =
        typeof result.error === 'object' && result.error !== null && 'message' in result.error
          ? (result.error as { message: string }).message
          : String(result.error);
      return NextResponse.json(
        { data: null, error: errorMsg },
        { status: 400 }
      );
    }

    let responseData = result.data;
    if (!isAdmin && action === 'select' && responseData) {
      if (table === 'tests') {
        responseData = Array.isArray(responseData)
          ? responseData.map((row) => sanitizeTestRow(row as TestRow))
          : sanitizeTestRow(responseData as TestRow);
      } else if (table === 'questions') {
        const sanitizeQuestionRow = (row: Record<string, unknown>) => ({
          ...row,
          body: typeof row.body === 'string' ? stripAnswersFromMarkdown(row.body) : row.body,
        });
        responseData = Array.isArray(responseData)
          ? responseData.map((row) => sanitizeQuestionRow(row as Record<string, unknown>))
          : sanitizeQuestionRow(responseData as Record<string, unknown>);
      }
    }

    const responsePayload: { data: unknown; error: null; count?: number | null } = {
      data: responseData,
      error: null,
    };
    if (result.count !== undefined) {
      responsePayload.count = result.count;
    }

    return NextResponse.json(responsePayload);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal server error';
    return NextResponse.json(
      { data: null, error: message },
      { status: 500 }
    );
  }
}

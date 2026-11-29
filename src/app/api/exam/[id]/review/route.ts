import { NextRequest, NextResponse } from 'next/server';
import { sanitizeQuestions, sanitizeTestRow } from '@/lib/examSanitizer';
import { executeLocalQuery, type LocalQueryFilter } from '@/lib/localDb/engine';
import { parseMarkdown } from '@/lib/parser';
import { isLocalLanMode } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import type { AttemptRow, TestRow } from '@/lib/types';

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

async function findCompletedAttempt(
  testId: string,
  studentId: string,
  attemptId?: string
): Promise<{ data: AttemptRow | null; error: unknown }> {
  if (isLocalLanMode) {
    const filters: LocalQueryFilter[] = [
      { type: 'eq', column: 'test_id', value: testId },
      { type: 'eq', column: 'student_id', value: studentId },
      { type: 'eq', column: 'status', value: 'finished' },
    ];
    if (attemptId) {
      filters.push({ type: 'eq', column: 'id', value: attemptId });
    }
    const res = await executeLocalQuery('attempts', {
      type: 'select',
      filters,
      order: { column: 'finished_at', ascending: false },
      limit: 1,
      maybeSingle: true,
    });
    return { data: (res.data as AttemptRow | null) ?? null, error: res.error };
  }

  let query = getSupabaseAdmin()
    .from('attempts')
    .select('*')
    .eq('test_id', testId)
    .eq('student_id', studentId)
    .eq('status', 'finished');

  if (attemptId) {
    query = query.eq('id', attemptId);
  }

  const res = await query
    .order('finished_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  return { data: (res.data as AttemptRow | null) ?? null, error: res.error };
}

async function fetchTestById(testId: string): Promise<{ data: TestRow | null; error: unknown }> {
  if (isLocalLanMode) {
    const res = await executeLocalQuery('tests', {
      type: 'select',
      filters: [{ type: 'eq', column: 'id', value: testId }],
      maybeSingle: true,
    });
    return { data: (res.data as TestRow | null) ?? null, error: res.error };
  }

  const res = await getSupabaseAdmin()
    .from('tests')
    .select('*')
    .eq('id', testId)
    .maybeSingle();

  return { data: (res.data as TestRow | null) ?? null, error: res.error };
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const searchParams = req.nextUrl.searchParams;
  const studentId = searchParams.get('studentId')?.trim();
  const attemptId = searchParams.get('attemptId')?.trim() || undefined;

  if (!studentId) {
    return NextResponse.json(
      { error: 'Bad Request: studentId query parameter is required' },
      { status: 400 }
    );
  }

  try {
    const attemptResult = await findCompletedAttempt(id, studentId, attemptId);
    if (attemptResult.error) {
      return NextResponse.json(
        { error: extractErrorMessage(attemptResult.error) },
        { status: 500 }
      );
    }

    if (!attemptResult.data) {
      return NextResponse.json(
        { error: 'Forbidden: Completed attempt required before viewing review' },
        { status: 403 }
      );
    }

    const testResult = await fetchTestById(id);
    if (testResult.error) {
      return NextResponse.json(
        { error: extractErrorMessage(testResult.error) },
        { status: 500 }
      );
    }

    if (!testResult.data) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const test = testResult.data;
    const attempt = attemptResult.data;
    const parsedQuestions = parseMarkdown(test.raw_markdown ?? '');

    if (test.show_answer === false) {
      return NextResponse.json(
        {
          test: sanitizeTestRow(test),
          attempt,
          questions: sanitizeQuestions(parsedQuestions),
        },
        { status: 200 }
      );
    }

    return NextResponse.json(
      {
        test,
        attempt,
        questions: parsedQuestions,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    return NextResponse.json(
      { error: extractErrorMessage(error) },
      { status: 500 }
    );
  }
}

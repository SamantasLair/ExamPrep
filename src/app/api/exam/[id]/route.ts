import { NextRequest, NextResponse } from 'next/server';
import { sanitizeQuestions, sanitizeTestRow } from '@/lib/examSanitizer';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { parseMarkdown } from '@/lib/parser';
import { isLocalLanMode } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import type { TestRow } from '@/lib/types';

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const testId = id?.trim();

  if (!testId) {
    return NextResponse.json({ error: 'Test id is required' }, { status: 400 });
  }

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('tests', {
          type: 'select',
          filters: [{ type: 'eq', column: 'id', value: testId }],
          maybeSingle: true,
        })
      : await getSupabaseAdmin()
          .from('tests')
          .select('*')
          .eq('id', testId)
          .maybeSingle();

    if (result.error) {
      return NextResponse.json(
        { error: extractErrorMessage(result.error) },
        { status: 500 }
      );
    }

    if (!result.data) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    const test = result.data as TestRow;
    const sanitizedTest = sanitizeTestRow(test);
    const sanitizedQuestions = sanitizeQuestions(
      parseMarkdown(test.raw_markdown || '')
    );

    return NextResponse.json(
      { test: sanitizedTest, questions: sanitizedQuestions },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json(
      { error: extractErrorMessage(err) },
      { status: 500 }
    );
  }
}

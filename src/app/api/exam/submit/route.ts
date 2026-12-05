import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { gradeExamSubmission } from '@/lib/serverGrading';
import { isLocalLanMode } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import type { TestRow } from '@/lib/types';

const SubmitExamSchema = z.object({
  testId: z.string().min(1),
  studentId: z.string().min(1),
  answers: z.record(z.string(), z.string()).default({}),
  tipsUsed: z.record(z.string(), z.array(z.number())).optional(),
  violationCount: z.number().int().min(0).optional(),
  startedAt: z.string().optional(),
  clientAttemptId: z.string().uuid().optional(),
  fullscreenTelemetry: z
    .object({
      exitCount: z.number().int().min(0),
      fullscreenDenied: z.boolean(),
      fullscreenBypassed: z.boolean(),
    })
    .optional(),
});

interface StoredAttemptRecord {
  id: string;
  test_id: string;
  student_id: string | null;
  responses?: Record<string, string> | null;
  tips_used?: Record<string, number[]> | null;
  score?: number | null;
}

function extractErrorMessage(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'message' in error) {
    return String((error as { message: unknown }).message);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return String(error);
}

function isUniqueViolation(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const code = 'code' in error ? String((error as { code?: unknown }).code) : '';
  const message = 'message' in error ? String((error as { message?: unknown }).message) : '';
  return code === '23505' || message.includes('23505') || message.toLowerCase().includes('duplicate key');
}

async function fetchTestById(testId: string): Promise<{ test: TestRow | null; error: unknown }> {
  if (isLocalLanMode) {
    const res = await executeLocalQuery('tests', {
      type: 'select',
      filters: [{ type: 'eq', column: 'id', value: testId }],
      maybeSingle: true,
    });
    return { test: (res.data as TestRow | null) ?? null, error: res.error };
  }

  const res = await getSupabaseAdmin()
    .from('tests')
    .select('*')
    .eq('id', testId)
    .maybeSingle();
  return { test: (res.data as TestRow | null) ?? null, error: res.error };
}

async function fetchAttemptById(attemptId: string): Promise<{ attempt: StoredAttemptRecord | null; error: unknown }> {
  if (isLocalLanMode) {
    const res = await executeLocalQuery('attempts', {
      type: 'select',
      filters: [{ type: 'eq', column: 'id', value: attemptId }],
      maybeSingle: true,
    });
    return { attempt: (res.data as StoredAttemptRecord | null) ?? null, error: res.error };
  }

  const res = await getSupabaseAdmin()
    .from('attempts')
    .select('*')
    .eq('id', attemptId)
    .maybeSingle();
  return { attempt: (res.data as StoredAttemptRecord | null) ?? null, error: res.error };
}

function buildDuplicateResponse(
  test: TestRow,
  existing: StoredAttemptRecord,
  testId: string,
  studentId: string,
  fallbackAnswers: Record<string, string>,
  fallbackTipsUsed?: Record<string, number[]>
) {
  if (existing.test_id !== testId || existing.student_id !== studentId) {
    return NextResponse.json(
      { data: null, error: 'Attempt ID conflict' },
      { status: 409 }
    );
  }

  const graded = gradeExamSubmission({
    test,
    answers: existing.responses ?? fallbackAnswers,
    tipsUsed: existing.tips_used ?? fallbackTipsUsed,
  });
  const score = typeof existing.score === 'number' && Number.isFinite(existing.score)
    ? existing.score
    : graded.score;

  return NextResponse.json(
    {
      attemptId: existing.id,
      score,
      kkm: graded.kkm,
      passed: score >= graded.kkm,
      stats: {
        correctCount: graded.correctCount,
        wrongCount: graded.wrongCount,
        blankCount: graded.blankCount,
        totalQuestions: graded.totalQuestions,
        breakdown: graded.breakdown,
      },
      duplicate: true,
    },
    { status: 200 }
  );
}

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body' }, { status: 400 });
  }

  const parsed = SubmitExamSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: `Validation failed: ${parsed.error.message}` },
      { status: 400 }
    );
  }

  const {
    testId,
    studentId,
    answers,
    tipsUsed,
    violationCount,
    startedAt,
    clientAttemptId,
    fullscreenTelemetry,
  } = parsed.data;

  try {
    const { test, error: testError } = await fetchTestById(testId);
    if (testError) {
      return NextResponse.json({ error: extractErrorMessage(testError) }, { status: 500 });
    }
    if (!test) {
      return NextResponse.json({ error: 'Test not found' }, { status: 404 });
    }

    if (clientAttemptId) {
      const { attempt: existingAttempt, error: existingError } = await fetchAttemptById(clientAttemptId);
      if (existingError) {
        return NextResponse.json({ error: extractErrorMessage(existingError) }, { status: 500 });
      }
      if (existingAttempt) {
        return buildDuplicateResponse(test, existingAttempt, testId, studentId, answers, tipsUsed);
      }
    }

    const graded = gradeExamSubmission({ test, answers, tipsUsed });
    const nowDate = new Date();
    const now = nowDate.toISOString();
    const parsedStartedAtMs = startedAt ? Date.parse(startedAt) : Number.NaN;
    const clampedStartedAt =
      Number.isFinite(parsedStartedAtMs) && parsedStartedAtMs <= nowDate.getTime()
        ? new Date(parsedStartedAtMs).toISOString()
        : now;

    const persistedTipsUsed: Record<string, unknown> = fullscreenTelemetry
      ? { ...(tipsUsed ?? {}), _fullscreenTelemetry: fullscreenTelemetry }
      : (tipsUsed ?? {});

    const insertPayload: Record<string, unknown> = {
      ...(clientAttemptId ? { id: clientAttemptId } : {}),
      test_id: testId,
      student_id: studentId,
      responses: answers,
      tips_used: persistedTipsUsed,
      score: graded.score,
      status: 'finished',
      started_at: clampedStartedAt,
      finished_at: now,
      violation_count: violationCount ?? 0,
    };

    const insertResult = isLocalLanMode
      ? await executeLocalQuery('attempts', {
          type: 'insert',
          data: insertPayload,
          single: true,
        })
      : await getSupabaseAdmin()
          .from('attempts')
          .insert(insertPayload)
          .select()
          .single();

    if (insertResult.error) {
      if (clientAttemptId && isUniqueViolation(insertResult.error)) {
        const { attempt: racedAttempt } = await fetchAttemptById(clientAttemptId);
        if (racedAttempt) {
          return buildDuplicateResponse(test, racedAttempt, testId, studentId, answers, tipsUsed);
        }
      }
      return NextResponse.json({ error: extractErrorMessage(insertResult.error) }, { status: 500 });
    }

    const inserted = insertResult.data as StoredAttemptRecord | null;
    const attemptId = inserted?.id ?? clientAttemptId ?? '';

    return NextResponse.json(
      {
        attemptId,
        score: graded.score,
        kkm: graded.kkm,
        passed: graded.passed,
        stats: {
          correctCount: graded.correctCount,
          wrongCount: graded.wrongCount,
          blankCount: graded.blankCount,
          totalQuestions: graded.totalQuestions,
          breakdown: graded.breakdown,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    return NextResponse.json({ error: extractErrorMessage(err) }, { status: 500 });
  }
}

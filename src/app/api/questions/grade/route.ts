import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { parseMarkdownQuestion } from '@/lib/parser';
import { isAnswerCorrect } from '@/lib/scoring';
import { isLocalLanMode } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import type { ContentBlock, Question } from '@/lib/types';

const MAX_QUESTION_IDS = 50;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const GradeQuestionsSchema = z.object({
  questionIds: z.array(z.string().trim().min(1)).min(1).max(MAX_QUESTION_IDS),
  answers: z.record(z.string(), z.unknown()),
});

export async function POST(req: NextRequest) {
  let rawBody: unknown;
  try {
    rawBody = await req.json();
  } catch {
    return NextResponse.json({ data: null, error: 'Invalid JSON body' }, { status: 400 });
  }

  const parsed = GradeQuestionsSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { data: null, error: parsed.error.issues[0]?.message || 'Invalid grading payload' },
      { status: 400 }
    );
  }

  const ids = Array.from(new Set(parsed.data.questionIds));
  if (!isLocalLanMode && ids.some((id) => !UUID_REGEX.test(id))) {
    return NextResponse.json(
      { data: null, error: 'questionIds must contain valid UUIDs' },
      { status: 400 }
    );
  }

  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('questions', {
          type: 'select',
          filters: [{ type: 'in', column: 'id', value: ids }],
        })
      : await getSupabaseAdmin()
          .from('questions')
          .select('id, body')
          .in('id', ids);

    if (result.error) {
      console.error('[api/questions/grade] Query error:', result.error);
      return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
    }

    const rows = Array.isArray(result.data) ? result.data : [];
    const { answers } = parsed.data;
    const requestedIdSet = new Set(ids);
    let correctCount = 0;
    const results: Record<
      string,
      {
        isCorrect: boolean;
        correctAnswer?: Question['correctAnswer'];
        explanation?: ContentBlock[];
      }
    > = {};

    for (const row of rows) {
      const rowId = String(row.id);
      if (!requestedIdSet.has(rowId)) continue;
      if (typeof row.body !== 'string') continue;
      const parsedQuestions = parseMarkdownQuestion(row.body);
      const q = parsedQuestions[0];
      if (!q) continue;
      const userAnswer = answers[rowId] ?? answers[String(q.id)];
      const isCorrect = isAnswerCorrect(q, userAnswer);
      if (isCorrect) {
        correctCount += 1;
      }
      results[rowId] = {
        isCorrect,
        correctAnswer: q.correctAnswer,
        explanation: q.discussion ?? [],
      };
    }

    const totalQuestions = ids.length;
    const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

    return NextResponse.json(
      { data: { correctCount, totalQuestions, score, results }, error: null },
      { status: 200 }
    );
  } catch (err) {
    console.error('[api/questions/grade] Unexpected error:', err);
    return NextResponse.json({ data: null, error: 'Internal server error' }, { status: 500 });
  }
}

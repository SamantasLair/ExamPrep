import { NextResponse } from 'next/server';
import { isLocalLanMode, isMockMode } from '@/lib/supabase';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const TEST_ARTIFACT_TITLE_RE = /^(Admin Created Test|Ujian Audit E2E|Demo\b)/i;

function computeQuestionCount(row: Record<string, unknown>): number {
  const correctAnswers = row.correct_answers;
  if (correctAnswers && typeof correctAnswers === 'object' && !Array.isArray(correctAnswers)) {
    const count = Object.keys(correctAnswers).length;
    if (count > 0) return count;
  }
  const raw = typeof row.raw_markdown === 'string' ? row.raw_markdown : '';
  const matches = raw.match(/^#\s*Q\d+/gm);
  return matches ? matches.length : 0;
}

export async function GET() {
  try {
    const result = isLocalLanMode
      ? await executeLocalQuery('tests', {
          type: 'select',
          order: { column: 'created_at', ascending: false },
          limit: 100,
        })
      : await getSupabaseAdmin()
          .from('tests')
          .select('id, title, description, duration_minutes, start_at, end_at, passing_grade, created_at, correct_answers, raw_markdown')
          .order('created_at', { ascending: false })
          .limit(100);

    if (result.error) {
      return NextResponse.json({ data: [], error: 'Failed to load tests' }, { status: 500 });
    }

    const rows = Array.isArray(result.data) ? (result.data as Record<string, unknown>[]) : [];
    const filtered = isMockMode
      ? rows
      : rows.filter((r) => !TEST_ARTIFACT_TITLE_RE.test(String(r.title || '').trim()));

    const sanitized = filtered.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description ?? null,
      duration_minutes: r.duration_minutes,
      start_at: r.start_at ?? null,
      end_at: r.end_at ?? null,
      passing_grade: r.passing_grade,
      created_at: r.created_at,
      question_count: computeQuestionCount(r),
    }));

    return NextResponse.json({ data: sanitized, error: null }, { status: 200 });
  } catch {
    return NextResponse.json({ data: [], error: 'Internal server error' }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { executeLocalQuery } from '@/lib/localDb/engine';
import { stripAnswersFromMarkdown } from '@/lib/examSanitizer';
import { isLocalLanMode } from '@/lib/supabase';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

const MAX_QUESTION_IDS = 50;
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(req: NextRequest) {
  const rawIds = req.nextUrl.searchParams.get('ids');
  const ids = rawIds
    ? Array.from(
        new Set(
          rawIds
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
        )
      )
    : [];

  if (ids.length === 0) {
    return NextResponse.json(
      { data: [], error: 'Query parameter "ids" must contain at least one ID' },
      { status: 400 }
    );
  }

  if (ids.length > MAX_QUESTION_IDS) {
    return NextResponse.json(
      { data: [], error: `Query parameter "ids" cannot exceed ${MAX_QUESTION_IDS} IDs` },
      { status: 400 }
    );
  }

  if (!isLocalLanMode && ids.some((id) => !UUID_REGEX.test(id))) {
    return NextResponse.json(
      { data: [], error: 'Query parameter "ids" must contain valid UUIDs' },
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
          .select('id, stimulus_id, chain_index, body, type, labels, created_at')
          .in('id', ids);

    if (result.error) {
      console.error('[api/questions] Query error:', result.error);
      return NextResponse.json({ data: [], error: 'Internal server error' }, { status: 500 });
    }

    const rows = Array.isArray(result.data)
      ? result.data.map((row) => ({
          ...row,
          body: typeof row.body === 'string' ? stripAnswersFromMarkdown(row.body) : row.body,
        }))
      : [];

    return NextResponse.json(
      { data: rows, error: null },
      { status: 200 }
    );
  } catch (err) {
    console.error('[api/questions] Unexpected error:', err);
    return NextResponse.json({ data: [], error: 'Internal server error' }, { status: 500 });
  }
}

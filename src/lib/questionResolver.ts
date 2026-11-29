import { supabase, isLocalLanMode, isMockMode } from '@/lib/supabase';
import { getCachedQuestions, saveCachedQuestions } from '@/lib/db';
import { parseMarkdownQuestion } from '@/lib/parser';
import type { Question, QuestionRow } from '@/lib/types';

/**
 * Resolves an array of question IDs into fully parsed Question objects.
 * Maintains pedagogical sequence, uses IndexedDB cache, and falls back to Supabase.
 */
export async function resolveQuestionsFromIds(questionIds: string[]): Promise<Question[]> {
  if (!questionIds || questionIds.length === 0) {
    return [];
  }

  // Read available questions from local IndexedDB cache
  const cachedRows = await getCachedQuestions(questionIds);
  const rowMap = new Map<string, QuestionRow>();
  for (const row of cachedRows) {
    rowMap.set(row.id, row);
  }

  // Query missing IDs from API (global mode) or Supabase (local/mock mode) if online
  const missingIds = questionIds.filter((id) => !rowMap.has(id));
  if (missingIds.length > 0) {
    try {
      let fetchedRows: QuestionRow[] = [];

      if (!isLocalLanMode && !isMockMode) {
        const res = await fetch('/api/questions?ids=' + encodeURIComponent(missingIds.join(',')));
        if (res.ok) {
          const payload: unknown = await res.json();
          const rows = Array.isArray(payload)
            ? payload
            : payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown }).data)
              ? (payload as { data: unknown[] }).data
              : null;
          if (rows) {
            fetchedRows = rows as QuestionRow[];
          } else {
            console.warn('[questionResolver] /api/questions returned non-array payload');
          }
        } else {
          console.warn('[questionResolver] /api/questions fetch failed:', res.status);
        }
      } else {
        const { data, error } = await supabase
          .from('questions')
          .select('*')
          .in('id', missingIds);

        if (error) {
          console.warn('[questionResolver] Supabase fetch questions error:', error.message);
        } else if (Array.isArray(data)) {
          fetchedRows = data as QuestionRow[];
        }
      }

      if (fetchedRows.length > 0) {
        for (const row of fetchedRows) {
          rowMap.set(row.id, row);
        }
        await saveCachedQuestions(fetchedRows);
      }
    } catch (err) {
      console.warn('[questionResolver] Offline / network fallback active:', err);
    }
  }

  // Assemble and parse in original pedagogical order
  const results: Question[] = [];
  for (const id of questionIds) {
    const row = rowMap.get(id);
    if (!row) continue;

    try {
      const parsed = parseMarkdownQuestion(row.body);
      if (parsed.length > 0) {
        const q = parsed[0];
        q.id = row.id;
        if (row.stimulus_id && !q.stimulus_id) {
          q.stimulus_id = row.stimulus_id;
        }
        if (row.chain_index !== null && row.chain_index !== undefined) {
          q.chain_index = row.chain_index;
        }
        results.push(q);
      }
    } catch (parseErr) {
      console.warn(`[questionResolver] Failed to parse question body for ${id}:`, parseErr);
    }
  }

  return results;
}

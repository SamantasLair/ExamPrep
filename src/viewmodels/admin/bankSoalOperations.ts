import { supabase, isLocalLanMode, isMockMode } from '@/lib/supabase';
import type { QuestionRow, Question } from '@/lib/types';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';
import { serializeQuestionToMarkdown, QuestionInputDTO, questionToDTO } from '@/lib/questionSerializer';

export function prepareImportRows(parsedImport: Question[]) {
  return parsedImport.map((q, idx) => {
    const labelObj: Record<string, string[]> = {};
    if (q.labels) {
      q.labels.forEach((l: string) => {
        const parts = l.split('=');
        if (parts.length === 2) {
          const key = parts[0].trim();
          const val = parts[1].trim();
          if (!labelObj[key]) labelObj[key] = [];
          if (!labelObj[key].includes(val)) labelObj[key].push(val);
        }
      });
    }

    const dto = questionToDTO(q, labelObj);
    const markdown = serializeQuestionToMarkdown(dto, idx + 1);
    return {
      body: markdown,
      type: q.type,
      labels: labelObj,
    };
  });
}

export function mergeQuestionLabels(q: QuestionRow, labelObj: LabelTaxonomy | Record<string, string[]>): QuestionRow {
  let currentLabels: Record<string, string[]> = {};
  if (q.labels) {
    if (typeof q.labels === 'string') {
      try {
        currentLabels = JSON.parse(q.labels);
      } catch (e) {
        console.warn('[bankSoalOperations] Corrupt label JSON for question:', q.id, e);
        currentLabels = {};
      }
    } else if (typeof q.labels === 'object') {
      currentLabels = { ...q.labels };
    }
  }

  const mergedLabels = { ...currentLabels };
  for (const [key, vals] of Object.entries(labelObj)) {
    if (!mergedLabels[key]) mergedLabels[key] = [];
    if (Array.isArray(vals)) {
      vals.forEach(v => {
        if (!mergedLabels[key].includes(v)) mergedLabels[key].push(v);
      });
    }
  }

  const rest = { ...q } as QuestionRow & { count?: unknown };
  delete rest.count;
  return {
    ...rest,
    labels: mergedLabels,
  };
}

async function mutateQuestionsApi(
  method: 'POST' | 'PATCH' | 'DELETE',
  payload: unknown
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin/questions', {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
    if (!res.ok || json?.error) {
      return { success: false, error: json?.error || `Request failed (${res.status})` };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function bulkApplyLabelsToSupabase(
  selectedIds: string[],
  labelObj: LabelTaxonomy | Record<string, string[]>
): Promise<{ success: boolean; error?: string }> {
  if (!Array.isArray(selectedIds) || selectedIds.length === 0) return { success: true };

  try {
    let targetQuestions: QuestionRow[] = [];

    if (!isLocalLanMode && !isMockMode) {
      const res = await fetch(
        '/api/admin/questions?ids=' + encodeURIComponent(selectedIds.join(','))
      );
      const json = (await res.json().catch(() => null)) as
        | { data?: unknown; error?: string | null }
        | unknown[]
        | null;
      const errorMsg =
        json && !Array.isArray(json) && typeof json.error === 'string' ? json.error : null;

      if (!res.ok || errorMsg) {
        return { success: false, error: errorMsg || `Request failed (${res.status})` };
      }

      if (Array.isArray(json)) {
        targetQuestions = json as QuestionRow[];
      } else if (json && Array.isArray(json.data)) {
        targetQuestions = json.data as QuestionRow[];
      }
    } else {
      const { data, error: fetchErr } = await supabase
        .from('questions')
        .select('*')
        .in('id', selectedIds);

      if (fetchErr) {
        return { success: false, error: fetchErr.message || 'Failed to fetch questions' };
      }

      targetQuestions = Array.isArray(data) ? (data as QuestionRow[]) : [];
    }

    if (targetQuestions.length === 0) {
      return { success: true };
    }

    const updates = targetQuestions.map((q: QuestionRow) => mergeQuestionLabels(q, labelObj));
    const results = await Promise.all(
      updates.map((u) => mutateQuestionsApi('PATCH', { id: u.id, labels: u.labels ?? {} }))
    );
    const failed = results.find((r) => !r.success);
    if (failed) {
      return { success: false, error: failed.error };
    }

    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to apply labels',
    };
  }
}

export async function deleteQuestionFromSupabase(id: string): Promise<{ success: boolean; error?: string }> {
  try {
    return await mutateQuestionsApi('DELETE', { id });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete question',
    };
  }
}

export async function bulkDeleteQuestionsFromSupabase(ids: string[]): Promise<{ success: boolean; error?: string }> {
  if (!Array.isArray(ids) || ids.length === 0) return { success: true };
  try {
    return await mutateQuestionsApi('DELETE', { ids });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to delete questions',
    };
  }
}

export async function createQuestionInSupabase(dto: QuestionInputDTO): Promise<{ success: boolean; error?: string }> {
  try {
    const markdown = serializeQuestionToMarkdown(dto, 1);
    return await mutateQuestionsApi('POST', {
      body: markdown,
      type: dto.type,
      labels: dto.labels ?? {},
    });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to create question',
    };
  }
}

export async function updateQuestionInSupabase(id: string, dto: QuestionInputDTO): Promise<{ success: boolean; error?: string }> {
  try {
    const markdown = serializeQuestionToMarkdown(dto, 1);
    return await mutateQuestionsApi('PATCH', {
      id,
      body: markdown,
      type: dto.type,
      labels: dto.labels ?? {},
    });
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Failed to update question',
    };
  }
}

import { supabase } from '@/lib/supabase';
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

export async function bulkApplyLabelsToSupabase(
  selectedIds: string[],
  labelObj: LabelTaxonomy | Record<string, string[]>
): Promise<{ success: boolean; error?: string }> {
  if (selectedIds.length === 0) return { success: true };

  const { data: targetQuestions, error: fetchErr } = await supabase
    .from('questions')
    .select('*')
    .in('id', selectedIds);

  if (fetchErr) {
    return { success: false, error: fetchErr.message };
  }

  if (!targetQuestions || targetQuestions.length === 0) {
    return { success: true };
  }

  const updates = targetQuestions.map((q: QuestionRow) => mergeQuestionLabels(q, labelObj));
  const { error: upsertErr } = await supabase.from('questions').upsert(updates);
  if (upsertErr) {
    return { success: false, error: upsertErr.message };
  }

  return { success: true };
}

export async function deleteQuestionFromSupabase(id: string): Promise<{ success: boolean; error?: string }> {
  const { error } = await supabase.from('questions').delete().eq('id', id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function bulkDeleteQuestionsFromSupabase(ids: string[]): Promise<{ success: boolean; error?: string }> {
  if (ids.length === 0) return { success: true };
  const { error } = await supabase.from('questions').delete().in('id', ids);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function createQuestionInSupabase(dto: QuestionInputDTO): Promise<{ success: boolean; error?: string }> {
  const markdown = serializeQuestionToMarkdown(dto, 1);
  const { error } = await supabase.from('questions').insert([
    { body: markdown, type: dto.type, labels: dto.labels },
  ]);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

export async function updateQuestionInSupabase(id: string, dto: QuestionInputDTO): Promise<{ success: boolean; error?: string }> {
  const markdown = serializeQuestionToMarkdown(dto, 1);
  const { error } = await supabase
    .from('questions')
    .update({ body: markdown, type: dto.type, labels: dto.labels })
    .eq('id', id);
  if (error) return { success: false, error: error.message };
  return { success: true };
}

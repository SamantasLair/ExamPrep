import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveQuestionsFromIds } from '@/lib/questionResolver';
import * as dbModule from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { QuestionRow } from '@/lib/types';

describe('questionResolver module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns empty array when questionIds is empty or falsy', async () => {
    expect(await resolveQuestionsFromIds([])).toEqual([]);
    expect(await resolveQuestionsFromIds(null as any)).toEqual([]);
  });

  it('resolves questions from local cache in pedagogical order', async () => {
    const mockRows: QuestionRow[] = [
      {
        id: 'q-1',
        stimulus_id: null,
        chain_index: null,
        body: '# Q1 (PILGAN)\nApa ibu kota Indonesia?\n[[A]] Jakarta\n[[B]] Surabaya\nANSWER: A',
        type: 'MCQ',
        labels: { subject: ['IPS'] },
        created_at: new Date().toISOString(),
      },
      {
        id: 'q-2',
        stimulus_id: 'stim-1',
        chain_index: 1,
        body: '# Q2 (ESSAY)\nJelaskan proses fotosintesis.\nANSWER: ESSAY',
        type: 'ESSAY',
        labels: { subject: ['IPA'] },
        created_at: new Date().toISOString(),
      },
    ];

    vi.spyOn(dbModule, 'getCachedQuestions').mockResolvedValue(mockRows);

    const questions = await resolveQuestionsFromIds(['q-2', 'q-1']);
    expect(questions).toHaveLength(2);
    // Preserves pedagogical order requested: q-2 first, then q-1
    expect(questions[0].id).toBe('q-2');
    expect(questions[0].type).toBe('ESSAY');
    expect(questions[0].stimulus_id).toBe('stim-1');
    expect(questions[0].chain_index).toBe(1);

    expect(questions[1].id).toBe('q-1');
    expect(questions[1].type).toBe('MCQ');
    expect(questions[1].options).toHaveLength(2);
  });

  it('queries supabase for missing IDs, saves to cache, and preserves order', async () => {
    const cachedRow: QuestionRow = {
      id: 'q-cached',
      stimulus_id: null,
      chain_index: null,
      body: '# Q1 (PILGAN)\nSoal Cache\n[[A]] Opsi 1\nANSWER: A',
      type: 'MCQ',
      labels: {},
      created_at: new Date().toISOString(),
    };

    const remoteRow: QuestionRow = {
      id: 'q-remote',
      stimulus_id: null,
      chain_index: null,
      body: '# Q2 (PILGAN)\nSoal Remote\n[[B]] Opsi 2\nANSWER: B',
      type: 'MCQ',
      labels: {},
      created_at: new Date().toISOString(),
    };

    vi.spyOn(dbModule, 'getCachedQuestions').mockResolvedValue([cachedRow]);
    const saveCachedSpy = vi.spyOn(dbModule, 'saveCachedQuestions').mockResolvedValue(undefined);

    vi.spyOn(supabase, 'from').mockReturnValue({
      select: () => ({
        in: vi.fn().mockResolvedValue({
          data: [remoteRow],
          error: null,
        }),
      }),
    } as any);

    const questions = await resolveQuestionsFromIds(['q-remote', 'q-cached']);
    expect(questions).toHaveLength(2);
    expect(questions[0].id).toBe('q-remote');
    expect(questions[1].id).toBe('q-cached');
    expect(saveCachedSpy).toHaveBeenCalledWith([remoteRow]);
  });
});

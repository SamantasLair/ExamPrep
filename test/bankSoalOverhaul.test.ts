import { describe, it, expect } from 'vitest';
import {
  parseQuestionFromRow,
  getPromptSnippet,
  getDifficultyColor,
} from '@/components/admin/bankSoal/bankSoalUtils';
import type { QuestionRow } from '@/lib/types';

describe('Bank Soal Overhaul & Utility Suite', () => {
  const sampleRow: QuestionRow = {
    id: 'test-q-1',
    created_at: new Date().toISOString(),
    body: `# Q1 (PILGAN)
Sebuah bola dilempar ke atas dengan kecepatan $v_0 = 20\\text{ m/s}$. Tentukan tinggi maksimumnya!

[[A]] 10 m
[[B]] 20 m
[[C]] 30 m
[[D]] 40 m
[[E]] 50 m

ANSWER: B
DISCUSSION:
Gunakan rumus $h_{\\max} = \\frac{v_0^2}{2g} = \\frac{400}{20} = 20\\text{ m}$.`,
    type: 'MCQ',
    labels: {
      difficulty: ['Sedang'],
      subject: ['Fisika'],
      ageRange: ['SMA'],
    },
    stimulus_id: '101',
    chain_index: 1,
  };

  it('correctly parses QuestionRow into structured blocks with AST options and discussion', () => {
    const parsed = parseQuestionFromRow(sampleRow);
    expect(parsed.id).toBe('test-q-1');
    expect(parsed.type).toBe('MCQ');
    expect(parsed.options).toHaveLength(5);
    expect(parsed.options?.[0].key).toBe('A');
    expect(parsed.options?.[1].key).toBe('B');
    expect(parsed.correctAnswer).toBe('B');
    expect(parsed.discussion).toBeDefined();
    expect(parsed.discussion?.length).toBeGreaterThan(0);
  });

  it('leverages memoization cache for O(1) AST lookups without repeated parsing', () => {
    const firstCall = parseQuestionFromRow(sampleRow);
    const secondCall = parseQuestionFromRow(sampleRow);
    expect(firstCall).toBe(secondCall); // Exact same object reference from cache
  });

  it('extracts clean text prompt snippet without leaking option markup', () => {
    const parsed = parseQuestionFromRow(sampleRow);
    const snippet = getPromptSnippet(parsed.body, 60);
    expect(snippet).toContain('Sebuah bola dilempar ke atas');
    expect(snippet).not.toContain('[[A]]');
    expect(snippet).not.toContain('ANSWER:');
  });

  it('maps difficulty levels to appropriate playful dopamine color tokens', () => {
    const mudah = getDifficultyColor('Mudah');
    expect(mudah.text).toContain('emerald');

    const sedang = getDifficultyColor('Sedang');
    expect(sedang.text).toContain('amber');

    const sulit = getDifficultyColor('Sulit');
    expect(sulit.text).toContain('rose');

    const unknown = getDifficultyColor('UnknownLevel');
    expect(unknown.text).toContain('amber'); // Defaults to Sedang
  });

  it('handles JSON stringified QuestionRow body gracefully without crashing', () => {
    const jsonRow: QuestionRow = {
      ...sampleRow,
      id: 'test-q-json',
      body: JSON.stringify([{ type: 'paragraph', content: 'Soal bentuk JSON block' }]),
    };
    const parsed = parseQuestionFromRow(jsonRow);
    expect(parsed.body).toBeDefined();
    expect(parsed.body.length).toBeGreaterThan(0);
  });
});

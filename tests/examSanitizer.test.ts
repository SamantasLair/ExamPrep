import { describe, it, expect } from 'vitest';
import {
  stripAnswersFromMarkdown,
  sanitizeQuestions,
  sanitizeTestRow,
} from '../src/lib/examSanitizer';
import { parseMarkdown } from '../src/lib/parser';
import type { Question, TestRow } from '../src/lib/types';

describe('examSanitizer', () => {
  describe('stripAnswersFromMarkdown', () => {
    it('returns empty string unchanged', () => {
      expect(stripAnswersFromMarkdown('')).toBe('');
    });

    it('strips ANSWER:, Jawaban: ANSWER:, and single/multi-line DISCUSSION: / Pembahasan: DISCUSSION: across MCQ, ESSAY, and MULTI', () => {
      const raw = [
        '# Q1 (PILGAN)',
        'What is $2 + 2$?',
        '[[A]] 3',
        '[[B]] 4',
        '[[C]] 5',
        '[[D]] 6',
        '[[E]] 7',
        'ANSWER: B',
        'DISCUSSION: Single-line secret explanation.',
        'TIPS_THEORY: Recall basic addition.',
        'TIPS_PRACTICE: Count on fingers.',
        '',
        '# Q2 (ESSAY)',
        'Explain Newtons second law.',
        'Jawaban: ANSWER: F = m * a',
        'Pembahasan: DISCUSSION:',
        'Force equals mass times acceleration.',
        'This multi-line discussion must be stripped.',
        'TIPS_THEORY: Classical mechanics.',
        '',
        '# Q3 (MULTI)',
        'Select all prime numbers.',
        '[[A]] 2',
        '[[B]] 3',
        '[[C]] 4',
        'ANSWER: A, B',
        'DISCUSSION:',
        '2 and 3 are prime.',
        '4 is composite.',
        'LABELS: Math, Algebra',
      ].join('\n');

      const stripped = stripAnswersFromMarkdown(raw);

      expect(stripped).not.toMatch(/ANSWER:/i);
      expect(stripped).not.toMatch(/Jawaban:/i);
      expect(stripped).not.toMatch(/DISCUSSION:/i);
      expect(stripped).not.toMatch(/Pembahasan:/i);
      expect(stripped).not.toContain('Single-line secret explanation.');
      expect(stripped).not.toContain('Force equals mass times acceleration.');
      expect(stripped).not.toContain('This multi-line discussion must be stripped.');
      expect(stripped).not.toContain('2 and 3 are prime.');
      expect(stripped).not.toContain('4 is composite.');

      expect(stripped).toContain('# Q1 (PILGAN)');
      expect(stripped).toContain('[[A]] 3');
      expect(stripped).toContain('[[B]] 4');
      expect(stripped).toContain('[[C]] 5');
      expect(stripped).toContain('[[D]] 6');
      expect(stripped).toContain('[[E]] 7');
      expect(stripped).toContain('TIPS_THEORY: Recall basic addition.');
      expect(stripped).toContain('TIPS_PRACTICE: Count on fingers.');
      expect(stripped).toContain('# Q2 (ESSAY)');
      expect(stripped).toContain('TIPS_THEORY: Classical mechanics.');
      expect(stripped).toContain('# Q3 (MULTI)');
      expect(stripped).toContain('LABELS: Math, Algebra');

      const parsed = parseMarkdown(stripped);
      expect(parsed).toHaveLength(3);
      for (const q of parsed) {
        expect(q.correctAnswer).toBeUndefined();
        expect(q.discussion).toBeUndefined();
      }
      expect(parsed[0].options).toHaveLength(5);
      expect(parsed[0].tips).toHaveLength(2);
      expect(parsed[1].tips).toHaveLength(1);
      expect(parsed[2].labels).toEqual(['Math', 'Algebra']);
    });

    it('preserves [CHART] and [DIAGRAM] blocks while stripping surrounding answers and discussions', () => {
      const raw = [
        '# Q1 (MCQ)',
        'Analyze the chart and diagram below.',
        '[CHART:BAR]',
        '{"labels":["Jan","Feb"],"data":[10,20]}',
        '[/CHART]',
        '[DIAGRAM:geometry]',
        'point A 0 0',
        'point B 3 4',
        '[/DIAGRAM]',
        '[[A]] 10',
        '[[B]] 20',
        'ANSWER: B',
        'DISCUSSION:',
        'February has value 20.',
        'TIPS_PRACTICE: Read the second bar.',
      ].join('\n');

      const stripped = stripAnswersFromMarkdown(raw);

      expect(stripped).toContain('[CHART:BAR]');
      expect(stripped).toContain('{"labels":["Jan","Feb"],"data":[10,20]}');
      expect(stripped).toContain('[/CHART]');
      expect(stripped).toContain('[DIAGRAM:geometry]');
      expect(stripped).toContain('point A 0 0');
      expect(stripped).toContain('[/DIAGRAM]');
      expect(stripped).toContain('TIPS_PRACTICE: Read the second bar.');
      expect(stripped).not.toMatch(/ANSWER:/i);
      expect(stripped).not.toMatch(/DISCUSSION:/i);
      expect(stripped).not.toContain('February has value 20.');
    });
  });

  describe('sanitizeQuestions', () => {
    it('removes correctAnswer and discussion keys completely without mutating input', () => {
      const parsed = parseMarkdown([
        '# Q1 (PILGAN)',
        'Capital of France?',
        '[[A]] Berlin',
        '[[B]] Paris',
        'ANSWER: B',
        'DISCUSSION: Paris is the capital.',
        'TIPS_THEORY: European geography.',
      ].join('\n'));

      const originalCorrectAnswer = parsed[0].correctAnswer;
      const sanitized = sanitizeQuestions(parsed);

      expect(sanitized).toHaveLength(1);
      const q = sanitized[0];
      expect('correctAnswer' in q).toBe(false);
      expect('discussion' in q).toBe(false);
      expect(q.id).toBe(1);
      expect(q.type).toBe('MCQ');
      expect(q.options).toHaveLength(2);
      expect(q.tips).toHaveLength(1);

      expect(parsed[0].correctAnswer).toBe(originalCorrectAnswer);
      expect(parsed[0].discussion).toBeDefined();
    });

    it('removes keys even when correctAnswer or discussion are explicitly undefined', () => {
      const questions: Question[] = [
        {
          id: 'q-uuid-1',
          type: 'ESSAY',
          body: [{ type: 'text', content: 'Describe photosynthesis.' }],
          correctAnswer: undefined,
          discussion: undefined,
        },
      ];

      const sanitized = sanitizeQuestions(questions);
      expect('correctAnswer' in sanitized[0]).toBe(false);
      expect('discussion' in sanitized[0]).toBe(false);
    });
  });

  describe('sanitizeTestRow', () => {
    it('removes correct_answers and strips all ANSWER:/DISCUSSION:/answer key strings from serialized output', () => {
      const row: TestRow & { correct_answers: Record<string, string> } = {
        id: 'test-123',
        title: 'Midterm Physics',
        description: 'Kinematics and Dynamics',
        raw_markdown: [
          '# Q1 (PILGAN)',
          'Unit of force?',
          '[[A]] Joule',
          '[[B]] Newton',
          'ANSWER: B',
          'DISCUSSION: SECRET_DISCUSSION_MARKER',
          'TIPS_THEORY: SI Units',
          '',
          '# Q2 (ESSAY)',
          'Define velocity.',
          'Jawaban: ANSWER: SECRET_ESSAY_KEY',
          'Pembahasan: DISCUSSION:',
          'SECRET_MULTI_LINE_EXPLANATION',
        ].join('\n'),
        duration_minutes: 60,
        start_at: null,
        end_at: null,
        passing_grade: 75,
        show_answer: false,
        created_by: 'admin-1',
        created_at: '2026-01-01T00:00:00Z',
        correct_answers: {
          '1': 'SECRET_JSON_KEY_B',
          '2': 'SECRET_JSON_ESSAY',
        },
      };

      const sanitized = sanitizeTestRow(row);
      const serialized = JSON.stringify(sanitized);

      expect('correct_answers' in sanitized).toBe(false);
      expect(serialized).not.toContain('correct_answers');
      expect(serialized).not.toContain('ANSWER:');
      expect(serialized).not.toContain('DISCUSSION:');
      expect(serialized).not.toContain('SECRET_DISCUSSION_MARKER');
      expect(serialized).not.toContain('SECRET_ESSAY_KEY');
      expect(serialized).not.toContain('SECRET_MULTI_LINE_EXPLANATION');
      expect(serialized).not.toContain('SECRET_JSON_KEY_B');
      expect(serialized).not.toContain('SECRET_JSON_ESSAY');

      expect(sanitized.id).toBe('test-123');
      expect(sanitized.title).toBe('Midterm Physics');
      expect(sanitized.raw_markdown).toContain('# Q1 (PILGAN)');
      expect(sanitized.raw_markdown).toContain('[[A]] Joule');
      expect(sanitized.raw_markdown).toContain('TIPS_THEORY: SI Units');

      expect('correct_answers' in row).toBe(true);
    });
  });
});

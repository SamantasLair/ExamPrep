import { describe, it, expect } from 'vitest';
import {
  serializeQuestionToMarkdown,
  questionToDTO,
  contentBlocksToString,
  type QuestionInputDTO,
} from '@/lib/questionSerializer';
import { parseMarkdown } from '@/lib/parser';
import type { Question } from '@/lib/types';

describe('questionSerializer suite', () => {
  it('serializes MCQ QuestionInputDTO to markdown matching Smart-Parser specs', () => {
    const dto: QuestionInputDTO = {
      id: 'q-101',
      type: 'MCQ',
      stem: 'Sebuah mobil bergerak dengan kecepatan konstan $v = 20\\text{ m/s}$. Berapakah jarak tempuh setelah $t = 5\\text{ s}$?',
      options: [
        { key: 'A', text: '50 m' },
        { key: 'B', text: '100 m' },
        { key: 'C', text: '150 m' },
        { key: 'D', text: '200 m' },
      ],
      correctAnswer: 'B',
      discussion: 'Jarak tempuh dihitung dengan rumus $s = v \\cdot t = 20 \\times 5 = 100\\text{ m}$.',
      labels: {
        difficulty: ['Sedang'],
        ageRange: ['SMA Kelas 10'],
        subject: ['Fisika'],
      },
    };

    const markdown = serializeQuestionToMarkdown(dto, 1);
    expect(markdown).toContain('# Q1 (PILGAN)');
    expect(markdown).toContain('Sebuah mobil bergerak');
    expect(markdown).toContain('[[A]] 50 m');
    expect(markdown).toContain('[[B]] 100 m');
    expect(markdown).toContain('ANSWER: B');
    expect(markdown).toContain('DISCUSSION:\nJarak tempuh dihitung dengan rumus');
    expect(markdown).toContain('LABELS: Fisika, Sedang, SMA Kelas 10');

    const parsed = parseMarkdown(markdown);
    expect(parsed).toHaveLength(1);
    const q = parsed[0];
    expect(q.type).toBe('MCQ');
    expect(q.correctAnswer).toBe('B');
    expect(q.options).toHaveLength(4);
    expect(q.options?.[0].key).toBe('A');
    expect(q.options?.[1].key).toBe('B');
  });

  it('serializes ESSAY QuestionInputDTO to markdown without options', () => {
    const dto: QuestionInputDTO = {
      id: 'q-essay-1',
      type: 'ESSAY',
      stem: 'Jelaskan prinsip Bernoulli dalam aerodinamika pesawat terbang!',
      correctAnswer: 'ESSAY',
      discussion: 'Tekanan fluida berkurang pada daerah dengan kelajuan aliran yang lebih tinggi.',
      labels: {
        difficulty: ['Sulit'],
        ageRange: ['SMA'],
        subject: ['Fisika'],
      },
    };

    const markdown = serializeQuestionToMarkdown(dto, 3);
    expect(markdown).toContain('# Q3 (ESSAY)');
    expect(markdown).not.toContain('[[A]]');
    expect(markdown).toContain('ANSWER: ESSAY');
    expect(markdown).toContain('DISCUSSION:');

    const parsed = parseMarkdown(markdown);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].type).toBe('ESSAY');
    expect(parsed[0].options).toBeUndefined();
    expect(parsed[0].correctAnswer).toBe('ESSAY');
  });

  it('converts parsed Question AST back to QuestionInputDTO via questionToDTO', () => {
    const rawMarkdown = `# Q1 (PILGAN)
Hitunglah luas segitiga dengan alas $a = 10\\text{ cm}$ dan tinggi $t = 5\\text{ cm}$!
[[A]] 25 cm²
[[B]] 50 cm²
[[C]] 75 cm²
ANSWER: A
DISCUSSION:
Luas segitiga adalah $L = \\frac{1}{2} \\cdot a \\cdot t = \\frac{1}{2} \\cdot 10 \\cdot 5 = 25\\text{ cm}^2$.
LABELS: Matematika, Mudah, SMP
`;

    const parsedList = parseMarkdown(rawMarkdown);
    expect(parsedList).toHaveLength(1);
    const parsedQ: Question = parsedList[0];

    const dto = questionToDTO(parsedQ);
    expect(dto.type).toBe('MCQ');
    expect(dto.correctAnswer).toBe('A');
    expect(dto.options).toHaveLength(3);
    expect(dto.options?.[0].key).toBe('A');
    expect(dto.options?.[0].text).toContain('25 cm²');
    expect(dto.stem).toContain('Hitunglah luas segitiga');
    expect(dto.discussion).toContain('Luas segitiga adalah');
    expect(dto.labels.difficulty).toContain('Mudah');
    expect(dto.labels.ageRange).toContain('SMP');
    expect(dto.labels.subject).toContain('Matematika');

    const reSerialized = serializeQuestionToMarkdown(dto, 1);
    const reParsed = parseMarkdown(reSerialized);
    expect(reParsed).toHaveLength(1);
    expect(reParsed[0].correctAnswer).toBe('A');
    expect(reParsed[0].options).toHaveLength(3);
  });

  it('handles questionToDTO with explicit rawLabels dictionary', () => {
    const dummyQ: Question = {
      id: 'custom-id',
      type: 'MCQ',
      body: [{ type: 'text', content: 'Pertanyaan uji coba.' }],
      options: [
        { key: 'A', body: [{ type: 'text', content: 'Pilihan 1' }] },
      ],
      correctAnswer: 'A',
    };

    const rawLabels = {
      difficulty: ['Mudah'],
      ageRange: ['SD'],
      subject: ['IPA'],
    };

    const dto = questionToDTO(dummyQ, rawLabels);
    expect(dto.id).toBe('custom-id');
    expect(dto.labels).toEqual(rawLabels);
    expect(dto.stem).toBe('Pertanyaan uji coba.');
    expect(dto.options?.[0].text).toBe('Pilihan 1');
  });

  it('handles contentBlocksToString with rich media blocks', () => {
    const blocks = [
      { type: 'text' as const, content: 'Teks awal ' },
      { type: 'math-inline' as const, content: 'x^2' },
      { type: 'text' as const, content: ' dan rumus: ' },
      { type: 'math-block' as const, content: 'y = mx + c' },
    ];
    const text = contentBlocksToString(blocks);
    expect(text).toBe('Teks awal $x^2$ dan rumus: $$y = mx + c$$');
  });
});

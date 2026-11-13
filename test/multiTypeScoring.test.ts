import { describe, it, expect } from 'vitest';
import { isAnswerCorrect, calculateExamScore } from '../src/lib/scoring';
import { getPenaltyForTip } from '../src/lib/parser';
import type { Question } from '../src/lib/types';

describe('Multi-Type Item Scoring (isAnswerCorrect)', () => {
  it('correctly scores MCQ questions with whitespace and case tolerance', () => {
    const q: Question = {
      id: 'q1',
      type: 'MCQ',
      body: [],
      correctAnswer: 'B',
    };
    expect(isAnswerCorrect(q, 'B')).toBe(true);
    expect(isAnswerCorrect(q, 'b')).toBe(true);
    expect(isAnswerCorrect(q, '  b  ')).toBe(true);
    expect(isAnswerCorrect(q, 'A')).toBe(false);
    expect(isAnswerCorrect(q, undefined)).toBe(false);
  });

  it('correctly scores MULTI questions regardless of order', () => {
    const q1: Question = {
      id: 'q2',
      type: 'MULTI',
      body: [],
      correctAnswer: 'A,C',
    };
    expect(isAnswerCorrect(q1, ['A', 'C'])).toBe(true);
    expect(isAnswerCorrect(q1, ['c', 'a'])).toBe(true);
    expect(isAnswerCorrect(q1, 'C, A')).toBe(true);
    expect(isAnswerCorrect(q1, ['A'])).toBe(false);
    expect(isAnswerCorrect(q1, ['A', 'B', 'C'])).toBe(false);

    const q2: Question = {
      id: 'q3',
      type: 'MULTI',
      body: [],
      correctAnswer: ['opt1', 'opt2'] as any,
    };
    expect(isAnswerCorrect(q2, ['OPT2', 'OPT1'])).toBe(true);
    expect(isAnswerCorrect(q2, ['OPT1'])).toBe(false);
  });

  it('correctly scores FILL_BLANK questions with single answer or synonyms', () => {
    const q1: Question = {
      id: 'q4',
      type: 'FILL_BLANK',
      body: [],
      correctAnswer: 'mitokondria',
    };
    expect(isAnswerCorrect(q1, 'Mitokondria')).toBe(true);
    expect(isAnswerCorrect(q1, '  MITOKONDRIA  ')).toBe(true);
    expect(isAnswerCorrect(q1, 'ribosom')).toBe(false);

    const q2: Question = {
      id: 'q5',
      type: 'FILL_BLANK',
      body: [],
      correctAnswer: ['CPU', 'Processor', 'Central Processing Unit'] as any,
    };
    expect(isAnswerCorrect(q2, 'processor')).toBe(true);
    expect(isAnswerCorrect(q2, 'CPU')).toBe(true);
    expect(isAnswerCorrect(q2, 'central processing unit')).toBe(true);
    expect(isAnswerCorrect(q2, 'GPU')).toBe(false);
  });

  it('correctly scores MATCHING questions', () => {
    const q: Question = {
      id: 'q6',
      type: 'MATCHING',
      body: [],
      correctAnswer: { a: '1', b: '2' } as any,
    };
    expect(isAnswerCorrect(q, { b: '2', a: '1' })).toBe(true);
    expect(isAnswerCorrect(q, { a: '1', b: '3' })).toBe(false);
    expect(isAnswerCorrect(q, 'something else')).toBe(false);
    // Negative test: spoofed keys with "undefined" string values must be rejected
    expect(isAnswerCorrect(q, { spoofKey1: 'undefined', spoofKey2: 'undefined' })).toBe(false);
    // Negative test: array user answer against object correctAnswer must be rejected
    expect(isAnswerCorrect(q, ['1', '2'])).toBe(false);
  });

  it('correctly scores ESSAY questions when expected key is present or absent', () => {
    const qWithKey: Question = {
      id: 'q7',
      type: 'ESSAY',
      body: [],
      correctAnswer: 'Hukum Newton I',
    };
    expect(isAnswerCorrect(qWithKey, 'hukum newton i')).toBe(true);
    expect(isAnswerCorrect(qWithKey, 'Hukum Archimedes')).toBe(false);

    const qWithoutKey: Question = {
      id: 'q8',
      type: 'ESSAY',
      body: [],
      correctAnswer: '',
    };
    expect(isAnswerCorrect(qWithoutKey, 'any text')).toBe(false);
  });
});

describe('calculateExamScore', () => {
  const sampleQuestions: Question[] = [
    { id: 1, type: 'MCQ', body: [], correctAnswer: 'A' },
    { id: 2, type: 'MULTI', body: [], correctAnswer: 'B,C' },
    { id: 3, type: 'FILL_BLANK', body: [], correctAnswer: 'fotosintesis' },
    { id: 4, type: 'MATCHING', body: [], correctAnswer: { x: '1', y: '2' } as any },
  ];

  it('calculates 100% when all mixed question types are correct', () => {
    const answers = {
      1: 'A',
      2: ['C', 'B'],
      3: 'Fotosintesis',
      4: { y: '2', x: '1' },
    };
    expect(calculateExamScore(sampleQuestions, answers)).toBe(100);
  });

  it('calculates partial score when half are correct', () => {
    const answers = {
      1: 'A',
      2: ['B'], // wrong
      3: 'fotosintesis',
      4: { x: '9', y: '9' }, // wrong
    };
    expect(calculateExamScore(sampleQuestions, answers)).toBe(50);
  });

  it('returns 0 when no answers are provided', () => {
    expect(calculateExamScore(sampleQuestions, {})).toBe(0);
  });

  it('deducts tip penalties accurately and clamps question points to >= 0', () => {
    const qWithTips: Question = {
      id: 1,
      type: 'MCQ',
      body: [],
      correctAnswer: 'A',
      tips: [
        { type: 'THEORY', content: [{ type: 'text', content: 'Tip 1' }] },
        { type: 'THEORY', content: [{ type: 'text', content: 'Tip 2' }] },
      ],
    };
    // Penalty config: 30% for tip 1, 40% for tip 2 -> total 70% penalty
    const answers = { 1: 'A' };
    const score = calculateExamScore([qWithTips], answers, {
      enableTipPenalty: true,
      tipsUsed: { 1: [0, 1] },
      penaltyTheoryConfig: '30, 40',
    });
    // 1 - 0.70 = 0.30 points -> 30%
    expect(score).toBe(30);

    // If penalty exceeds 100%, question value does not go below 0
    const scoreZero = calculateExamScore([qWithTips], answers, {
      enableTipPenalty: true,
      tipsUsed: { 1: [0, 1] },
      penaltyTheoryConfig: '60, 60',
    });
    expect(scoreZero).toBe(0);
  });
});

describe('Tip Penalty Clamping in getPenaltyForTip', () => {
  it('clamps negative configured penalties to 0', () => {
    expect(getPenaltyForTip('-10, -20', 1)).toBe(0);
    expect(getPenaltyForTip('-10, -20', 2)).toBe(0);
  });

  it('prevents decreasing penalty progression in extrapolation', () => {
    // 20, 10, ... -> decreasing progression diff is clamped to 0 so penalty does not decrease below last step
    expect(getPenaltyForTip('20, 10, ...', 3)).toBe(10);
    expect(getPenaltyForTip('20, 10, ...', 4)).toBe(10);
  });

  it('clamps penalties exceeding 100 to 100', () => {
    // 80, 95, ... -> diff is +15. Step 3 is 110 (should clamp to 100)
    expect(getPenaltyForTip('80, 95, ...', 3)).toBe(100);
  });
});

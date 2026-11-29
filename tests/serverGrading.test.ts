import { describe, it, expect, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import { gradeExamSubmission, type ServerGradableTest } from '@/lib/serverGrading';

const MIXED_MARKDOWN = `
# Q1 (MCQ)
Ibu kota Indonesia adalah?
[[A]] Bandung
[[B]] Jakarta
[[C]] Surabaya
ANSWER: B

# Q2 (ESSAY)
Sebutkan hukum Newton pertama secara singkat.
ANSWER: Hukum Inersia

# Q3 (MULTI)
Pilih dua bilangan prima di bawah ini.
ANSWER: A,C
`;

const FOUR_QUESTION_MCQ_MARKDOWN = `
# Q1 (MCQ)
1 + 1 = ?
[[A]] 1
[[B]] 2
ANSWER: B

# Q2 (MCQ)
2 + 2 = ?
[[A]] 4
[[B]] 5
ANSWER: A

# Q3 (MCQ)
3 + 3 = ?
[[A]] 6
[[B]] 7
ANSWER: A

# Q4 (MCQ)
4 + 4 = ?
[[A]] 7
[[B]] 8
ANSWER: B
`;

const TIP_PENALTY_MARKDOWN = `
# Q1 (MCQ)
Turunan dari $x^2$ adalah?
[[A]] $x$
[[B]] $2x$
ANSWER: B
TIPS_THEORY: Gunakan aturan pangkat $\\frac{d}{dx} x^n = n x^{n-1}$.
TIPS_PRACTICE: Substitusikan $n = 2$ ke rumus.

# Q2 (MCQ)
Integral dari $2x$ adalah?
[[A]] $x^2 + C$
[[B]] $2x^2 + C$
ANSWER: A
`;

describe('gradeExamSubmission (server-authoritative grading)', () => {
  it('scores 100% and passes when all MCQ, ESSAY, and MULTI answers are correct', () => {
    const test: ServerGradableTest = {
      raw_markdown: MIXED_MARKDOWN,
      passing_grade: 70,
    };

    const result = gradeExamSubmission({
      test,
      answers: {
        1: 'b',
        2: '  hukum inersia  ',
        3: ['C', 'A'],
      },
    });

    expect(result.score).toBe(100);
    expect(result.totalQuestions).toBe(3);
    expect(result.correctCount).toBe(3);
    expect(result.wrongCount).toBe(0);
    expect(result.blankCount).toBe(0);
    expect(result.kkm).toBe(70);
    expect(result.passed).toBe(true);
    expect(result.breakdown).toEqual([
      { questionId: '1', isCorrect: true, isBlank: false },
      { questionId: '2', isCorrect: true, isBlank: false },
      { questionId: '3', isCorrect: true, isBlank: false },
    ]);
  });

  it('scores 0% and marks all questions blank when submission is 100% blank', () => {
    const test: ServerGradableTest = {
      raw_markdown: MIXED_MARKDOWN,
      passing_grade: 70,
    };

    const result = gradeExamSubmission({
      test,
      answers: {
        1: '   ',
        2: null,
        3: [],
      },
    });

    expect(result.score).toBe(0);
    expect(result.totalQuestions).toBe(3);
    expect(result.correctCount).toBe(0);
    expect(result.wrongCount).toBe(0);
    expect(result.blankCount).toBe(3);
    expect(result.passed).toBe(false);
    expect(result.breakdown).toEqual([
      { questionId: '1', isCorrect: false, isBlank: true },
      { questionId: '2', isCorrect: false, isBlank: true },
      { questionId: '3', isCorrect: false, isBlank: true },
    ]);
  });

  it('computes partial scores accurately across MCQ, ESSAY, and MULTI questions', () => {
    const test: ServerGradableTest = {
      raw_markdown: MIXED_MARKDOWN,
      passing_grade: 70,
    };

    const result = gradeExamSubmission({
      test,
      answers: {
        1: 'B',
        2: 'Hukum Archimedes',
        3: ['A'],
      },
    });

    expect(result.score).toBe(33);
    expect(result.totalQuestions).toBe(3);
    expect(result.correctCount).toBe(1);
    expect(result.wrongCount).toBe(2);
    expect(result.blankCount).toBe(0);
    expect(result.passed).toBe(false);
    expect(result.breakdown).toEqual([
      { questionId: '1', isCorrect: true, isBlank: false },
      { questionId: '2', isCorrect: false, isBlank: false },
      { questionId: '3', isCorrect: false, isBlank: false },
    ]);
  });

  it('enforces exact KKM threshold boundary (score === passing_grade passes, score === passing_grade - 1 fails)', () => {
    const answersFor50Percent = {
      1: 'B',
      2: 'A',
      3: 'B',
      4: 'A',
    };

    const passAtExactKkm = gradeExamSubmission({
      test: {
        raw_markdown: FOUR_QUESTION_MCQ_MARKDOWN,
        passing_grade: 50,
      },
      answers: answersFor50Percent,
    });

    expect(passAtExactKkm.score).toBe(50);
    expect(passAtExactKkm.kkm).toBe(50);
    expect(passAtExactKkm.passed).toBe(true);

    const failOneBelowKkm = gradeExamSubmission({
      test: {
        raw_markdown: FOUR_QUESTION_MCQ_MARKDOWN,
        passing_grade: 51,
      },
      answers: answersFor50Percent,
    });

    expect(failOneBelowKkm.score).toBe(50);
    expect(failOneBelowKkm.kkm).toBe(51);
    expect(failOneBelowKkm.passed).toBe(false);
  });

  it('deducts tip penalties when enable_tip_penalty is true and ignores them when false', () => {
    const baseTest: ServerGradableTest = {
      raw_markdown: TIP_PENALTY_MARKDOWN,
      passing_grade: 70,
      enable_tip_penalty: true,
      penalty_theory_config: '20, 30',
      penalty_practice_config: '40',
    };

    const withPenalty = gradeExamSubmission({
      test: baseTest,
      answers: {
        1: 'B',
        2: 'A',
      },
      tipsUsed: {
        1: [0, 1],
      },
    });

    // Q1: 100% - (20% theory + 40% practice) = 0.4 points; Q2: 1.0 point -> 1.4 / 2 = 70%
    expect(withPenalty.score).toBe(70);
    expect(withPenalty.passed).toBe(true);

    const withoutPenalty = gradeExamSubmission({
      test: {
        ...baseTest,
        enable_tip_penalty: false,
      },
      answers: {
        1: 'B',
        2: 'A',
      },
      tipsUsed: {
        1: [0, 1],
      },
    });

    expect(withoutPenalty.score).toBe(100);
    expect(withoutPenalty.passed).toBe(true);
  });

  it('ignores any forged client score or passed flag injected into the input', () => {
    const test: ServerGradableTest = {
      raw_markdown: FOUR_QUESTION_MCQ_MARKDOWN,
      passing_grade: 70,
    };

    const forgedPayload = {
      test,
      answers: {
        1: 'A',
        2: 'B',
        3: 'B',
        4: 'A',
        score: 100,
        passed: true,
      },
      score: 100,
      clientScore: 100,
      passed: true,
      correctCount: 4,
    };

    const result = gradeExamSubmission(
      forgedPayload as unknown as Parameters<typeof gradeExamSubmission>[0]
    );

    expect(result.score).toBe(0);
    expect(result.correctCount).toBe(0);
    expect(result.wrongCount).toBe(4);
    expect(result.blankCount).toBe(0);
    expect(result.passed).toBe(false);
  });
});

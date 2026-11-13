import { describe, it, expect } from 'vitest';
import {
  detectSubjectDomain,
  resolveSubjectDomain,
  generateFallbackQuiz,
  createSampleQuizQuestions,
  createSampleExerciseQuestions,
  getEnrichedQuiz,
  getEnrichedExercise
} from '@/components/course/learn/SubChapterFallbackGenerator';
import type { CourseSubChapter } from '@/lib/types';

describe('SubChapterFallbackGenerator Multi-Domain Question Bank', () => {
  it('detects domain correctly from titles', () => {
    expect(detectSubjectDomain('Aljabar Linear & Polinomial')).toBe('ALJABAR');
    expect(detectSubjectDomain('Kalkulus Integral Substitusi')).toBe('KALKULUS');
    expect(detectSubjectDomain('Geometri Ruang Vektor 3D')).toBe('GEOMETRI');
    expect(detectSubjectDomain('English Reading Comprehension & Grammar')).toBe('BAHASA_INGGRIS');
    expect(detectSubjectDomain('Penalaran Logika Silogisme')).toBe('PENALARAN_UMUM');
    expect(detectSubjectDomain('Materi Umum')).toBe('PENALARAN_UMUM');
  });

  it('generates multi-domain fallback quizzes with varied answer keys and valid IDs', () => {
    const domains = [
      { title: 'Persamaan Kuadrat & SPLDV', expectedDomain: 'ALJABAR' },
      { title: 'Turunan dan Integral Kalkulus', expectedDomain: 'KALKULUS' },
      { title: 'Vektor Posisi dan Dimensi Tiga', expectedDomain: 'GEOMETRI' },
      { title: 'English Vocabulary in Context', expectedDomain: 'BAHASA_INGGRIS' },
      { title: 'Penalaran Deret dan Silogisme', expectedDomain: 'PENALARAN_UMUM' }
    ];

    for (const d of domains) {
      const quiz = generateFallbackQuiz('sub-101', d.title);
      expect(quiz.subchapter_id).toBe('sub-101');
      expect(quiz.passing_score).toBe(70);
      expect(quiz.questions!.length).toBeGreaterThanOrEqual(2);

      const answerKeys = new Set<string>();
      quiz.questions!.forEach((q, idx) => {
        expect(q.id).toBe(`sub-101_fb_q_${idx + 1}`);
        expect(q.type).toBe('MCQ');
        expect(q.options?.length).toBeGreaterThanOrEqual(4);
        expect(q.correctAnswer).toBeDefined();
        if (q.correctAnswer) answerKeys.add(q.correctAnswer);
        expect(q.discussion?.[0]?.content).toBeTruthy();
      });
    }
  });

  it('answers across the question bank are varied and NOT all A', () => {
    const algQuiz = generateFallbackQuiz('sub-alg', 'Aljabar Polinomial');
    const geoQuiz = generateFallbackQuiz('sub-geo', 'Geometri Titik dan Garis');
    const engQuiz = generateFallbackQuiz('sub-eng', 'English Grammar');

    const allKeys = [
      ...algQuiz.questions!.map((q) => q.correctAnswer),
      ...geoQuiz.questions!.map((q) => q.correctAnswer),
      ...engQuiz.questions!.map((q) => q.correctAnswer)
    ];

    const uniqueKeys = new Set(allKeys);
    expect(uniqueKeys.size).toBeGreaterThan(1);
    expect(allKeys.some((k) => k !== 'A')).toBe(true);
  });

  it('enriches subchapters without quizzes or exercises seamlessly', () => {
    const dummySubChapter: CourseSubChapter = {
      id: 'sub-calculus-01',
      chapter_id: 'chap-01',
      title: 'Turunan Fungsi Implisit Kalkulus',
      order_index: 1
    };

    const enrichedQuiz = getEnrichedQuiz(dummySubChapter);
    expect(enrichedQuiz.questions).toHaveLength(3);
    expect(enrichedQuiz.questions![0].id).toContain('sub-calculus-01_fb_q_');

    const enrichedEx = getEnrichedExercise(dummySubChapter);
    expect(enrichedEx.questions).toHaveLength(2);
    expect(enrichedEx.questions![0].tips?.length).toBeGreaterThan(0);
  });

  it('correctly parses math formulas in prompts, options, tips, and explanations into math ContentBlocks', () => {
    const geoQuiz = generateFallbackQuiz('sub-geo', 'Geometri Titik dan Vektor 3D');
    // First question in GEOMETRI domain has: $\vec{u} = \langle 2, -1, 3 \rangle$
    const q1 = geoQuiz.questions![0];
    expect(q1).toBeDefined();

    const mathBlocksInPrompt = q1.body.filter((b) => b.type === 'math-inline' || b.type === 'math-block');
    expect(mathBlocksInPrompt.length).toBeGreaterThanOrEqual(1);

    // Option with fraction: $\frac{2}{3}$
    const optA = q1.options?.find((o) => o.key === 'A');
    expect(optA).toBeDefined();
    const mathBlocksInOpt = optA!.body.filter((b) => b.type === 'math-inline' || b.type === 'math-block');
    expect(mathBlocksInOpt.length).toBeGreaterThanOrEqual(1);

    // Exercise tips parsing
    const ex = createSampleExerciseQuestions('sub-calc', 'Kalkulus Integral Substitusi');
    const exQ1 = ex[0];
    const theoryTip = exQ1.tips?.find((t) => t.type === 'THEORY');
    expect(theoryTip).toBeDefined();
    expect(theoryTip!.content.length).toBeGreaterThan(0);
  });
});

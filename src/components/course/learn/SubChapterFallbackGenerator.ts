import type { CourseExercise, CourseMaterial, CourseQuiz, CourseSubChapter, Question } from '@/lib/types';
import { parseInlineContent } from '@/lib/parser';
import { DOMAIN_QUESTION_BANK, type SubjectDomain } from './SubChapterFallbackBank';

export type { SubjectDomain };

export interface DomainContextOptions {
  courseTitle?: string;
  chapterTitle?: string;
  subChapterTitle?: string;
  domain?: SubjectDomain;
}

export function detectSubjectDomain(text?: string): SubjectDomain {
  if (!text) return 'PENALARAN_UMUM';
  const lower = text.toLowerCase();

  // Calculus keywords
  if (/(kalkulus|calculus|turunan|derivative|integral|limit|diferensial|differential)/i.test(lower)) {
    return 'KALKULUS';
  }

  // Geometry keywords
  if (/(geometri|geometry|vektor|vector|dimensi\s*tiga|3d|sudut|bangun\s*ruang|trigonometri|lingkaran|bidang)/i.test(lower)) {
    return 'GEOMETRI';
  }

  // Algebra keywords
  if (/(aljabar|algebra|polinomial|persamaan|pertidaksamaan|kuadrat|matriks|fungsi|sistem\s*linear|spldv|spltv)/i.test(lower)) {
    return 'ALJABAR';
  }

  // English / Language keywords
  if (/(english|bahasa\s*inggris|grammar|reading|vocabulary|comprehension|tenses|narrative|pronoun)/i.test(lower)) {
    return 'BAHASA_INGGRIS';
  }

  // General reasoning / Logic
  if (/(penalaran|logika|logic|deret|silogisme|kuantitatif|tps|kemampuan\s*umum)/i.test(lower)) {
    return 'PENALARAN_UMUM';
  }

  return 'PENALARAN_UMUM';
}

export function resolveSubjectDomain(
  context?: string | DomainContextOptions,
  fallbackText?: string
): SubjectDomain {
  if (!context) return detectSubjectDomain(fallbackText);
  if (typeof context === 'object') {
    if (context.domain) return context.domain;
    const combined = [context.subChapterTitle, context.chapterTitle, context.courseTitle, fallbackText]
      .filter(Boolean)
      .join(' ');
    return detectSubjectDomain(combined);
  }
  return detectSubjectDomain(`${context} ${fallbackText || ''}`);
}

export function createSampleExerciseQuestions(
  subChapterId: string,
  subChapterTitle: string,
  context?: DomainContextOptions | string
): Question[] {
  const domain = resolveSubjectDomain(context, subChapterTitle);
  const bank = DOMAIN_QUESTION_BANK[domain] || DOMAIN_QUESTION_BANK.PENALARAN_UMUM;
  const rawQuestions = bank.slice(0, 2);

  return rawQuestions.map((q, idx) => ({
    id: `q-ex-${subChapterId}-${idx + 1}`,
    type: 'MCQ',
    body: parseInlineContent(q.prompt),
    options: q.options.map((opt) => ({
      key: opt.key,
      body: parseInlineContent(opt.text)
    })),
    correctAnswer: q.correctAnswer,
    discussion: parseInlineContent(q.discussion),
    tips: [
      ...(q.theoryTip ? [{ type: 'THEORY' as const, content: parseInlineContent(q.theoryTip) }] : []),
      ...(q.practiceTip ? [{ type: 'PRACTICE' as const, content: parseInlineContent(q.practiceTip) }] : [])
    ]
  }));
}

export function createSampleQuizQuestions(
  subChapterId: string,
  subChapterTitle?: string,
  context?: DomainContextOptions | string
): Question[] {
  const domain = resolveSubjectDomain(context, subChapterTitle);
  const bank = DOMAIN_QUESTION_BANK[domain] || DOMAIN_QUESTION_BANK.PENALARAN_UMUM;
  const rawQuestions = bank.slice(1, 4);

  return rawQuestions.map((q, idx) => ({
    id: `${subChapterId}_fb_q_${idx + 1}`,
    type: 'MCQ',
    body: parseInlineContent(q.prompt),
    options: q.options.map((opt) => ({
      key: opt.key,
      body: parseInlineContent(opt.text)
    })),
    correctAnswer: q.correctAnswer,
    discussion: parseInlineContent(q.discussion)
  }));
}

export function generateFallbackQuiz(
  subChapterId: string,
  subChapterTitle: string,
  context?: DomainContextOptions | string,
  passingScore: number = 70
): CourseQuiz {
  const questions = createSampleQuizQuestions(subChapterId, subChapterTitle, context);
  return {
    id: `quiz-${subChapterId}-default`,
    subchapter_id: subChapterId,
    title: `Kuis Uji Pemahaman: ${subChapterTitle}`,
    question_ids: questions.map((q) => String(q.id)),
    questions,
    passing_score: passingScore,
    order_index: 1
  };
}

export const exerciseCache = new Map<string, CourseExercise>();
export const quizCache = new Map<string, CourseQuiz>();

export function clearFallbackCache(): void {
  exerciseCache.clear();
  quizCache.clear();
}

export function getEnrichedExercise(
  activeSubChapter: CourseSubChapter,
  activeExercise?: CourseExercise,
  activeMaterial?: CourseMaterial,
  context?: DomainContextOptions
): CourseExercise {
  const unitId = activeExercise?.id || 'default';
  const cacheKey = `${activeSubChapter.id}::${unitId}`;
  if (exerciseCache.has(cacheKey)) {
    return exerciseCache.get(cacheKey)!;
  }

  const sampleExerciseQuestions = createSampleExerciseQuestions(
    activeSubChapter.id,
    activeSubChapter.title,
    context
  );
  let result: CourseExercise;
  if (activeExercise) {
    result = {
      ...activeExercise,
      questions: activeExercise.questions?.length ? activeExercise.questions : sampleExerciseQuestions
    };
  } else {
    result = {
      id: `ex-${activeSubChapter.id}-default`,
      subchapter_id: activeSubChapter.id,
      title: `Latihan Mandiri: ${activeSubChapter.title}`,
      material_content: activeMaterial?.content,
      question_ids: sampleExerciseQuestions.map((q) => String(q.id)),
      questions: sampleExerciseQuestions,
      order_index: 1
    };
  }

  exerciseCache.set(cacheKey, result);
  return result;
}

export function getEnrichedQuiz(
  activeSubChapter: CourseSubChapter,
  activeQuiz?: CourseQuiz,
  context?: DomainContextOptions
): CourseQuiz {
  const unitId = activeQuiz?.id || 'default';
  const cacheKey = `${activeSubChapter.id}::${unitId}`;
  if (quizCache.has(cacheKey)) {
    return quizCache.get(cacheKey)!;
  }

  let result: CourseQuiz;
  if (activeQuiz) {
    const sampleQuizQuestions = createSampleQuizQuestions(
      activeSubChapter.id,
      activeSubChapter.title,
      context
    );
    result = {
      ...activeQuiz,
      questions: activeQuiz.questions?.length ? activeQuiz.questions : sampleQuizQuestions
    };
  } else {
    result = generateFallbackQuiz(activeSubChapter.id, activeSubChapter.title, context);
  }

  quizCache.set(cacheKey, result);
  return result;
}


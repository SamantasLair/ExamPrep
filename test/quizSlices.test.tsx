import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Question, CourseQuiz } from '../src/lib/types';
import {
  QuizHeader,
  QuizQuestionView,
  QuizNavigationControls,
  QuizQuestionMatrixHUD,
  QuizResultModal,
  QuizConfirmDialog,
  getMasteryRating,
  getMasteryBadgeClass,
} from '../src/components/course/quiz';
import { QuizAssessment } from '../src/components/course/QuizAssessment';

describe('Quiz Vertical Slices Integration Test Suite', () => {
  const sampleQuestion: Question = {
    id: 1,
    type: 'MCQ',
    body: [{ type: 'text', content: 'Apakah besaran turunan berikut?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: 'Kecepatan' }] },
      { key: 'B', body: [{ type: 'text', content: 'Massa' }] },
      { key: 'C', body: [{ type: 'text', content: 'Waktu' }] },
      { key: 'D', body: [{ type: 'text', content: 'Panjang' }] },
    ],
    correctAnswer: 'A',
    discussion: [{ type: 'text', content: 'Kecepatan adalah perpindahan dibagi waktu.' }],
  };

  const sampleQuiz: CourseQuiz = {
    id: 'quiz-1',
    subchapter_id: 'sub-1',
    title: 'Kuis Bab 1: Mekanika',
    passing_score: 75,
    question_ids: ['1'],
    order_index: 1,
    questions: [sampleQuestion],
  };

  it('renders QuizHeader with progress and passing score correctly', () => {
    const markup = renderToStaticMarkup(
      <QuizHeader
        title="Kuis Bab 1"
        passingScore={75}
        answeredCount={2}
        totalQuestions={5}
        progressPercentage={40}
        isSubmitting={false}
        onOpenSubmitDialog={vi.fn()}
      />
    );

    expect(markup).toContain('Kuis Bab 1');
    expect(markup).toContain('Batas Kelulusan: 75%');
    expect(markup).toContain('Terjawab:');
    expect(markup).toContain('2 / 5');
    expect(markup).toContain('40%');
    expect(markup).toContain('Kumpulkan Kuis');
  });

  it('renders QuizQuestionView with tactile keycaps [A-D] conforming to Rule #11', () => {
    const markup = renderToStaticMarkup(
      <QuizQuestionView
        question={sampleQuestion}
        questionNumber={1}
        totalQuestions={4}
        selectedAnswer="A"
        onSelectAnswer={vi.fn()}
      />
    );

    expect(markup).toContain('Soal 1 / 4');
    expect(markup).toContain('Pilihan Ganda');
    expect(markup).toContain('Dipilih: A');
    expect(markup).toContain('Kecepatan');
    // Tactile keycap badge specification: w-8 h-8 rounded-xl font-mono text-xs font-bold animate-keycap-pop
    expect(markup).toContain('w-8 h-8 rounded-xl font-mono text-xs font-bold');
    expect(markup).toContain('animate-keycap-pop');
  });

  it('renders QuizNavigationControls correctly with buttons', () => {
    const markup = renderToStaticMarkup(
      <QuizNavigationControls
        currentIndex={0}
        totalQuestions={3}
        isSubmitting={false}
        onPrevious={vi.fn()}
        onNext={vi.fn()}
        onSubmit={vi.fn()}
      />
    );

    expect(markup).toContain('Sebelumnya');
    expect(markup).toContain('Selanjutnya');
  });

  it('renders QuizQuestionMatrixHUD with number grid', () => {
    const markup = renderToStaticMarkup(
      <QuizQuestionMatrixHUD
        questions={[sampleQuestion]}
        currentIndex={0}
        answers={{ '1': 'A' }}
        answeredCount={1}
        totalQuestions={1}
        isSubmitting={false}
        onSelectIndex={vi.fn()}
        onSubmit={vi.fn()}
      />
    );

    expect(markup).toContain('Daftar Soal');
    expect(markup).toContain('1 / 1 Terisi');
    expect(markup).toContain('Sudah Terjawab');
    expect(markup).toContain('Selesaikan dan Kumpulkan');
  });

  it('renders QuizResultModal with mastery rating and questions breakdown', () => {
    const markup = renderToStaticMarkup(
      <QuizResultModal
        quizTitle="Kuis Bab 1"
        passingScore={70}
        evaluationResult={{
          score: 100,
          correctCount: 1,
          passed: true,
          rating: 'Master',
        }}
        totalQuestions={1}
        questions={[sampleQuestion]}
        answers={{ '1': 'A' }}
        onRetry={vi.fn()}
      />
    );

    expect(markup).toContain('Hasil Evaluasi: Kuis Bab 1');
    expect(markup).toContain('Mastery: Master');
    expect(markup).toContain('Sub-bab Tuntas!');
    expect(markup).toContain('100');
    expect(markup).toContain('Pembahasan Soal 1');
  });

  it('instantiates QuizConfirmDialog component without throwing', () => {
    expect(typeof QuizConfirmDialog).toBe('function');
    expect(() => {
      renderToStaticMarkup(
        <QuizConfirmDialog
          open={false}
          onOpenChange={vi.fn()}
          answeredCount={1}
          totalQuestions={1}
          isSubmitting={false}
          onConfirm={vi.fn()}
        />
      );
    }).not.toThrow();
  });

  it('renders QuizAssessment orchestrator without crashing', () => {
    const markup = renderToStaticMarkup(
      <QuizAssessment
        courseId="course-1"
        userId="user-1"
        quiz={sampleQuiz}
      />
    );

    expect(markup).toContain('Kuis Bab 1: Mekanika');
    expect(markup).toContain('Apakah besaran turunan berikut?');
  });
});

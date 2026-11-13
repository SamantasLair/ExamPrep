import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Question, CourseExercise } from '../src/lib/types';
import { OpenBookHeader } from '../src/components/course/openbook/OpenBookHeader';
import { OpenBookGuideDrawer } from '../src/components/course/openbook/OpenBookGuideDrawer';
import { OpenBookNavigation } from '../src/components/course/openbook/OpenBookNavigation';
import { OpenBookResetDialog } from '../src/components/course/openbook/OpenBookResetDialog';
import { ExerciseResultCard } from '../src/components/course/openbook/ExerciseResultCard';
import { OpenBookStudio } from '../src/components/course/OpenBookStudio';

describe('OpenBook Vertical Feature Slices Test Suite', () => {
  const sampleQuestions: Question[] = [
    {
      id: 1,
      type: 'MCQ',
      body: [{ type: 'text', content: 'Apakah satuan turunan dari percepatan?' }],
      options: [
        { key: 'A', body: [{ type: 'text', content: 'm/s' }] },
        { key: 'B', body: [{ type: 'text', content: 'm/s^2' }] },
        { key: 'C', body: [{ type: 'text', content: 'N' }] },
        { key: 'D', body: [{ type: 'text', content: 'J' }] },
      ],
      correctAnswer: 'B',
      discussion: [{ type: 'text', content: 'Satuan percepatan adalah m/s^2.' }],
    },
    {
      id: 2,
      type: 'MCQ',
      body: [{ type: 'text', content: 'Besaran yang memiliki arah dan nilai adalah?' }],
      options: [
        { key: 'A', body: [{ type: 'text', content: 'Skalar' }] },
        { key: 'B', body: [{ type: 'text', content: 'Vektor' }] },
      ],
      correctAnswer: 'B',
      discussion: [{ type: 'text', content: 'Vektor memiliki besar dan arah.' }],
    },
  ];

  const sampleExercise: CourseExercise = {
    id: 'ex-1',
    subchapter_id: 'sub-1',
    title: 'Latihan Mekanika Dasar',
    order_index: 1,
    question_ids: ['1', '2'],
    questions: sampleQuestions,
  };

  it('renders OpenBookHeader with title, stats, and finish button', () => {
    const markup = renderToStaticMarkup(
      <OpenBookHeader
        title="Latihan Mekanika Dasar"
        showGuide={false}
        onToggleGuide={vi.fn()}
        gradedCount={1}
        totalQuestions={2}
        accuracyPercent={100}
        onTriggerFinish={vi.fn()}
      />
    );

    expect(markup).toContain('Latihan Mekanika Dasar');
    expect(markup).toContain('1/2');
    expect(markup).toContain('100%');
    expect(markup).toContain('Rujukan Teori');
    expect(markup).toContain('Selesai Latihan');
  });

  it('renders OpenBookGuideDrawer with active guide markdown', () => {
    const markup = renderToStaticMarkup(
      <OpenBookGuideDrawer activeGuide="## Teori Gerak Lurus" />
    );

    expect(markup).toContain('Materi Rujukan &amp; Panduan Teori');
    expect(markup).toContain('Open-Book Reference');
    expect(markup).toContain('Teori Gerak Lurus');
  });

  it('renders OpenBookGuideDrawer fallback when activeGuide is empty', () => {
    const markup = renderToStaticMarkup(
      <OpenBookGuideDrawer activeGuide="" />
    );

    expect(markup).toContain('Materi panduan tidak disertakan pada modul ini.');
  });

  it('renders OpenBookNavigation with question pills and pagination', () => {
    const markup = renderToStaticMarkup(
      <OpenBookNavigation
        questions={sampleQuestions}
        currentIndex={0}
        onSelectIndex={vi.fn()}
        answers={{ '1': 'B' }}
        submittedStatus={{ '1': true }}
        onPrev={vi.fn()}
        onNext={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(markup).toContain('1/2');
    expect(markup).toContain('1');
    expect(markup).toContain('2');
  });

  it('instantiates OpenBookResetDialog component without throwing', () => {
    expect(typeof OpenBookResetDialog).toBe('function');
    expect(() => {
      renderToStaticMarkup(
        <OpenBookResetDialog
          open={false}
          onOpenChange={vi.fn()}
          onConfirm={vi.fn()}
          title="Ulangi Latihan?"
          description="Yakin ingin mereset progres?"
          confirmText="Ulangi"
          cancelText="Batal"
        />
      );
    }).not.toThrow();
  });

  it('renders OpenBookStudio orchestrator without throwing', () => {
    const markup = renderToStaticMarkup(
      <OpenBookStudio
        courseId="course-test"
        subChapterId="sub-1"
        userId="user-1"
        exercise={sampleExercise}
      />
    );

    expect(markup).toContain('Latihan Mekanika Dasar');
    expect(markup).toContain('Apakah satuan turunan dari percepatan?');
  });

  it('renders ExerciseResultCard with Quiz CTA and hides NextSubChapter CTA when hasQuizzes is true', () => {
    const markup = renderToStaticMarkup(
      <ExerciseResultCard
        score={80}
        totalQuestions={5}
        correctCount={4}
        incorrectCount={1}
        onRetry={vi.fn()}
        onSwitchToQuiz={vi.fn()}
        onNextSubChapter={vi.fn()}
        hasQuizzes={true}
      />
    );

    expect(markup).toContain('Latihan Selesai!');
    expect(markup).toContain('Lanjut ke Kuis Evaluasi');
    expect(markup).not.toContain('Lanjut ke Sub-Bab Berikutnya');
  });

  it('renders ExerciseResultCard with NextSubChapter CTA and hides Quiz CTA when hasQuizzes is false', () => {
    const markup = renderToStaticMarkup(
      <ExerciseResultCard
        score={100}
        totalQuestions={5}
        correctCount={5}
        incorrectCount={0}
        onRetry={vi.fn()}
        onSwitchToQuiz={vi.fn()}
        onNextSubChapter={vi.fn()}
        hasQuizzes={false}
      />
    );

    expect(markup).toContain('Latihan Selesai!');
    expect(markup).toContain('Lanjut ke Sub-Bab Berikutnya');
    expect(markup).not.toContain('Lanjut ke Kuis Evaluasi');
  });

  it('renders ExerciseResultCard with Quiz CTA as default when hasQuizzes is undefined but onSwitchToQuiz is provided', () => {
    const markup = renderToStaticMarkup(
      <ExerciseResultCard
        score={100}
        totalQuestions={5}
        correctCount={5}
        incorrectCount={0}
        onRetry={vi.fn()}
        onSwitchToQuiz={vi.fn()}
        onNextSubChapter={vi.fn()}
      />
    );

    expect(markup).toContain('Lanjut ke Kuis Evaluasi');
    expect(markup).not.toContain('Lanjut ke Sub-Bab Berikutnya');
  });
});

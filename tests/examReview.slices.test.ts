import 'fake-indexeddb/auto';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  ExamReviewLoadingGuard,
  ExamReviewErrorGuard,
} from '@/components/exam/review/ExamReviewStateGuards';
import {
  ExamReviewBatchMode,
  buildBatchReviewItems,
} from '@/components/exam/review/ExamReviewQuestionList';
import type { Question } from '@/lib/types';

describe('ExamReview Vertical Feature Slices & Rule 5 LOC Suite', () => {
  const rootDir = process.cwd();
  const reviewPagePath = path.resolve(rootDir, 'src/app/exam/[id]/review/page.tsx');
  const stateGuardsPath = path.resolve(
    rootDir,
    'src/components/exam/review/ExamReviewStateGuards.tsx'
  );
  const questionListPath = path.resolve(
    rootDir,
    'src/components/exam/review/ExamReviewQuestionList.tsx'
  );
  const welcomeAnimationPath = path.resolve(
    rootDir,
    'src/components/ui/WelcomeAnimation.tsx'
  );

  const mockQuestion: Question = {
    id: 'q1',
    type: 'MCQ',
    body: [{ type: 'text', content: 'Contoh pertanyaan review?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: 'Pilihan A' }] },
      { key: 'B', body: [{ type: 'text', content: 'Pilihan B' }] },
    ],
    correctAnswer: 'A',
    discussion: [{ type: 'text', content: 'Penjelasan jawaban' }],
  };

  const mockStimulusQuestion: Question = {
    id: 'q2',
    stimulus_id: 'stim-1',
    stimulus_content: 'Ini adalah teks stimulus bacaan untuk soal kelompok.',
    type: 'MCQ',
    body: [{ type: 'text', content: 'Pertanyaan berdasarkan stimulus?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: 'Opsi 1' }] },
    ],
    correctAnswer: 'A',
  };

  describe('1. Vertical Slices Clean Exports & Component Validity', () => {
    it('exports ExamReviewLoadingGuard cleanly and renders loading state', () => {
      expect(typeof ExamReviewLoadingGuard).toBe('function');
      const element = React.createElement(ExamReviewLoadingGuard);
      const markup = renderToStaticMarkup(element);
      expect(typeof markup).toBe('string');
      expect(markup).toContain('Memuat pembahasan ujian...');
    });

    it('exports ExamReviewErrorGuard cleanly and renders error UI', () => {
      expect(typeof ExamReviewErrorGuard).toBe('function');
      const element = React.createElement(ExamReviewErrorGuard, {
        error: 'Akses khusus pengajar.',
        onBackToHome: () => {},
      });
      const markup = renderToStaticMarkup(element);
      expect(typeof markup).toBe('string');
      expect(markup).toContain('Akses Pembahasan Ditutup');
      expect(markup).toContain('Akses khusus pengajar.');
    });

    it('exports buildBatchReviewItems and groups standalone and stimulus items correctly', () => {
      expect(typeof buildBatchReviewItems).toBe('function');
      const items = buildBatchReviewItems([mockQuestion, mockStimulusQuestion], 1, 5);
      expect(items.length).toBe(2);
      expect(items[0].type).toBe('question');
      expect(items[1].type).toBe('stimulus_group');
      if (items[1].type === 'stimulus_group') {
        expect(items[1].stimulus_id).toBe('stim-1');
        expect(items[1].questions.length).toBe(1);
      }
    });

    it('exports ExamReviewBatchMode cleanly and renders question list without runtime errors', () => {
      expect(typeof ExamReviewBatchMode).toBe('function');
      const element = React.createElement(ExamReviewBatchMode, {
        filteredQuestions: [mockQuestion],
        currentBatchPage: 1,
        responses: { q1: 'A' },
        feedbackMode: 'graded',
        textSize: 'normal',
        syncActiveQuestion: () => {},
      });
      const markup = renderToStaticMarkup(element);
      expect(typeof markup).toBe('string');
      expect(markup).toContain('Contoh pertanyaan review?');
    });
  });

  describe('2. Vertical Slice Architecture Line-Count Guard (Rule 5)', () => {
    it('verifies src/app/exam/[id]/review/page.tsx is strictly under 350 LOC', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(350);
    });

    it('verifies src/components/exam/review/ExamReviewStateGuards.tsx is strictly under 200 LOC', () => {
      const content = fs.readFileSync(stateGuardsPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(200);
    });

    it('verifies src/components/exam/review/ExamReviewQuestionList.tsx is strictly under 200 LOC', () => {
      const content = fs.readFileSync(questionListPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(200);
    });
  });

  describe('3. AST Anchor Integrity Checks in review/page.tsx', () => {
    it('verifies review-q-${q.id} anchor exists in review/page.tsx', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');
      expect(content).toContain('review-q-${q.id}');
    });

    it('verifies singleStimulusBlocks anchor exists in review/page.tsx', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');
      expect(content).toContain('singleStimulusBlocks');
    });

    it('verifies exam-viewport-transition anchor exists in review/page.tsx', () => {
      const content = fs.readFileSync(reviewPagePath, 'utf8');
      expect(content).toContain('exam-viewport-transition');
    });
  });

  describe('4. WelcomeAnimation Semantic Token Compliance', () => {
    it('verifies WelcomeAnimation.tsx contains 0 hardcoded color palette classes', () => {
      const content = fs.readFileSync(welcomeAnimationPath, 'utf8');
      const regex = /(slate|zinc|gray|neutral|stone|indigo)-[0-9]+/g;
      const matches = content.match(regex);
      expect(matches).toBeNull();
    });
  });
});

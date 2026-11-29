import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Question } from '@/lib/types';

const createPortalMock = vi.fn(
  (node: React.ReactNode, _container: Element | DocumentFragment) => node
);

vi.mock('react-dom', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-dom')>();
  return {
    ...actual,
    createPortal: (node: React.ReactNode, container: Element | DocumentFragment) => {
      createPortalMock(node, container);
      return node;
    },
  };
});

vi.mock('@/hooks/useIsClient', () => ({
  useIsClient: () => true,
}));

const sampleQuestions: Question[] = [
  {
    id: 1,
    type: 'MCQ',
    body: [{ type: 'text', content: 'Berapa hasil 2 + 2?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: '3' }] },
      { key: 'B', body: [{ type: 'text', content: '4' }] },
    ],
    correctAnswer: 'B',
    discussion: [{ type: 'text', content: '2 + 2 = 4.' }],
  },
];

vi.mock('@/viewmodels/useExamRunnerVM', () => ({
  useExamRunnerVM: () => ({
    isHydrated: true,
    answers: {},
    tipsUsed: {},
    timeLeft: 1800,
    showConfirm: false,
    setShowConfirm: vi.fn(),
    scrollRef: { current: null },
    renderItems: [{ type: 'question' as const, question: sampleQuestions[0] }],
    handleAnswer: vi.fn(),
    handleUseTip: vi.fn(),
    handleSubmit: vi.fn(),
    answeredCount: 0,
    progressPct: 0,
    isTimeLow: false,
  }),
}));

import { ExamRunner } from '@/components/exam/ExamRunner';
import { ExamIntegrityShield } from '@/components/exam/parts/ExamIntegrityShield';

describe('Exam Proctoring & Fullscreen Guard', () => {
  const originalDocument = globalThis.document;
  const mockBody = { tagName: 'BODY' } as unknown as HTMLElement;

  beforeEach(() => {
    createPortalMock.mockClear();
    (globalThis as unknown as { document: unknown }).document = {
      body: mockBody,
      hidden: false,
      visibilityState: 'visible',
      fullscreenElement: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
  });

  afterEach(() => {
    (globalThis as unknown as { document: unknown }).document = originalDocument;
  });

  it('keeps the fullscreen blocking dialog unmounted when enableProctoring is omitted (default)', () => {
    const markup = renderToStaticMarkup(
      <ExamRunner
        examId="exam-proctor-default"
        testTitle="Tryout Default"
        questions={sampleQuestions}
        durationMinutes={30}
        onSubmit={vi.fn()}
      />
    );

    expect(markup).not.toContain('role="dialog"');
    expect(markup).not.toContain('Mode Layar Penuh Diwajibkan');
  });

  it('keeps the fullscreen blocking dialog unmounted when enableProctoring=false', () => {
    const markup = renderToStaticMarkup(
      <ExamRunner
        examId="exam-proctor-false"
        testTitle="Tryout Non-Proctored"
        questions={sampleQuestions}
        durationMinutes={30}
        enableProctoring={false}
        onSubmit={vi.fn()}
      />
    );

    expect(markup).not.toContain('role="dialog"');
    expect(markup).not.toContain('Mode Layar Penuh Diwajibkan');
  });

  it('mounts the fullscreen blocking dialog via portal when enableProctoring=true', () => {
    const markup = renderToStaticMarkup(
      <ExamRunner
        examId="exam-proctor-true"
        testTitle="Tryout Proctored"
        questions={sampleQuestions}
        durationMinutes={30}
        enableProctoring={true}
        onSubmit={vi.fn()}
      />
    );

    expect(markup).toContain('role="dialog"');
    expect(markup).toContain('Mode Layar Penuh Diwajibkan');
    expect(createPortalMock).toHaveBeenCalled();
    expect(createPortalMock.mock.calls.some((call) => call[1] === mockBody)).toBe(true);
  });

  it('mounts and unmounts ExamIntegrityShield dialog directly based on fullscreenRequired and isFullscreen', () => {
    const unmountedMarkup = renderToStaticMarkup(
      <ExamIntegrityShield
        violationCount={0}
        maxViolations={3}
        fullscreenRequired={false}
        isFullscreen={false}
        onRequestFullscreen={vi.fn()}
      />
    );
    expect(unmountedMarkup).toBe('');

    const mountedMarkup = renderToStaticMarkup(
      <ExamIntegrityShield
        violationCount={0}
        maxViolations={3}
        fullscreenRequired={true}
        isFullscreen={false}
        onRequestFullscreen={vi.fn()}
      />
    );
    expect(mountedMarkup).toContain('role="dialog"');
    expect(mountedMarkup).toContain('Mode Layar Penuh Diwajibkan');

    const activeFullscreenMarkup = renderToStaticMarkup(
      <ExamIntegrityShield
        violationCount={0}
        maxViolations={3}
        fullscreenRequired={true}
        isFullscreen={true}
        onRequestFullscreen={vi.fn()}
      />
    );
    expect(activeFullscreenMarkup).toBe('');
  });
});

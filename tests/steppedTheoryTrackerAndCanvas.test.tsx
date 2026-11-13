import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { TheoryPillStepper } from '../src/components/course/theory/TheoryPillStepper';
import { TheoryCanvas } from '../src/components/course/TheoryCanvas';
import { useSteppedTheoryTracker } from '../src/components/course/theory/useSteppedTheoryTracker';
import type { CoursePageStep } from '../src/lib/types';

describe('Stepped Theory Tracker & Stepper UI Test Suite', () => {
  const mockSteps: CoursePageStep[] = [
    { pageIndex: 0, pageTitle: 'Pengantar Kinematika', rawMarkdown: 'Bab 1', blocks: [], estimatedMinutes: 2 },
    { pageIndex: 1, pageTitle: 'Hukum Newton', rawMarkdown: 'Bab 2', blocks: [], estimatedMinutes: 3 },
    { pageIndex: 2, pageTitle: 'Aplikasi Nyata', rawMarkdown: 'Bab 3', blocks: [], estimatedMinutes: 1 },
  ];

  describe('TheoryPillStepper', () => {
    it('returns null if steps <= 1', () => {
      const markup = renderToStaticMarkup(
        <TheoryPillStepper
          steps={[mockSteps[0]]}
          activeIndex={0}
          visitedPages={new Set([0])}
          onSelectPage={vi.fn()}
        />
      );
      expect(markup).toBe('');
    });

    it('renders segmented pills with step titles, active state, and semantic tokens', () => {
      const markup = renderToStaticMarkup(
        <TheoryPillStepper
          steps={mockSteps}
          activeIndex={1}
          visitedPages={new Set([0, 1])}
          onSelectPage={vi.fn()}
        />
      );

      // Verify all page titles are rendered
      expect(markup).toContain('Pengantar Kinematika');
      expect(markup).toContain('Hukum Newton');
      expect(markup).toContain('Aplikasi Nyata');

      // Verify semantic styling classes
      expect(markup).toContain('bg-card');
      expect(markup).toContain('border-border');
      expect(markup).toContain('bg-primary');
      expect(markup).toContain('text-primary-foreground');

      // Verify active step 2 (index 1) has aria-current="step"
      expect(markup).toContain('aria-current="step"');
    });
  });

  describe('TheoryCanvas Stepped Integration', () => {
    it('renders single-page markdown with single completion button without stepper', () => {
      const singlePageMarkdown = '# Judul Tunggal\nMateri tunggal tanpa pemisah halaman.';

      const markup = renderToStaticMarkup(
        <TheoryCanvas
          courseId="course_demo"
          materialId="mat_single"
          title="Fisika Dasar"
          markdownContent={singlePageMarkdown}
        />
      );

      expect(markup).toContain('Fisika Dasar');
      expect(markup).toContain('Materi tunggal tanpa pemisah halaman');
      // Stepper should not be rendered
      expect(markup).not.toContain('Navigasi Halaman Teori');
      // Single button text initially says Belum Selesai Dibaca before dwell time met
      expect(markup).toContain('Belum Selesai Dibaca');

      // When completed, shows completion label
      const completedMarkup = renderToStaticMarkup(
        <TheoryCanvas
          courseId="course_demo"
          materialId="mat_single_completed"
          title="Fisika Dasar"
          markdownContent={singlePageMarkdown}
          initialCompleted={true}
        />
      );
      expect(completedMarkup).toContain('Selesai (Klik untuk Batal)');
    });

    it('renders multi-page markdown with TheoryPillStepper and stepped navigation buttons', () => {
      const multiPageMarkdown = `---page: Pengantar---
Isi pengantar teori.

---page: Pembahasan---
Isi pembahasan inti.

---page: Kesimpulan---
Isi kesimpulan akhir.`;

      const markup = renderToStaticMarkup(
        <TheoryCanvas
          courseId="course_demo"
          materialId="mat_multi"
          title="Teori Multi-Halaman"
          markdownContent={multiPageMarkdown}
        />
      );

      // Header title
      expect(markup).toContain('Teori Multi-Halaman');

      // Stepper should be rendered
      expect(markup).toContain('Navigasi Halaman Teori');
      expect(markup).toContain('Pengantar');
      expect(markup).toContain('Pembahasan');
      expect(markup).toContain('Kesimpulan');

      // Stepped navigation buttons
      expect(markup).toContain('Halaman Sebelumnya');
      expect(markup).toContain('Halaman Berikutnya');

      // Page 1 of 3 indicator
      expect(markup).toContain('Halaman 1 dari 3');
    });
  });

  describe('useSteppedTheoryTracker Contract Verification', () => {
    // Component test harness to execute and verify the hook inside React
    function HookConsumer({
      totalPages,
      minDwellSeconds,
      onInspect,
    }: {
      totalPages: number;
      minDwellSeconds?: number;
      onInspect: (data: ReturnType<typeof useSteppedTheoryTracker>) => void;
    }) {
      const tracker = useSteppedTheoryTracker({ totalPages, minDwellSeconds });
      onInspect(tracker);
      return <div data-page={tracker.currentPageIndex} />;
    }

    it('exposes expected initial contract values for multi-page', () => {
      let captured: ReturnType<typeof useSteppedTheoryTracker> | null = null;

      renderToStaticMarkup(
        <HookConsumer
          totalPages={3}
          minDwellSeconds={15}
          onInspect={(data) => {
            captured = data;
          }}
        />
      );

      expect(captured).not.toBeNull();
      expect(captured!.currentPageIndex).toBe(0);
      expect(captured!.visitedPages.has(0)).toBe(true);
      expect(captured!.visitedPages.size).toBe(1);
      expect(captured!.isFinalPage).toBe(false);
      expect(captured!.isAllPagesVisited).toBe(false);
      expect(captured!.canMarkComplete).toBe(false);
      expect(captured!.direction).toBe(1);
      expect(typeof captured!.goToPage).toBe('function');
      expect(typeof captured!.nextPage).toBe('function');
      expect(typeof captured!.prevPage).toBe('function');
    });

    it('exposes canMarkComplete: true when totalPages <= 1', () => {
      let captured: ReturnType<typeof useSteppedTheoryTracker> | null = null;

      renderToStaticMarkup(
        <HookConsumer
          totalPages={1}
          onInspect={(data) => {
            captured = data;
          }}
        />
      );

      expect(captured).not.toBeNull();
      expect(captured!.isFinalPage).toBe(true);
      expect(captured!.isAllPagesVisited).toBe(true);
      expect(captured!.canMarkComplete).toBe(true);
    });
  });
});

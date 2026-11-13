import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'fs';
import path from 'path';
import { useSubChapterGating } from '@/components/course/learn/useSubChapterGating';
import { CurriculumSubUnitList } from '@/components/course/learn/CurriculumSubUnitList';
import type { Course, CourseSubChapter, UserCourseProgress } from '@/lib/types';

vi.mock('next/navigation', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
  useSearchParams: () => new URLSearchParams(),
}));

const mockCourseGated: Course = {
  id: 'course-gated-01',
  slug: 'gated-course',
  title: 'Gated Course',
  description: 'Test Gated Course',
  level: 'SMA',
  tags: [],
  estimated_hours: 2,
  created_at: '2026-01-01',
  updated_at: '2026-01-01',
  settings: {
    retryPolicy: 'best_attempt',
    gatingPolicy: 'strict_linear',
    passingGrade: 70,
  },
  categories: [
    {
      id: 'cat-1',
      course_id: 'course-gated-01',
      title: 'Cat 1',
      order_index: 1,
      chapters: [
        {
          id: 'chap-1',
          category_id: 'cat-1',
          title: 'Chap 1',
          order_index: 1,
          subchapters: [
            {
              id: 'sub-1',
              chapter_id: 'chap-1',
              title: 'Sub 1',
              order_index: 1,
              materials: [{ id: 'mat-1', subchapter_id: 'sub-1', title: 'Mat 1', content: 'Content 1', order_index: 1 }],
              exercises: [],
              quizzes: [],
            },
            {
              id: 'sub-2',
              chapter_id: 'chap-1',
              title: 'Sub 2',
              order_index: 2,
              materials: [{ id: 'mat-2', subchapter_id: 'sub-2', title: 'Mat 2', content: 'Content 2', order_index: 1 }],
              exercises: [],
              quizzes: [],
            },
          ],
        },
      ],
    },
  ],
};

describe('SubChapter Gating & Interactive Locked Card (Worker 1.2)', () => {
  it('useSubChapterGating calculates locked state without performing silent router.replace', () => {
    const emptyProgress: UserCourseProgress = {
      id: 'p-1',
      user_id: 'u-1',
      course_id: 'course-gated-01',
      completed_materials: [],
      exercise_scores: {},
      quiz_scores: {},
      overall_progress: 0,
      updated_at: new Date().toISOString(),
    };

    const targetSubChapter = mockCourseGated.categories![0].chapters![0].subchapters![1]; // sub-2
    let hookResult: any = null;

    function TestHarness() {
      hookResult = useSubChapterGating({
        course: mockCourseGated,
        activeSubChapter: targetSubChapter,
        progress: emptyProgress,
        loading: false,
        courseId: mockCourseGated.id,
        subChapterId: targetSubChapter.id,
      });
      return <div>Hook Test</div>;
    }

    renderToStaticMarkup(<TestHarness />);

    expect(hookResult.isCurrentSubChapterLocked).toBe(true);
    expect(hookResult.targetUnlockedSubChapterId).toBe('sub-1');
    expect(hookResult.gatingPolicy).toBe('strict_linear');
  });

  it('CurriculumSubUnitList renders disabled button with locked icon and tooltip when isLocked is true', () => {
    const subChapter: CourseSubChapter = {
      id: 'sub-2',
      chapter_id: 'chap-1',
      title: 'Sub 2',
      order_index: 2,
      materials: [{ id: 'mat-2', subchapter_id: 'sub-2', title: 'Mat 2 Title', content: 'Content', order_index: 1 }],
    };

    const html = renderToStaticMarkup(
      <CurriculumSubUnitList
        subChapter={subChapter}
        completedMaterialsSet={new Set()}
        exerciseScores={{}}
        quizScores={{}}
        isLocked={true}
      />
    );

    expect(html).toContain('disabled=""');
    expect(html).toContain('title="Sub-bab ini masih terkunci. Selesaikan modul sebelumnya terlebih dahulu."');
    expect(html).toContain('data-testid="locked-mat-2"');
    expect(html).toContain('cursor-not-allowed');
  });

  it('enforces line count ceilings on target files', () => {
    const root = path.resolve(__dirname, '..');

    const gatingHookContent = fs.readFileSync(
      path.join(root, 'src/components/course/learn/useSubChapterGating.ts'),
      'utf-8'
    );
    const pageContent = fs.readFileSync(
      path.join(root, 'src/app/course/[id]/learn/[subChapterId]/page.tsx'),
      'utf-8'
    );
    const subUnitListContent = fs.readFileSync(
      path.join(root, 'src/components/course/learn/CurriculumSubUnitList.tsx'),
      'utf-8'
    );

    const gatingHookLines = gatingHookContent.split('\n').length;
    const pageLines = pageContent.split('\n').length;
    const subUnitListLines = subUnitListContent.split('\n').length;

    expect(gatingHookLines).toBeLessThan(150);
    expect(pageLines).toBeLessThan(200);
    expect(subUnitListLines).toBeLessThan(150);

    // Verify no router.replace inside useSubChapterGating
    expect(gatingHookContent).not.toContain('router.replace');

    // Verify locked card AST in page.tsx
    expect(pageContent).toContain('Modul Masih Terkunci');
    expect(pageContent).toContain('Selesaikan materi, latihan, dan kuis evaluasi pada sub-bab sebelumnya untuk membuka modul ini.');
    expect(pageContent).toContain('Buka Sub-Bab Terbuka');
    expect(pageContent).toContain('Kembali ke Silabus');
  });
});

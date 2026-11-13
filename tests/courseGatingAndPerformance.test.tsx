import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import katex from 'katex';
import { renderMath, katexRenderCache, MathRenderer } from '../src/components/exam/MathRenderer';
import { scanMathDelimiters } from '../src/lib/mathLexer';
import { ExerciseResultCard } from '../src/components/course/openbook/ExerciseResultCard';

describe('Course Gating & KaTeX Performance Test Suite', () => {
  beforeEach(() => {
    katexRenderCache.clear();
    vi.restoreAllMocks();
  });

  /* --------------------------------------------------------------------------
   * 1. KaTeX In-Memory Cache Performance & Eviction Verification
   * -------------------------------------------------------------------------- */
  describe('1. Global KaTeX In-Memory Render Cache', () => {
    it('stores rendered HTML in cache and returns instant result on second call without re-rendering', () => {
      const renderSpy = vi.spyOn(katex, 'renderToString');
      const formula = '\\vec{F} = m \\cdot \\vec{a}';

      expect(katexRenderCache.size).toBe(0);

      // First call: Cache miss -> calls katex.renderToString
      const html1 = renderMath(formula, false);
      expect(html1).toBeDefined();
      expect(html1).toContain('katex');
      expect(renderSpy).toHaveBeenCalledTimes(1);
      expect(katexRenderCache.has(`i:${formula}`)).toBe(true);

      // Second call with same formula: Cache hit -> returns directly from cache
      const html2 = renderMath(formula, false);
      expect(html2).toBe(html1);
      // Spy must still be 1, proving katex.renderToString was not called again
      expect(renderSpy).toHaveBeenCalledTimes(1);
    });

    it('differentiates displayMode (block vs inline) in cache keys', () => {
      const renderSpy = vi.spyOn(katex, 'renderToString');
      const formula = '\\int_0^1 x^2 dx';

      const inlineHtml = renderMath(formula, false);
      expect(katexRenderCache.has(`i:${formula}`)).toBe(true);
      expect(renderSpy).toHaveBeenCalledTimes(1);

      const blockHtml = renderMath(formula, true);
      expect(katexRenderCache.has(`d:${formula}`)).toBe(true);
      expect(renderSpy).toHaveBeenCalledTimes(2);

      // Second call for block math should hit cache
      const blockHtmlCached = renderMath(formula, true);
      expect(blockHtmlCached).toBe(blockHtml);
      expect(renderSpy).toHaveBeenCalledTimes(2);
    });

    it('caps cache at MAX_CACHE_SIZE (1000) using FIFO eviction to prevent memory leak', () => {
      // Pre-fill cache with 1000 items
      for (let i = 0; i < 1000; i++) {
        katexRenderCache.set(`i:formula_${i}`, `<span>formula_${i}</span>`);
      }
      expect(katexRenderCache.size).toBe(1000);

      // Rendering a new formula should evict the oldest key and keep size <= 1000
      renderMath('\\mathbb{R}^3', false);
      expect(katexRenderCache.size).toBe(1000);
      expect(katexRenderCache.has('i:formula_0')).toBe(false);
      expect(katexRenderCache.has('i:\\mathbb{R}^3')).toBe(true);
    });

    it('renders MathRenderer component using cached KaTeX markup seamlessly', () => {
      const formula = 'E = mc^2';
      const markup1 = renderToStaticMarkup(React.createElement(MathRenderer, { tex: formula }));
      expect(markup1).toContain('katex');
      expect(katexRenderCache.has(`i:${formula}`)).toBe(true);

      const markup2 = renderToStaticMarkup(React.createElement(MathRenderer, { tex: formula }));
      expect(markup2).toBe(markup1);
    });
  });

  /* --------------------------------------------------------------------------
   * 2. MathLexer Fast-Path Overhead Elimination
   * -------------------------------------------------------------------------- */
  describe('2. scanMathDelimiters Fast-Path Verification', () => {
    it('returns 1 text token directly without overhead when string contains no dollar sign', () => {
      const plainText = 'Pengantar Mekanika Klasik dan Hukum Newton untuk Siswa SMA';
      const tokens = scanMathDelimiters(plainText);

      expect(tokens).toHaveLength(1);
      expect(tokens[0]).toEqual({
        type: 'text',
        content: plainText,
      });
    });

    it('handles empty or blank string gracefully in fast-path', () => {
      const tokensEmpty = scanMathDelimiters('');
      expect(tokensEmpty).toHaveLength(1);
      expect(tokensEmpty[0]).toEqual({
        type: 'text',
        content: '',
      });
    });

    it('switches to full tokenizer when dollar sign delimiter is present', () => {
      const textWithMath = 'Gaya gravitasi dinyatakan oleh $F = G \\frac{m_1 m_2}{r^2}$ dalam newton.';
      const tokens = scanMathDelimiters(textWithMath);

      expect(tokens.length).toBeGreaterThan(1);
      expect(tokens[0].type).toBe('text');
      expect(tokens[1].type).toBe('math-inline');
      expect(tokens[1].content).toBe('F = G \\frac{m_1 m_2}{r^2}');
      expect(tokens[2].type).toBe('text');
    });
  });

  /* --------------------------------------------------------------------------
   * 3. ExerciseResultCard Course Gating & Primary Action State
   * -------------------------------------------------------------------------- */
  describe('3. ExerciseResultCard Course Gating & Primary CTA', () => {
    it("renders 'Lanjut ke Kuis Evaluasi' as primary button when hasQuizzes === true", () => {
      const onRetryMock = vi.fn();
      const onSwitchToQuizMock = vi.fn();
      const onNextSubChapterMock = vi.fn();

      const markup = renderToStaticMarkup(
        React.createElement(ExerciseResultCard, {
          score: 85,
          totalQuestions: 10,
          correctCount: 8,
          incorrectCount: 2,
          hasQuizzes: true,
          onRetry: onRetryMock,
          onSwitchToQuiz: onSwitchToQuizMock,
          onNextSubChapter: onNextSubChapterMock,
        })
      );

      // Must display 'Lanjut ke Kuis Evaluasi'
      expect(markup).toContain('Lanjut ke Kuis Evaluasi');
      expect(markup).toContain('Ulangi Latihan');

      // 'Lanjut ke Sub-Bab Berikutnya' is hidden because quiz must be taken first (strict gating)
      expect(markup).not.toContain('Lanjut ke Sub-Bab Berikutnya');
    });

    it("renders 'Lanjut ke Sub-Bab Berikutnya' as primary button when hasQuizzes === false", () => {
      const onRetryMock = vi.fn();
      const onNextSubChapterMock = vi.fn();

      const markup = renderToStaticMarkup(
        React.createElement(ExerciseResultCard, {
          score: 100,
          totalQuestions: 5,
          correctCount: 5,
          incorrectCount: 0,
          hasQuizzes: false,
          onRetry: onRetryMock,
          onNextSubChapter: onNextSubChapterMock,
        })
      );

      // Must NOT contain quiz button
      expect(markup).not.toContain('Lanjut ke Kuis Evaluasi');
      expect(markup).not.toContain('Lanjut ke Kuis');

      // Must contain 'Lanjut ke Sub-Bab Berikutnya' as primary CTA
      expect(markup).toContain('Lanjut ke Sub-Bab Berikutnya');
      expect(markup).toContain('Ulangi Latihan');
    });

    it("displays 'Lanjut ke Kuis Evaluasi' even when onSwitchToQuiz is not passed if hasQuizzes === true", () => {
      const markup = renderToStaticMarkup(
        React.createElement(ExerciseResultCard, {
          score: 90,
          totalQuestions: 5,
          correctCount: 4,
          incorrectCount: 1,
          hasQuizzes: true,
          onRetry: vi.fn(),
        })
      );

      expect(markup).toContain('Lanjut ke Kuis Evaluasi');
    });
  });
});

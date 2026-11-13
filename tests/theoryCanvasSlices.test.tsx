import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, beforeEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import fs from 'fs';
import path from 'path';

import { TheoryCanvas } from '../src/components/course/TheoryCanvas';
import { TheoryHeader } from '../src/components/course/theory/TheoryHeader';
import { TheoryCalloutBlock } from '../src/components/course/theory/TheoryCalloutBlock';
import { TheoryCodeSnippetBlock } from '../src/components/course/theory/TheoryCodeSnippetBlock';
import { TheoryMarkdownRenderer } from '../src/components/course/theory/TheoryMarkdownRenderer';
import {
  renderFormattedTextOnly,
  renderFormattedInline,
} from '../src/components/course/theory/TheoryInlineFormatter';
import { db } from '../src/lib/db';

describe('TheoryCanvas Vertical Feature Slices Test Suite', () => {
  beforeEach(async () => {
    await db.courseProgress.clear();
    await db.progressDeltas.clear();
  });

  describe('1. Vertical Slice LoC Constraints Enforcement', () => {
    const theoryDir = path.resolve(__dirname, '../src/components/course/theory');
    const orchestratorPath = path.resolve(__dirname, '../src/components/course/TheoryCanvas.tsx');

    it('TheoryCanvas.tsx should strictly have < 150 LoC', () => {
      const content = fs.readFileSync(orchestratorPath, 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });

    it('useTheoryReadingTracker.ts hook should strictly have < 150 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'useTheoryReadingTracker.ts'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });

    it('TheoryHeader.tsx should strictly have < 120 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'TheoryHeader.tsx'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(120);
    });

    it('TheoryInlineFormatter.tsx should strictly have < 150 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'TheoryInlineFormatter.tsx'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(150);
    });

    it('TheoryCalloutBlock.tsx should strictly have < 120 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'TheoryCalloutBlock.tsx'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(120);
    });

    it('TheoryCodeSnippetBlock.tsx should strictly have < 140 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'TheoryCodeSnippetBlock.tsx'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(140);
    });

    it('TheoryMarkdownRenderer.tsx should strictly have < 180 LoC', () => {
      const content = fs.readFileSync(path.join(theoryDir, 'TheoryMarkdownRenderer.tsx'), 'utf-8');
      const lines = content.split('\n').length;
      expect(lines).toBeLessThan(180);
    });

    it('all component files in theory/ should strictly be < 200 LoC', () => {
      const files = fs.readdirSync(theoryDir).filter((f) => f.endsWith('.ts') || f.endsWith('.tsx'));
      for (const file of files) {
        const content = fs.readFileSync(path.join(theoryDir, file), 'utf-8');
        const lines = content.split('\n').length;
        expect(lines).toBeLessThan(200);
      }
    });
  });

  describe('2. TheoryHeader Component Rendering', () => {
    it('renders reading time, title, and pending reading progress badge', () => {
      const html = renderToStaticMarkup(
        <TheoryHeader
          title="Teori Gravitasi Universal"
          readingTime={7}
          isCompleted={false}
          scrollProgress={45}
        />
      );
      expect(html).toContain('Teori Gravitasi Universal');
      expect(html).toContain('7 menit baca');
      expect(html).toContain('45% terbaca');
    });

    it('renders completed status badge when isCompleted is true', () => {
      const html = renderToStaticMarkup(
        <TheoryHeader
          title="Hukum Newton"
          readingTime={5}
          isCompleted={true}
        />
      );
      expect(html).toContain('Selesai Dipelajari');
    });

    it('renders ready-to-complete badge when isReadyToComplete is true', () => {
      const html = renderToStaticMarkup(
        <TheoryHeader
          title="Hukum Termodinamika"
          readingTime={4}
          isCompleted={false}
          isReadyToComplete={true}
          scrollProgress={90}
        />
      );
      expect(html).toContain('Siap Ditandai (90%)');
    });
  });

  describe('3. TheoryInlineFormatter', () => {
    it('formats bold, italic, code, and underline tokens', () => {
      const nodes = renderFormattedTextOnly('Ini **tebal**, *miring*, `kode`, dan <u>garis bawah</u>');
      const html = renderToStaticMarkup(React.createElement('div', null, nodes));
      expect(html).toContain('<strong class="font-semibold text-foreground">tebal</strong>');
      expect(html).toContain('<em class="italic">miring</em>');
      expect(html).toContain('<code class="font-mono text-[0.88em] bg-muted px-1.5 py-0.5 rounded border border-border/60 text-foreground">kode</code>');
      expect(html).toContain('<span class="underline underline-offset-2">garis bawah</span>');
    });

    it('renders inline math expressions via scanMathDelimiters', () => {
      const nodes = renderFormattedInline('Rumus energi kinetik adalah $E_k = \\frac{1}{2}mv^2$');
      const html = renderToStaticMarkup(React.createElement('div', null, nodes));
      expect(html).toContain('katex');
    });
  });

  describe('4. TheoryCalloutBlock', () => {
    it('renders NOTE, TIP, WARNING, and IMPORTANT callout boxes with semantic colors', () => {
      const noteHtml = renderToStaticMarkup(
        <TheoryCalloutBlock type="NOTE" content="Catatan penting disini" />
      );
      expect(noteHtml).toContain('Catatan Penting');
      expect(noteHtml).toContain('Catatan penting disini');

      const tipHtml = renderToStaticMarkup(
        <TheoryCalloutBlock type="TIP" title="Trik Cepat" content="Gunakan jalan pintas" />
      );
      expect(tipHtml).toContain('Trik Cepat');
      expect(tipHtml).toContain('Gunakan jalan pintas');

      const warnHtml = renderToStaticMarkup(
        <TheoryCalloutBlock type="WARNING" content="Hati-hati pembagian dengan nol" />
      );
      expect(warnHtml).toContain('Peringatan');

      const impHtml = renderToStaticMarkup(
        <TheoryCalloutBlock type="IMPORTANT" content="Konstanta gravitasi G bernilai tetap" />
      );
      expect(impHtml).toContain('Poin Kunci');
    });
  });

  describe('5. TheoryCodeSnippetBlock', () => {
    it('renders code snippet with uppercase language badge and copy button', () => {
      const html = renderToStaticMarkup(
        <TheoryCodeSnippetBlock code="const g = 9.8;" language="typescript" />
      );
      expect(html).toContain('typescript');
      expect(html).toContain('const g = 9.8;');
      expect(html).toContain('Salin');
    });
  });

  describe('6. TheoryMarkdownRenderer & TheoryCanvas Static Render', () => {
    it('renders blocks including markdown table, lists, callout and paragraphs', () => {
      const blocks = [
        { type: 'text' as const, content: '### Judul Sub-materi\nParagraf penjelasan awal.' },
        {
          type: 'text' as const,
          content: '| Simbol | Satuan |\n|---|---|\n| m | kg |\n| F | N |',
        },
        {
          type: 'callout' as const,
          calloutType: 'TIP' as const,
          content: 'Tips bermanfaat untuk soal hitungan.',
        },
      ];
      const html = renderToStaticMarkup(<TheoryMarkdownRenderer blocks={blocks} />);
      expect(html).toContain('Judul Sub-materi');
      expect(html).toContain('Paragraf penjelasan awal.');
      expect(html).toContain('<table');
      expect(html).toContain('Simbol');
      expect(html).toContain('Satuan');
      expect(html).toContain('Tips Konseptual');
    });

    it('renders full TheoryCanvas without throwing errors', () => {
      const html = renderToStaticMarkup(
        <TheoryCanvas
          courseId="fisika-dasar"
          materialId="m-1"
          userId="student-1"
          title="Pengantar Kinematika Gerak Lurus"
          markdownContent={`
# Kinematika Gerak Lurus
Gerak lurus beraturan (GLB) memiliki kecepatan konstan.

> Gerak adalah perubahan posisi terhadap titik acuan.

- Posisi awal: $x_0$
- Kecepatan: $v$

\`\`\`python
v = 10  # m/s
t = 5   # s
s = v * t
\`\`\`
`}
          estimatedMinutes={10}
        />
      );
      expect(html).toContain('Pengantar Kinematika Gerak Lurus');
      expect(html).toContain('10 menit baca');
      expect(html).toContain('Kinematika Gerak Lurus');
      expect(html).toContain('python');
      expect(html).toContain('Sudah memahami materi ini?');
    });
  });
});

import { describe, it, expect } from 'vitest';
import {
  parseSteppedCourseMarkdown,
  parseCourseMarkdown,
  extractReadingTimeMinutes,
} from '@/lib/courseParser';

describe('AST Lexer & Course Parser Stepped Suite', () => {
  // Requirement 3.a: Single-page markdown without ---page--- returns 1 page step
  it('single-page markdown without ---page--- returns 1 page step', () => {
    const markdown = `# Pengantar Kinematika
Kinematika adalah cabang fisika yang mempelajari gerak benda tanpa memperhitungkan penyebabnya.

Kecepatan didefinisikan sebagai laju perubahan posisi:
$v = \\frac{dx}{dt}$`;

    const steps = parseSteppedCourseMarkdown(markdown);

    expect(steps).toHaveLength(1);
    expect(steps[0].pageIndex).toBe(0);
    expect(steps[0].pageTitle).toBeUndefined();
    expect(steps[0].rawMarkdown).toBe(markdown);
    expect(steps[0].blocks.length).toBeGreaterThan(0);
    expect(steps[0].estimatedMinutes).toBeGreaterThanOrEqual(1);

    // Verify parsed blocks include text and math
    const hasMath = steps[0].blocks.some((b) => b.type === 'math-inline' || b.type === 'math-block');
    expect(hasMath).toBe(true);
  });

  // Requirement 3.b: Multi-page markdown with 3 pages (---page--- and ---page: Judul---) returns 3 correctly titled steps
  it('multi-page markdown with 3 pages returns 3 correctly titled steps', () => {
    const multiPageMarkdown = `---page: Rotasi 3D---
Materi halaman pertama membahas rotasi tiga dimensi dan koordinat Euler.

---page---
Halaman kedua ini membahas tensor inersia tanpa judul eksplisit.

---page: Aplikasi Robotika---
Halaman ketiga membahas implementasi rotasi 3D pada lengan manipulator robot.`;

    const steps = parseSteppedCourseMarkdown(multiPageMarkdown);

    expect(steps).toHaveLength(3);

    // Page 0
    expect(steps[0].pageIndex).toBe(0);
    expect(steps[0].pageTitle).toBe('Rotasi 3D');
    expect(steps[0].rawMarkdown).toBe('Materi halaman pertama membahas rotasi tiga dimensi dan koordinat Euler.');
    expect(steps[0].blocks.length).toBeGreaterThan(0);
    expect(steps[0].estimatedMinutes).toBeGreaterThanOrEqual(1);

    // Page 1
    expect(steps[1].pageIndex).toBe(1);
    expect(steps[1].pageTitle).toBeUndefined();
    expect(steps[1].rawMarkdown).toBe('Halaman kedua ini membahas tensor inersia tanpa judul eksplisit.');
    expect(steps[1].blocks.length).toBeGreaterThan(0);

    // Page 2
    expect(steps[2].pageIndex).toBe(2);
    expect(steps[2].pageTitle).toBe('Aplikasi Robotika');
    expect(steps[2].rawMarkdown).toBe('Halaman ketiga membahas implementasi rotasi 3D pada lengan manipulator robot.');
    expect(steps[2].blocks.length).toBeGreaterThan(0);
  });

  it('correctly handles multi-page markdown with leading preamble before first ---page---', () => {
    const markdownWithPreamble = `# Silabus Pengantar
Pengantar umum materi sebelum halaman bernomor.

---page: Modul 1---
Isi modul pertama.

---page: Modul 2---
Isi modul kedua.`;

    const steps = parseSteppedCourseMarkdown(markdownWithPreamble);

    expect(steps).toHaveLength(3);
    expect(steps[0].pageIndex).toBe(0);
    expect(steps[0].pageTitle).toBeUndefined();
    expect(steps[0].rawMarkdown).toContain('Pengantar umum materi');

    expect(steps[1].pageIndex).toBe(1);
    expect(steps[1].pageTitle).toBe('Modul 1');
    expect(steps[1].rawMarkdown).toBe('Isi modul pertama.');

    expect(steps[2].pageIndex).toBe(2);
    expect(steps[2].pageTitle).toBe('Modul 2');
    expect(steps[2].rawMarkdown).toBe('Isi modul kedua.');
  });

  // Requirement 3.c: :::split with :::left and :::right correctly parses leftBlocks and rightBlocks with ratio
  it(':::split with :::left and :::right correctly parses leftBlocks and rightBlocks with ratio', () => {
    const splitMarkdown = `:::split[ratio=60:40]
:::left
Penjelasan konsep matematis di sisi kiri layar.
:::right
Visualisasi dan peragaan grafik di sisi kanan layar.
:::`;

    const blocks = parseCourseMarkdown(splitMarkdown);

    expect(blocks).toHaveLength(1);
    const splitBlock = blocks[0];
    expect(splitBlock.type).toBe('split');
    expect(splitBlock.splitData).toBeDefined();
    expect(splitBlock.splitData?.ratio).toBe('60:40');

    expect(splitBlock.splitData?.leftBlocks.length).toBeGreaterThan(0);
    expect(splitBlock.splitData?.leftBlocks[0].content).toContain('Penjelasan konsep matematis');

    expect(splitBlock.splitData?.rightBlocks.length).toBeGreaterThan(0);
    expect(splitBlock.splitData?.rightBlocks[0].content).toContain('Visualisasi dan peragaan grafik');
  });

  it(':::split defaults to ratio 50:50 when unspecified or when invalid ratio is given', () => {
    const defaultSplit = `:::split
:::left
Sisi kiri default
:::right
Sisi kanan default
:::`;

    const blocks1 = parseCourseMarkdown(defaultSplit);
    expect(blocks1[0].splitData?.ratio).toBe('50:50');

    const invalidRatioSplit = `:::split[ratio=90:10]
:::left
Sisi kiri
:::right
Sisi kanan
:::`;

    const blocks2 = parseCourseMarkdown(invalidRatioSplit);
    expect(blocks2[0].splitData?.ratio).toBe('50:50');

    const validRatios = ['40:60', '70:30'] as const;
    for (const r of validRatios) {
      const block = parseCourseMarkdown(`:::split[ratio=${r}]\n:::left\nL\n:::right\nR\n:::`)[0];
      expect(block.splitData?.ratio).toBe(r);
    }
  });

  // Requirement 3.d: Nested callouts and KaTeX math inside split layout are properly parsed
  it('nested callouts and KaTeX math inside split layout are properly parsed', () => {
    const complexSplitMarkdown = `:::split[ratio=70:30]
:::left
Rumus energi kinetik relativistik adalah $E_k = (\\gamma - 1)mc^2$.

> [!NOTE] Catatan Kecepatan
> Di mana faktor Lorentz adalah $\\gamma = \\frac{1}{\\sqrt{1 - v^2/c^2}}$.
:::right
Bentuk persamaan energi total:
$$E^2 = (pc)^2 + (mc^2)^2$$

> [!TIP] Tips Menghafal
> Gunakan segitiga momentum relativistik.
:::`;

    const blocks = parseCourseMarkdown(complexSplitMarkdown);
    expect(blocks).toHaveLength(1);

    const splitBlock = blocks[0];
    expect(splitBlock.type).toBe('split');
    expect(splitBlock.splitData?.ratio).toBe('70:30');

    const leftBlocks = splitBlock.splitData?.leftBlocks ?? [];
    const rightBlocks = splitBlock.splitData?.rightBlocks ?? [];

    // Left side assertions:
    // 1. Has inline math block for $E_k = (\gamma - 1)mc^2$
    const hasLeftMath = leftBlocks.some(
      (b) => b.type === 'math-inline' && b.content.includes('\\gamma - 1')
    );
    expect(hasLeftMath).toBe(true);

    // 2. Has pedagogical callout block
    const leftCallout = leftBlocks.find((b) => b.type === 'callout');
    expect(leftCallout).toBeDefined();
    expect(leftCallout?.calloutType).toBe('NOTE');
    expect(leftCallout?.calloutTitle).toBe('Catatan Kecepatan');
    // Inner callout block has nested KaTeX math
    const hasCalloutMath = leftCallout?.calloutBlocks?.some(
      (b) => b.type === 'math-inline' && b.content.includes('\\gamma')
    );
    expect(hasCalloutMath).toBe(true);

    // Right side assertions:
    // 1. Has display math block for $$E^2 = (pc)^2 + (mc^2)^2$$
    const hasRightMathBlock = rightBlocks.some(
      (b) => b.type === 'math-block' && b.content.includes('(pc)^2')
    );
    expect(hasRightMathBlock).toBe(true);

    // 2. Has pedagogical TIP callout
    const rightCallout = rightBlocks.find((b) => b.type === 'callout');
    expect(rightCallout).toBeDefined();
    expect(rightCallout?.calloutType).toBe('TIP');
    expect(rightCallout?.calloutTitle).toBe('Tips Menghafal');
  });

  // Requirement 3.e: Unclosed :::split fallback gracefully without throwing exception
  it('unclosed :::split fallback gracefully without throwing exception', () => {
    const unclosedSplit1 = `:::split[ratio=60:40]
:::left
Paragraf kiri tanpa penutup closing delimiter`;

    expect(() => parseCourseMarkdown(unclosedSplit1)).not.toThrow();
    const blocks1 = parseCourseMarkdown(unclosedSplit1);
    expect(blocks1.length).toBeGreaterThan(0);
    expect(blocks1[0].type).toBe('split');
    expect(blocks1[0].splitData?.leftBlocks.length).toBeGreaterThan(0);

    const unclosedSplit2 = `:::split
:::left
Hanya ada pembuka split`;

    expect(() => parseCourseMarkdown(unclosedSplit2)).not.toThrow();
    const blocks2 = parseCourseMarkdown(unclosedSplit2);
    expect(blocks2.length).toBeGreaterThan(0);

    const emptySplit = `:::split`;
    expect(() => parseCourseMarkdown(emptySplit)).not.toThrow();
  });

  // Simulation & Interactive Directives Support
  it('parses :::simulation with anime type, title, and JSON config', () => {
    const simulationMarkdown = `:::simulation[title="Simulasi Pegas Harmonik", type=anime]
{
  "mass": 2.5,
  "springK": 150,
  "damping": 0.12
}
:::`;

    const blocks = parseCourseMarkdown(simulationMarkdown);
    expect(blocks).toHaveLength(1);

    const simBlock = blocks[0];
    expect(simBlock.type).toBe('simulation');
    expect(simBlock.simulationData).toBeDefined();
    expect(simBlock.simulationData?.simulationType).toBe('anime');
    expect(simBlock.simulationData?.title).toBe('Simulasi Pegas Harmonik');
    expect(simBlock.simulationData?.config).toEqual({
      mass: 2.5,
      springK: 150,
      damping: 0.12,
    });
  });

  it('parses :::interactive with phet type and key-value lines', () => {
    const interactiveMarkdown = `:::interactive[type=phet, title="Gelombang Tali", ariaDescription="Simulasi osilasi gelombang"]
url: https://phet.colorado.edu/sims/html/wave-on-a-string/latest/wave-on-a-string_en.html
autoplay: true
:::`;

    const blocks = parseCourseMarkdown(interactiveMarkdown);
    expect(blocks).toHaveLength(1);

    const simBlock = blocks[0];
    expect(simBlock.type).toBe('simulation');
    expect(simBlock.simulationData?.simulationType).toBe('phet');
    expect(simBlock.simulationData?.title).toBe('Gelombang Tali');
    expect(simBlock.simulationData?.ariaDescription).toBe('Simulasi osilasi gelombang');
    expect(simBlock.simulationData?.config?.autoplay).toBe(true);
    expect(simBlock.simulationData?.config?.url).toContain('wave-on-a-string');
  });

  // Reading Time Estimation Directive Stripping
  it('extractReadingTimeMinutes strips directives and simulation configs from word count', () => {
    const markdownWithDirectives = `:::split[ratio=60:40]
:::left
Satu dua tiga empat lima.
:::right
Enam tujuh delapan sembilan sepuluh.
:::
:::simulation[type=anime, title="Super Long Config"]
{
  "param1": "lorem ipsum dolor sit amet consectetur adipiscing elit",
  "param2": "sed do eiusmod tempor incididunt ut labore et dolore magna aliqua",
  "param3": "morbi tristique senectus et netus et malesuada fames ac turpis egestas"
}
:::`;

    const minutes = extractReadingTimeMinutes(markdownWithDirectives);
    // There are only 10 Indonesian words (Satu dua tiga empat lima enam tujuh delapan sembilan sepuluh)
    // 10 words is 1 minute (Math.max(1, Math.ceil(10 / 200)))
    expect(minutes).toBe(1);

    // Empty content returns 0
    expect(extractReadingTimeMinutes('')).toBe(0);
    expect(extractReadingTimeMinutes('   \n  ')).toBe(0);
  });
});

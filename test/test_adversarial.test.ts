import { describe, it, expect } from 'vitest';
import {
  parseSteppedCourseMarkdown,
  parseCourseMarkdown,
  extractReadingTimeMinutes,
  formatCourseCallout,
} from '@/lib/courseParser';
import { SAMPLE_GEOM_CATEGORIES, INITIAL_COURSES } from '@/lib/coursesMockData';

describe('Adversarial Audit: courseParser & coursesMockData', () => {
  describe('1. Stepped Paging Delimiters', () => {
    it('code block containing ---page--- should not be split', () => {
      const markdown = `# Tutorial
Berikut contoh sintaks halaman:
\`\`\`markdown
---page: Halaman Demo---
Isi halaman demo di dalam code block
\`\`\`
Lanjutan penjelasan di luar code block.`;

      const steps = parseSteppedCourseMarkdown(markdown);
      console.log('Code block page split test: steps length =', steps.length);
      // If broken, length will be 2 because it split inside code block
      expect(steps.length).toBe(1);
    });

    it('handles various delimiter spacings: ---page:Title---, ---page : Title ---', () => {
      const markdown = `---page:TitleNoSpace---
Halaman 1
---page : TitleWithSpace ---
Halaman 2
---PAGE:Uppercase---
Halaman 3`;

      const steps = parseSteppedCourseMarkdown(markdown);
      console.log('Delimiter variants steps:', steps.map(s => ({ idx: s.pageIndex, title: s.pageTitle })));
      expect(steps.length).toBe(3);
      expect(steps[0].pageTitle).toBe('TitleNoSpace');
      expect(steps[1].pageTitle).toBe('TitleWithSpace');
      expect(steps[2].pageTitle).toBe('Uppercase');
    });

    it('handles consecutive delimiters without content', () => {
      const markdown = `---page: Page 1---
---page: Page 2---
Content of page 2`;

      const steps = parseSteppedCourseMarkdown(markdown);
      console.log('Consecutive steps:', steps.map(s => ({ idx: s.pageIndex, title: s.pageTitle, len: s.rawMarkdown.length })));
      expect(steps.length).toBe(2);
      expect(steps[0].rawMarkdown).toBe('');
      expect(steps[0].blocks).toEqual([]);
    });
  });

  describe('2. Callout Blocks', () => {
    it('handles all alert types including CAUTION if supported, or shows fallback', () => {
      const md = `> [!NOTE] Catatan
> Isi catatan
> [!TIP] Tips
> Isi tips
> [!WARNING] Peringatan
> Isi peringatan
> [!IMPORTANT] Penting
> Isi penting
> [!CAUTION] Hati-hati
> Isi caution`;

      const blocks = parseCourseMarkdown(md);
      console.log('Callout types parsed:', blocks.map(b => ({ type: b.type, calloutType: b.calloutType, title: b.calloutTitle })));
    });

    it('handles callout with code block inside', () => {
      const md = `> [!NOTE] Code inside callout
> Penjelasan:
> \`\`\`typescript
> const x = 42;
> \`\`\`
> Akhir callout`;

      const blocks = parseCourseMarkdown(md);
      console.log('Callout with code block:', JSON.stringify(blocks, null, 2));
      expect(blocks.length).toBe(1);
      expect(blocks[0].type).toBe('callout');
    });

    it('callout containing :::split or :::simulation', () => {
      const md = `> [!NOTE] Nested container in callout
> :::simulation[type=anime]
> :::`;

      const blocks = parseCourseMarkdown(md);
      console.log('Callout with simulation block:', JSON.stringify(blocks, null, 2));
    });
  });

  describe('3. Split Layouts', () => {
    it('analyzes line 43 in coursesMockData: :::left ending with ::: before :::right', () => {
      const md = `:::split[ratio=60:40]
:::left
#### Perkalian Titik (Dot Product)
> [!TIP] Konsep Ortogonalitas
> Teks tip
:::
:::right
:::simulation[title="Rotasi Vektor 3D", type=anime]
:::
:::`;

      const blocks = parseCourseMarkdown(md);
      console.log('Split with explicit closing ::: after :::left:');
      const split = blocks[0];
      console.log('Left blocks:', JSON.stringify(split.splitData?.leftBlocks, null, 2));
      console.log('Right blocks:', JSON.stringify(split.splitData?.rightBlocks, null, 2));
    });

    it('handles code block with ::: inside split', () => {
      const md = `:::split[ratio=50:50]
:::left
\`\`\`
:::not-a-directive
:::
\`\`\`
:::right
Right content
:::`;

      const blocks = parseCourseMarkdown(md);
      console.log('Split with code fence containing :::', JSON.stringify(blocks, null, 2));
      expect(blocks.length).toBe(1);
      expect(blocks[0].splitData?.leftBlocks.length).toBeGreaterThan(0);
      expect(blocks[0].splitData?.rightBlocks.length).toBeGreaterThan(0);
    });

    it('nested split layouts (split within split)', () => {
      const md = `:::split[ratio=50:50]
:::left
:::split[ratio=60:40]
:::left
Nested L
:::right
Nested R
:::
:::right
Outer R
:::`;

      const blocks = parseCourseMarkdown(md);
      console.log('Nested split result:', JSON.stringify(blocks, null, 2));
    });
  });

  describe('4. Simulation & Interactive Blocks', () => {
    it('handles JSON config vs Key-Value config vs invalid config', () => {
      const jsonSim = `:::simulation[title="Test JSON", type=anime]
{"foo": "bar", "val": 123}
:::`;
      const kvSim = `:::simulation[title="Test KV", type=phet]
url: https://example.com
speed: 5.5
active: true
:::`;
      const b1 = parseCourseMarkdown(jsonSim)[0];
      const b2 = parseCourseMarkdown(kvSim)[0];

      expect(b1.simulationData?.config).toEqual({ foo: 'bar', val: 123 });
      expect(b2.simulationData?.config).toEqual({ url: 'https://example.com', speed: 5.5, active: true });
    });
  });

  describe('5. Mock Data Integrity Check across INITIAL_COURSES', () => {
    it('audits all course materials in INITIAL_COURSES', () => {
      const errors: string[] = [];

      for (const course of INITIAL_COURSES) {
        for (const cat of course.categories || []) {
          for (const chap of cat.chapters || []) {
            for (const sub of chap.subchapters || []) {
              for (const mat of sub.materials || []) {
                try {
                  const steps = parseSteppedCourseMarkdown(mat.content);
                  if (steps.length === 0) {
                    errors.push(`Material ${mat.id} (${mat.title}) parsed 0 steps!`);
                  }
                  for (const step of steps) {
                    // Check if any block has raw unparsed :::
                    for (const block of step.blocks) {
                      if (block.type === 'text' && block.content.trim() === ':::') {
                        errors.push(`Material ${mat.id} page ${step.pageIndex} has orphaned ':::' text block!`);
                      }
                      if (block.type === 'split') {
                        const leftOrphan = block.splitData?.leftBlocks.some(b => b.type === 'text' && b.content.trim() === ':::');
                        const rightOrphan = block.splitData?.rightBlocks.some(b => b.type === 'text' && b.content.trim() === ':::');
                        if (leftOrphan) errors.push(`Material ${mat.id} split left has orphaned ':::' block!`);
                        if (rightOrphan) errors.push(`Material ${mat.id} split right has orphaned ':::' block!`);
                      }
                    }
                  }
                } catch (err: any) {
                  errors.push(`Material ${mat.id} throw error: ${err.message}`);
                }
              }
            }
          }
        }
      }

      console.log('Mock Data Audit Errors:', errors);
    });
  });
});

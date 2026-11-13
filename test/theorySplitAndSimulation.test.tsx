import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ContentBlock } from '../src/lib/types';
import { AnimeSimulationEngine } from '../src/components/course/interactive/AnimeSimulationEngine';
import { TheorySplitBlock } from '../src/components/course/theory/TheorySplitBlock';
import { TheorySimulationBlock } from '../src/components/course/theory/TheorySimulationBlock';
import { TheoryMarkdownRenderer } from '../src/components/course/theory/TheoryMarkdownRenderer';

describe('Theory Split Layout & Anime Simulation Engine Test Suite', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe('1. AnimeSimulationEngine Component', () => {
    it('renders simulation title, canvas element, and tactile controls', () => {
      const html = renderToStaticMarkup(
        <AnimeSimulationEngine
          title="Simulasi Vektor Gaya 3D"
          initialAngle={90}
          ariaDescription="Proyeksi vektor gaya F pada bidang XYZ"
        />
      );

      expect(html).toContain('Simulasi Vektor Gaya 3D');
      expect(html).toContain('<canvas');
      expect(html).toContain('aria-label="Putar Simulasi"');
      expect(html).toContain('aria-label="Reset Parameter"');
      expect(html).toContain('aria-label="Penggeser Sudut Rotasi"');
      expect(html).toContain('90°');
      expect(html).toContain('Proyeksi vektor gaya F pada bidang XYZ');
    });

    it('displays accessibility badge when prefers-reduced-motion is true', () => {
      vi.stubGlobal('matchMedia', vi.fn().mockImplementation((query: string) => ({
        matches: query.includes('prefers-reduced-motion'),
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })));

      const html = renderToStaticMarkup(
        <AnimeSimulationEngine title="Aksesibilitas Vektor" />
      );

      expect(html).toContain('Mode Statis (Aksesibilitas)');
    });
  });

  describe('2. TheorySplitBlock Component', () => {
    it('renders 60:40 ratio columns with sticky right column container', () => {
      const splitBlock: ContentBlock = {
        type: 'split',
        content: '',
        splitData: {
          ratio: '60:40',
          leftBlocks: [{ type: 'text', content: 'Kolom Kiri Teori' }],
          rightBlocks: [{ type: 'text', content: 'Kolom Kanan Diagram' }],
        },
      };

      const html = renderToStaticMarkup(<TheorySplitBlock block={splitBlock} />);

      expect(html).toContain('lg:col-span-7');
      expect(html).toContain('lg:col-span-5');
      expect(html).toContain('lg:sticky lg:top-20 lg:self-start');
      expect(html).toContain('Kolom Kiri Teori');
      expect(html).toContain('Kolom Kanan Diagram');
    });

    it('renders 50:50 and 70:30 ratio columns correctly', () => {
      const block50: ContentBlock = {
        type: 'split',
        content: '',
        splitData: {
          ratio: '50:50',
          leftBlocks: [{ type: 'text', content: 'L50' }],
          rightBlocks: [{ type: 'text', content: 'R50' }],
        },
      };
      const html50 = renderToStaticMarkup(<TheorySplitBlock block={block50} />);
      expect(html50).toContain('lg:col-span-6');

      const block70: ContentBlock = {
        type: 'split',
        content: '',
        splitData: {
          ratio: '70:30',
          leftBlocks: [{ type: 'text', content: 'L70' }],
          rightBlocks: [{ type: 'text', content: 'R30' }],
        },
      };
      const html70 = renderToStaticMarkup(<TheorySplitBlock block={block70} />);
      expect(html70).toContain('lg:col-span-8');
      expect(html70).toContain('lg:col-span-4');
    });
  });

  describe('3. TheorySimulationBlock Component', () => {
    it('renders AnimeSimulationEngine when simulationType is anime', () => {
      const block: ContentBlock = {
        type: 'simulation',
        content: '',
        simulationData: {
          simulationType: 'anime',
          title: 'Simulasi Gerak Melingkar',
        },
      };

      const html = renderToStaticMarkup(<TheorySimulationBlock block={block} />);
      expect(html).toContain('Simulasi Gerak Melingkar');
      expect(html).toContain('<canvas');
    });

    it('renders iframe embed for phet / geogebra / desmos simulations', () => {
      const block: ContentBlock = {
        type: 'simulation',
        content: '',
        simulationData: {
          simulationType: 'phet',
          title: 'PhET Projectile Motion',
          config: { url: 'https://phet.colorado.edu/sims/html/projectile-motion/latest/projectile-motion_all.html' },
        },
      };

      const html = renderToStaticMarkup(<TheorySimulationBlock block={block} />);
      expect(html).toContain('PhET Projectile Motion');
      expect(html).toContain('<iframe');
      expect(html).toContain('projectile-motion_all.html');
      expect(html).toContain('sandbox="allow-scripts allow-same-origin allow-popups allow-forms"');
    });
  });

  describe('4. TheoryMarkdownRenderer Integration', () => {
    it('renders split and simulation blocks correctly within TheoryMarkdownRenderer', () => {
      const blocks: ContentBlock[] = [
        {
          type: 'split',
          content: '',
          splitData: {
            ratio: '60:40',
            leftBlocks: [{ type: 'text', content: 'Penjelasan Teori Split' }],
            rightBlocks: [
              {
                type: 'simulation',
                content: '',
                simulationData: {
                  simulationType: 'interactive',
                  title: 'Visualisasi 3D Sebelah Kanan',
                },
              },
            ],
          },
        },
      ];

      const html = renderToStaticMarkup(<TheoryMarkdownRenderer blocks={blocks} />);
      expect(html).toContain('Penjelasan Teori Split');
      expect(html).toContain('Visualisasi 3D Sebelah Kanan');
      expect(html).toContain('<canvas');
      expect(html).toContain('lg:sticky lg:top-20 lg:self-start');
    });
  });
});

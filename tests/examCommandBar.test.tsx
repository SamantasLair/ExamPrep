import 'fake-indexeddb/auto';
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import {
  ExamCommandBar,
  type ExamCommandBarProps,
} from '@/components/exam/parts/ExamCommandBar';

function createDefaultProps(
  overrides: Partial<ExamCommandBarProps> = {}
): ExamCommandBarProps {
  return {
    testTitle: 'Tryout UTBK-SNBT Penalaran Matematika Paket 1',
    totalQuestions: 50,
    displayMode: '1',
    currentSingleIdx: 0,
    currentBatchPage: 1,
    onModeChange: vi.fn(),
    onOpenPalette: vi.fn(),
    onOpenCommandPalette: vi.fn(),
    onOpenHelp: vi.fn(),
    onOpenScratchpad: vi.fn(),
    scratchpadOpen: false,
    timeLeft: 3600,
    showTimer: true,
    onToggleTimer: vi.fn(),
    isTimeLow: false,
    formatTime: (sec) => {
      const m = Math.floor(sec / 60);
      const s = sec % 60;
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    },
    answeredCount: 12,
    progressPct: 24,
    pacingData: {
      status: 'optimal',
      label: 'Optimal',
      badgeClass: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
      remainingSecPerQ: 95,
    },
    lastSavedPulse: false,
    syncStatus: {
      isOnline: true,
      isSyncing: false,
      pendingQueueCount: 0,
      lastSyncedAt: null,
      error: null,
    },
    flaggedCount: 2,
    onCycleTextSize: vi.fn(),
    isFullscreen: false,
    onToggleFullscreen: vi.fn(),
    onSubmitClick: vi.fn(),
    enableProctoring: true,
    ...overrides,
  };
}

describe('ExamCommandBar Component Suite', () => {
  it('renders header with standardized h-14 (56px) height class', () => {
    const markup = renderToStaticMarkup(
      React.createElement(ExamCommandBar, createDefaultProps())
    );

    const headerMatch = markup.match(/<header[^>]*class="([^"]*)"[^>]*>/);
    expect(headerMatch).not.toBeNull();
    const headerClasses = headerMatch![1].split(/\s+/);
    expect(headerClasses).toContain('h-14');
  });

  it('renders exam <h1> title with min-w-[120px] and truncate so it remains visible (width > 0) at 1034px viewport', () => {
    const title = 'Simulasi SNBT Literasi dan Penalaran Lengkap';
    const markup = renderToStaticMarkup(
      React.createElement(
        ExamCommandBar,
        createDefaultProps({ testTitle: title })
      )
    );

    const h1Match = markup.match(/<h1[^>]*class="([^"]*)"[^>]*>([^<]*)<\/h1>/);
    expect(h1Match).not.toBeNull();

    const h1Classes = h1Match![1].split(/\s+/);
    expect(h1Classes).toContain('min-w-[120px]');
    expect(h1Classes).toContain('truncate');
    expect(h1Classes).toContain('md:max-w-xs');
    expect(h1Match![2]).toBe(title);
  });

  it('keeps secondary controls inline at xl (hidden xl:flex) and collapses them into an xl:hidden overflow menu below xl', () => {
    const markup = renderToStaticMarkup(
      React.createElement(ExamCommandBar, createDefaultProps())
    );

    // Inline secondary controls container visible only at xl+
    const inlineContainerMatch = markup.match(
      /<div class="hidden xl:flex items-center gap-1\.5">([\s\S]*?)<\/div>\s*<div class="relative xl:hidden">/
    );
    expect(inlineContainerMatch).not.toBeNull();

    const inlineControlsHtml = inlineContainerMatch![1];
    expect(inlineControlsHtml).toContain(
      'title="Ubah ukuran teks (Normal / Sedang / Besar)"'
    );
    expect(inlineControlsHtml).toContain(
      'title="Buka Lembar Coretan &amp; Hitungan PiP (Tekan &#x27;S&#x27; atau &#x27;C&#x27;)"'
    );
    expect(inlineControlsHtml).toContain(
      'title="Pintasan Keyboard &amp; Panduan Cepat (Tekan &#x27;?&#x27;)"'
    );
    expect(inlineControlsHtml).toContain('title="Layar Penuh"');

    // Overflow popover/menu trigger visible below xl
    expect(markup).toContain('class="relative xl:hidden"');
    expect(markup).toContain('aria-haspopup="menu"');
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain('aria-label="Alat &amp; Pengaturan Lainnya"');
  });

  it('renders core exam indicators, timer, sync badge, and submit CTA', () => {
    const markup = renderToStaticMarkup(
      React.createElement(
        ExamCommandBar,
        createDefaultProps({
          timeLeft: 125,
          answeredCount: 15,
          totalQuestions: 50,
          flaggedCount: 3,
        })
      )
    );

    expect(markup).toContain('02:05');
    expect(markup).toContain('15/50');
    expect(markup).toContain('Proctoring Aktif');
    expect(markup).toContain('Kumpulkan');
  });
});

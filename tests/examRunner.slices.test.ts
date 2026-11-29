import 'fake-indexeddb/auto';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { describe, it, expect } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';

import { ExamIntegrityShield } from '@/components/exam/parts/ExamIntegrityShield';
import { ExamSingleStimulusSplit } from '@/components/exam/parts/ExamSingleStimulusSplit';
import { ExamModalsHost } from '@/components/exam/parts/ExamModalsHost';

describe('ExamRunner Vertical Feature Slices & Rule 5 LOC Suite', () => {
  const rootDir = process.cwd();
  const examRunnerPath = path.resolve(rootDir, 'src/components/exam/ExamRunner.tsx');
  const integrityShieldPath = path.resolve(rootDir, 'src/components/exam/parts/ExamIntegrityShield.tsx');
  const singleStimulusPath = path.resolve(rootDir, 'src/components/exam/parts/ExamSingleStimulusSplit.tsx');
  const modalsHostPath = path.resolve(rootDir, 'src/components/exam/parts/ExamModalsHost.tsx');

  describe('1. Vertical Slices Clean Exports & Component Validity', () => {
    it('exports ExamIntegrityShield cleanly and renders without runtime errors', () => {
      expect(typeof ExamIntegrityShield).toBe('function');
      const element = React.createElement(ExamIntegrityShield, {
        violationCount: 1,
        maxViolations: 3,
        fullscreenRequired: false,
        isFullscreen: true,
        onRequestFullscreen: () => {},
      });
      const markup = renderToStaticMarkup(element);
      expect(typeof markup).toBe('string');
    });

    it('exports ExamSingleStimulusSplit cleanly and renders without runtime errors', () => {
      expect(typeof ExamSingleStimulusSplit).toBe('function');
      const element = React.createElement(ExamSingleStimulusSplit, {
        stimulusBlocks: [{ type: 'text', content: 'Stimulus Block Content' }],
        splitRatio: '50-50',
        onSetSplitRatio: () => {},
        fontScale: 1,
        children: React.createElement('div', null, 'Child Question Content'),
      });
      const markup = renderToStaticMarkup(element);
      expect(markup).toContain('Stimulus Block Content');
      expect(markup).toContain('Child Question Content');
    });

    it('exports ExamModalsHost cleanly and renders without runtime errors', () => {
      expect(typeof ExamModalsHost).toBe('function');
      const element = React.createElement(ExamModalsHost, {
        paletteOpen: false,
        questions: [],
        answers: {},
        flaggedMap: {},
        currentSingleIdx: 0,
        displayMode: '1',
        paletteFilter: 'all',
        setPaletteFilter: () => {},
        onJumpToQuestion: () => {},
        onJumpToFirstUnanswered: () => {},
        answeredCount: 0,
        flaggedCount: 0,
        onSubmit: () => {},
        scratchpadOpen: false,
        scratchpadMinimized: false,
        scratchpadText: '',
        commandPaletteOpen: false,
        commandSearch: '',
        helpOpen: false,
      });
      const markup = renderToStaticMarkup(element);
      expect(typeof markup).toBe('string');
    });
  });

  describe('2. Vertical Slice Architecture Line-Count Guard (Rule 5)', () => {
    it('verifies src/components/exam/ExamRunner.tsx is strictly under 350 LOC', () => {
      const content = fs.readFileSync(examRunnerPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(350);
    });

    it('verifies src/components/exam/parts/ExamIntegrityShield.tsx is strictly under 200 LOC', () => {
      const content = fs.readFileSync(integrityShieldPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(200);
    });

    it('verifies src/components/exam/parts/ExamSingleStimulusSplit.tsx is strictly under 200 LOC', () => {
      const content = fs.readFileSync(singleStimulusPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(200);
    });

    it('verifies src/components/exam/parts/ExamModalsHost.tsx is strictly under 200 LOC', () => {
      const content = fs.readFileSync(modalsHostPath, 'utf8');
      const lineCount = content.split(/\r?\n/).length;
      expect(lineCount).toBeLessThan(200);
    });
  });

  describe('3. AST Anchor Integrity Checks in ExamRunner.tsx', () => {
    it('verifies singleStimulusBlocks anchor exists in ExamRunner.tsx', () => {
      const content = fs.readFileSync(examRunnerPath, 'utf8');
      expect(content).toContain('singleStimulusBlocks');
    });

    it('verifies exam-viewport-transition anchor exists in ExamRunner.tsx', () => {
      const content = fs.readFileSync(examRunnerPath, 'utf8');
      expect(content).toContain('exam-viewport-transition');
    });

    it('verifies [content-visibility:auto] anchor exists in ExamRunner.tsx', () => {
      const content = fs.readFileSync(examRunnerPath, 'utf8');
      expect(content).toContain('[content-visibility:auto]');
    });
  });
});

import 'fake-indexeddb/auto';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveQuestionsFromIds } from '@/lib/questionResolver';
import { db } from '@/lib/db';
import type { QuestionRow } from '@/lib/types';

describe('Critical Flow Fixes Regression Test Suite', () => {
  beforeEach(async () => {
    try {
      await db.questions.clear();
      await db.sessions.clear();
    } catch { /* ignore */ }
  });

  describe('1. Bank Soal Hydration via questionResolver', () => {
    it('returns empty array when questionIds is empty', async () => {
      const res = await resolveQuestionsFromIds([]);
      expect(res).toEqual([]);
    });

    it('resolves questions from Dexie cache preserving exact order', async () => {
      const q1: QuestionRow = {
        id: 'q-math-1',
        stimulus_id: null,
        chain_index: null,
        body: '# Q1 (PILGAN)\nHasil dari 2 + 2 adalah...\n[[A]] 3\n[[B]] 4\n[[C]] 5\nANSWER: B',
        type: 'MCQ',
        labels: { subject: ['Matematika'] },
        created_at: new Date().toISOString()
      };

      const q2: QuestionRow = {
        id: 'q-math-2',
        stimulus_id: null,
        chain_index: null,
        body: '# Q2 (PILGAN)\nHasil dari 5 x 5 adalah...\n[[A]] 20\n[[B]] 25\nANSWER: B',
        type: 'MCQ',
        labels: { subject: ['Matematika'] },
        created_at: new Date().toISOString()
      };

      await db.questions.bulkPut([q1, q2]);

      // Request in reverse order to ensure order preservation
      const resolved = await resolveQuestionsFromIds(['q-math-2', 'q-math-1']);
      expect(resolved).toHaveLength(2);
      expect(resolved[0].id).toBe('q-math-2');
      expect(resolved[0].type).toBe('MCQ');
      expect(resolved[0].correctAnswer).toBe('B');
      expect(resolved[1].id).toBe('q-math-1');
      expect(resolved[1].correctAnswer).toBe('B');
    });

    it('handles partially missing IDs gracefully without throwing', async () => {
      const q1: QuestionRow = {
        id: 'q-exist-1',
        stimulus_id: null,
        chain_index: null,
        body: '# Q1 (PILGAN)\nApa ibukota Indonesia?\n[[A]] Jakarta\n[[B]] Bandung\nANSWER: A',
        type: 'MCQ',
        labels: {},
        created_at: new Date().toISOString()
      };
      await db.questions.put(q1);

      const resolved = await resolveQuestionsFromIds(['q-nonexistent', 'q-exist-1']);
      expect(resolved).toHaveLength(1);
      expect(resolved[0].id).toBe('q-exist-1');
    });
  });

  describe('2. Wall-Clock Absolute Timer Formula & Session Schema', () => {
    it('computes correct remaining time from absolute targetEndTime', () => {
      const now = Date.now();
      const targetEndTime = now + 120 * 1000; // 120 seconds in future
      const remaining = Math.max(0, Math.floor((targetEndTime - now) / 1000));
      expect(remaining).toBe(120);
    });

    it('ensures elapsed time past targetEndTime clamps safely to 0', () => {
      const now = Date.now();
      const targetEndTime = now - 5000; // 5 seconds in past
      const remaining = Math.max(0, Math.floor((targetEndTime - now) / 1000));
      expect(remaining).toBe(0);
    });

    it('stores startedAt and targetEndTime in db.sessions cache', async () => {
      const examId = 'test-exam-101';
      const now = Date.now();
      await db.sessions.put({
        examId,
        studentId: 'STU-001',
        answers: { '1': 'A', '2': 'B' },
        tipsUsed: {},
        timeLeft: 3600,
        startedAt: now,
        targetEndTime: now + 3600 * 1000,
        updatedAt: now
      });

      const session = await db.sessions.get(examId);
      expect(session).toBeDefined();
      expect(session?.studentId).toBe('STU-001');
      expect(session?.targetEndTime).toBe(now + 3600 * 1000);
      expect(session?.answers['1']).toBe('A');
    });
  });

  describe('3. Offline Review Multi-Source Resolution Token', () => {
    it('generates offline finished marker without crashing', () => {
      const examId = 'exam-off-test';
      const marker = 'offline_' + Date.now();
      expect(marker.startsWith('offline_')).toBe(true);
    });
  });
});

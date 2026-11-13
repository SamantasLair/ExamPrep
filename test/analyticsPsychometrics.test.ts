import { describe, it, expect, beforeEach } from 'vitest';
import {
  calculateClassicalItemStats,
  getDiscriminationStatus,
  getDifficultyStatus,
  type AttemptLike,
  type QuestionLike
} from '../src/lib/psychometrics';
import { mockSupabaseClient, resetMockData } from '../src/lib/mockSupabase';

describe('Classical Test Theory (CTT) Item Psychometrics', () => {
  describe('Denominator: N_reached vs Total Attempts', () => {
    it('should use N_reached as denominator for difficulty p and total_count', () => {
      const questions: QuestionLike[] = [
        { id: '1', correctAnswer: 'A' },
        { id: '2', correctAnswer: 'B' },
        { id: '3', correctAnswer: 'C' }
      ];

      // 5 finished attempts, but varying numbers reached each question
      const attempts: AttemptLike[] = [
        { score: 30, responses: { '1': 'A', '2': 'B', '3': 'C' } },
        { score: 20, responses: { '1': 'A', '2': 'B' } }, // Reached Q1 and Q2, but not Q3
        { score: 10, responses: { '1': 'A' } },          // Reached only Q1
        { score: 0,  responses: { '1': 'B' } },          // Reached only Q1, answered incorrectly
        { score: 0,  responses: {} }                     // Reached none
      ];

      const results = calculateClassicalItemStats(questions, attempts);

      // Question 1: 4 reached, 3 correct => p = 3/4 = 0.75
      expect(results[0].total_count).toBe(4);
      expect(results[0].correct_count).toBe(3);
      expect(results[0].p_score).toBe(0.75);

      // Question 2: 2 reached, 2 correct => p = 2/2 = 1.00 (not 2/5 = 0.40)
      expect(results[1].total_count).toBe(2);
      expect(results[1].correct_count).toBe(2);
      expect(results[1].p_score).toBe(1.00);

      // Question 3: 1 reached, 1 correct => p = 1/1 = 1.00
      expect(results[2].total_count).toBe(1);
      expect(results[2].correct_count).toBe(1);
      expect(results[2].p_score).toBe(1.00);
    });

    it('should handle questions where zero attempts reached', () => {
      const questions: QuestionLike[] = [{ id: '99', correctAnswer: 'D' }];
      const attempts: AttemptLike[] = [
        { score: 50, responses: { '1': 'A' } },
        { score: 40, responses: { '1': 'B' } }
      ];

      const results = calculateClassicalItemStats(questions, attempts);
      expect(results[0].total_count).toBe(0);
      expect(results[0].correct_count).toBe(0);
      expect(results[0].p_score).toBe(0);
      expect(results[0].d_score).toBe(0);
      expect(results[0].d_status).toBe('poor');
    });
  });

  describe('Item Discrimination Index D = p_upper - p_lower', () => {
    it('should partition top and bottom 27% and calculate D accurately', () => {
      const questions: QuestionLike[] = [
        { id: '1', correctAnswer: 'A' },
        { id: '2', correctAnswer: 'B' },
        { id: '3', correctAnswer: 'C' },
        { id: '4', correctAnswer: 'D' }
      ];

      // 10 attempts: 27% of 10 = round(2.7) = 3
      // Upper group (nU = 3): index 0, 1, 2 (scores 100, 90, 80)
      // Lower group (nL = 3): index 7, 8, 9 (scores 30, 20, 10)
      const attempts: AttemptLike[] = [
        { score: 100, responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'A' } },
        { score: 90,  responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'B' } },
        { score: 80,  responses: { '1': 'A', '2': 'A', '3': 'A', '4': 'C' } },
        { score: 70,  responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'D' } },
        { score: 60,  responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'D' } },
        { score: 50,  responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'D' } },
        { score: 40,  responses: { '1': 'A', '2': 'B', '3': 'C', '4': 'D' } },
        { score: 30,  responses: { '1': 'B', '2': 'A', '3': 'A', '4': 'D' } },
        { score: 20,  responses: { '1': 'B', '2': 'A', '3': 'A', '4': 'D' } },
        { score: 10,  responses: { '1': 'B', '2': 'A', '3': 'A', '4': 'D' } }
      ];

      const results = calculateClassicalItemStats(questions, attempts);

      // Q1: Upper group (3/3 correct = 1.0), Lower group (0/3 correct = 0.0) => D = 1.00 (excellent)
      expect(results[0].d_score).toBe(1.00);
      expect(results[0].d_status).toBe('excellent');

      // Q2: Upper group (2/3 correct = 0.67), Lower group (0/3 correct = 0.0) => D = 0.67 (excellent)
      expect(results[1].d_score).toBe(0.67);
      expect(results[1].d_status).toBe('excellent');

      // Q3: Upper group (2/3 correct = 0.67), Lower group (0/3 correct = 0.0) => D = 0.67 (excellent)
      expect(results[2].d_score).toBe(0.67);
      expect(results[2].d_status).toBe('excellent');

      // Q4: Upper group (0/3 correct = 0.0), Lower group (3/3 correct = 1.0) => D = -1.00 (poor / negative discrimination)
      expect(results[3].d_score).toBe(-1.00);
      expect(results[3].d_status).toBe('poor');
    });

    it('should assign status thresholds: excellent (>=0.4), good (>=0.3), marginal (>=0.2), poor (<0.2)', () => {
      expect(getDiscriminationStatus(0.50)).toBe('excellent');
      expect(getDiscriminationStatus(0.40)).toBe('excellent');
      expect(getDiscriminationStatus(0.39)).toBe('good');
      expect(getDiscriminationStatus(0.30)).toBe('good');
      expect(getDiscriminationStatus(0.29)).toBe('marginal');
      expect(getDiscriminationStatus(0.20)).toBe('marginal');
      expect(getDiscriminationStatus(0.19)).toBe('poor');
      expect(getDiscriminationStatus(0.00)).toBe('poor');
      expect(getDiscriminationStatus(-0.25)).toBe('poor');
    });

    it('should handle edge case: 0 attempts gracefully', () => {
      const questions: QuestionLike[] = [{ id: '1', correctAnswer: 'A' }];
      const results = calculateClassicalItemStats(questions, []);
      expect(results).toEqual([]);
    });

    it('should handle edge case: 1 attempt', () => {
      const questions: QuestionLike[] = [{ id: '1', correctAnswer: 'A' }];
      const attempts: AttemptLike[] = [{ score: 100, responses: { '1': 'A' } }];
      const results = calculateClassicalItemStats(questions, attempts);

      expect(results.length).toBe(1);
      expect(results[0].p_score).toBe(1.00);
      // When N=1, upper and lower refer to the same student: D = 1.0 - 1.0 = 0
      expect(results[0].d_score).toBe(0);
      expect(results[0].d_status).toBe('poor');
    });

    it('should handle edge case: uniform scores (identical scores among all test takers)', () => {
      const questions: QuestionLike[] = [{ id: '1', correctAnswer: 'A' }];
      const attempts: AttemptLike[] = [
        { score: 50, responses: { '1': 'A' } },
        { score: 50, responses: { '1': 'A' } },
        { score: 50, responses: { '1': 'A' } },
        { score: 50, responses: { '1': 'A' } }
      ];

      const results = calculateClassicalItemStats(questions, attempts);
      expect(results.length).toBe(1);
      expect(results[0].p_score).toBe(1.00);
      expect(results[0].d_score).toBe(0.00);
      expect(results[0].d_status).toBe('poor');
    });
  });

  describe('Integration with mockSupabaseClient calculate_irt RPC', () => {
    beforeEach(() => {
      resetMockData();
    });

    it('should return p_score, d_score, and d_status via calculate_irt RPC', async () => {
      const { data, error } = await mockSupabaseClient.rpc('calculate_irt', {
        p_test_id: 'mock-test-1'
      });

      expect(error).toBeNull();
      expect(Array.isArray(data)).toBe(true);
      expect(data!.length).toBeGreaterThan(0);

      const firstItem = data![0];
      expect(firstItem.question_id).toBeDefined();
      expect(typeof firstItem.p_score).toBe('number');
      expect(typeof firstItem.d_score).toBe('number');
      expect(['excellent', 'good', 'marginal', 'poor']).toContain(firstItem.d_status);
      expect(typeof firstItem.correct_count).toBe('number');
      expect(typeof firstItem.total_count).toBe('number');
    });
  });

  describe('ItemAnalysis mapping logic verification', () => {
    it('should map RPC data to ItemAnalysis model with fallback defaults', () => {
      interface MockRpcItem {
        question_id: string;
        p_score: number | string;
        d_score?: number | string;
        d_status?: 'excellent' | 'good' | 'marginal' | 'poor';
        total_count: number;
        correct_count: number;
      }

      const sampleRpcRows: MockRpcItem[] = [
        {
          question_id: '1',
          p_score: 0.85,
          d_score: 0.45,
          d_status: 'excellent' as const,
          total_count: 20,
          correct_count: 17
        },
        {
          question_id: '2',
          p_score: '0.25', // string format test
          d_score: undefined, // missing d_score
          total_count: 15,
          correct_count: 3
        }
      ];

      const mapped = sampleRpcRows.map((row) => {
        const p = typeof row.p_score === 'number' ? row.p_score : (parseFloat(String(row.p_score)) || 0);
        const status = getDifficultyStatus(p);

        const d = typeof row.d_score === 'number'
          ? row.d_score
          : (row.d_score !== undefined ? (parseFloat(String(row.d_score)) || 0) : 0);

        const discriminationStatus = row.d_status || getDiscriminationStatus(d);

        return {
          questionId: row.question_id,
          p,
          d,
          totalAttempts: row.total_count,
          correctAttempts: row.correct_count,
          status,
          discriminationStatus
        };
      });

      expect(mapped[0]).toEqual({
        questionId: '1',
        p: 0.85,
        d: 0.45,
        totalAttempts: 20,
        correctAttempts: 17,
        status: 'too_easy',
        discriminationStatus: 'excellent'
      });

      expect(mapped[1]).toEqual({
        questionId: '2',
        p: 0.25,
        d: 0,
        totalAttempts: 15,
        correctAttempts: 3,
        status: 'too_hard',
        discriminationStatus: 'poor'
      });
    });
  });
});

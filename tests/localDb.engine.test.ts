import fs from 'node:fs';
import path from 'node:path';
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import {
  loadDbSync,
  executeLocalQuery,
  executeLocalRpc,
  TABLE_NAMES
} from '../src/lib/localDb/engine';

describe('localDb Engine & Storage Serialization Suite', () => {
  const tempDbPath = path.join(
    process.cwd(),
    'data',
    `test-engine-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
  );

  beforeAll(() => {
    process.env.LOCAL_DB_PATH = tempDbPath;
  });

  afterAll(() => {
    try {
      if (fs.existsSync(tempDbPath)) {
        fs.unlinkSync(tempDbPath);
      }
    } catch {
      // Ignore cleanup error if already removed
    }
    delete process.env.LOCAL_DB_PATH;
  });

  describe('Isolated Initialization & Atomic Persistence', () => {
    it('initializes default tables in isolated path on first load', () => {
      expect(fs.existsSync(tempDbPath)).toBe(false);
      const db = loadDbSync();
      expect(fs.existsSync(tempDbPath)).toBe(true);

      for (const table of TABLE_NAMES) {
        expect(Array.isArray(db[table])).toBe(true);
      }
    });

    it('persists data atomically to disk and recovers state across reloads', async () => {
      const uniqueStudent = {
        id: 'student-persist-init',
        name: 'Atomic Persistence Tester',
        email: 'atomic.persistence@example.com',
        school: 'SMA Labschool',
        grade: 11
      };

      const insertRes = await executeLocalQuery('students', {
        type: 'insert',
        data: uniqueStudent
      });
      expect(insertRes.error).toBeNull();

      // Read directly from filesystem disk
      const rawDisk = JSON.parse(fs.readFileSync(tempDbPath, 'utf-8'));
      const foundOnDisk = rawDisk.students.find((s: any) => s.id === 'student-persist-init');
      expect(foundOnDisk).toBeDefined();
      expect(foundOnDisk.name).toBe('Atomic Persistence Tester');

      // Reload DB through loadDbSync
      const reloaded = loadDbSync();
      const foundInReload = reloaded.students.find((s: any) => s.id === 'student-persist-init');
      expect(foundInReload).toBeDefined();
      expect(foundInReload.email).toBe('atomic.persistence@example.com');
    });
  });

  describe('Concurrent Write Serialization & Anti-Corruption', () => {
    it('handles 25+ concurrent insert operations without JSON corruption or race drops', async () => {
      const concurrentWritesCount = 30;
      const tasks = Array.from({ length: concurrentWritesCount }, (_, i) => {
        return executeLocalQuery('students', {
          type: 'insert',
          data: {
            id: `student-concurrent-${i}`,
            name: `Concurrent Student ${i}`,
            email: `concurrent_${i}@test.id`,
            school: 'Concurrency Academy',
            grade: 10 + (i % 3)
          }
        });
      });

      const results = await Promise.all(tasks);
      for (const res of results) {
        expect(res.error).toBeNull();
      }

      // Verify file integrity
      const rawContent = fs.readFileSync(tempDbPath, 'utf-8');
      expect(() => JSON.parse(rawContent)).not.toThrow();

      const diskData = JSON.parse(rawContent);
      const concurrentItems = diskData.students.filter((s: any) =>
        s.id?.startsWith('student-concurrent-')
      );
      expect(concurrentItems.length).toBe(concurrentWritesCount);
    });
  });

  describe('CRUD Query Operations & Filter Parity', () => {
    beforeAll(async () => {
      const seedStudents = [
        { id: 'crud-filter-1', name: 'UniqBudi Santoso', email: 'budi@sekolah.sch.id', grade: 10 },
        { id: 'crud-filter-2', name: 'Siti Aminah', email: 'siti@sekolah.sch.id', grade: 11 },
        { id: 'crud-filter-3', name: 'Ahmad Dahlan', email: 'ahmad@madrasah.sch.id', grade: 12 },
        { id: 'crud-filter-4', name: 'UniqBudi Darmawan', email: 'darmawan@sekolah.sch.id', grade: 9 }
      ];
      await executeLocalQuery('students', { type: 'insert', data: seedStudents });
    });

    it('filters accurately using eq', async () => {
      const res = await executeLocalQuery('students', {
        type: 'select',
        filters: [{ column: 'id', type: 'eq', value: 'crud-filter-2' }]
      });
      expect(res.error).toBeNull();
      expect(res.data.length).toBe(1);
      expect(res.data[0].name).toBe('Siti Aminah');
    });

    it('filters accurately using in', async () => {
      const res = await executeLocalQuery('students', {
        type: 'select',
        filters: [
          { column: 'id', type: 'in', value: ['crud-filter-1', 'crud-filter-3'] }
        ]
      });
      expect(res.error).toBeNull();
      expect(res.data.length).toBe(2);
      const ids = res.data.map((s: any) => s.id);
      expect(ids).toContain('crud-filter-1');
      expect(ids).toContain('crud-filter-3');
    });

    it('filters case-insensitively using ilike pattern', async () => {
      const res = await executeLocalQuery('students', {
        type: 'select',
        filters: [{ column: 'name', type: 'ilike', value: '%uniqbudi%' }]
      });
      expect(res.error).toBeNull();
      expect(res.data.length).toBe(2);
      expect(res.data.map((s: any) => s.name)).toEqual(
        expect.arrayContaining(['UniqBudi Santoso', 'UniqBudi Darmawan'])
      );
    });

    it('filters numerical ranges using gte', async () => {
      const res = await executeLocalQuery('students', {
        type: 'select',
        filters: [
          {
            column: 'id',
            type: 'in',
            value: ['crud-filter-1', 'crud-filter-2', 'crud-filter-3', 'crud-filter-4']
          },
          { column: 'grade', type: 'gte', value: 11 }
        ]
      });
      expect(res.error).toBeNull();
      expect(res.data.length).toBe(2);
      expect(res.data.map((s: any) => s.id)).toEqual(
        expect.arrayContaining(['crud-filter-2', 'crud-filter-3'])
      );
    });

    it('orders results ascending and descending', async () => {
      const resAsc = await executeLocalQuery('students', {
        type: 'select',
        filters: [
          {
            column: 'id',
            type: 'in',
            value: ['crud-filter-1', 'crud-filter-2', 'crud-filter-3', 'crud-filter-4']
          }
        ],
        order: { column: 'grade', ascending: true }
      });
      expect(resAsc.error).toBeNull();
      expect(resAsc.data.map((s: any) => s.grade)).toEqual([9, 10, 11, 12]);

      const resDesc = await executeLocalQuery('students', {
        type: 'select',
        filters: [
          {
            column: 'id',
            type: 'in',
            value: ['crud-filter-1', 'crud-filter-2', 'crud-filter-3', 'crud-filter-4']
          }
        ],
        order: { column: 'grade', ascending: false }
      });
      expect(resDesc.error).toBeNull();
      expect(resDesc.data.map((s: any) => s.grade)).toEqual([12, 11, 10, 9]);
    });

    it('updates matching records correctly', async () => {
      const updateRes = await executeLocalQuery('students', {
        type: 'update',
        filters: [{ column: 'id', type: 'eq', value: 'crud-filter-1' }],
        data: { name: 'UniqBudi Santoso M.Kom' }
      });
      expect(updateRes.error).toBeNull();

      const fetchRes = await executeLocalQuery('students', {
        type: 'select',
        filters: [{ column: 'id', type: 'eq', value: 'crud-filter-1' }],
        single: true
      });
      expect(fetchRes.data.name).toBe('UniqBudi Santoso M.Kom');
    });

    it('deletes matching records correctly', async () => {
      const delRes = await executeLocalQuery('students', {
        type: 'delete',
        filters: [{ column: 'id', type: 'eq', value: 'crud-filter-4' }]
      });
      expect(delRes.error).toBeNull();

      const fetchRes = await executeLocalQuery('students', {
        type: 'select',
        filters: [{ column: 'id', type: 'eq', value: 'crud-filter-4' }],
        maybeSingle: true
      });
      expect(fetchRes.data).toBeNull();
    });
  });

  describe('Upsert Conflicts Handling', () => {
    it('upserts on primary key conflict "id"', async () => {
      const initialItem = {
        id: 'upsert-item-id-1',
        title: 'Initial Title',
        duration: 30
      };
      await executeLocalQuery('tests', {
        type: 'upsert',
        data: initialItem,
        upsertOptions: { onConflict: 'id' }
      });

      const updatedItem = {
        id: 'upsert-item-id-1',
        title: 'Revised Title After Upsert',
        duration: 45
      };
      await executeLocalQuery('tests', {
        type: 'upsert',
        data: updatedItem,
        upsertOptions: { onConflict: 'id' }
      });

      const checkRes = await executeLocalQuery('tests', {
        type: 'select',
        filters: [{ column: 'id', type: 'eq', value: 'upsert-item-id-1' }]
      });
      expect(checkRes.data.length).toBe(1);
      expect(checkRes.data[0].title).toBe('Revised Title After Upsert');
      expect(checkRes.data[0].duration).toBe(45);
    });

    it('upserts on composite conflict "user_id,course_id"', async () => {
      const firstUpsert = {
        user_id: 'user-composite-1',
        course_id: 'course-composite-100',
        progress_percentage: 25,
        completed_subchapters: ['sub-01']
      };

      await executeLocalQuery('user_course_progress', {
        type: 'upsert',
        data: firstUpsert,
        upsertOptions: { onConflict: 'user_id,course_id' }
      });

      const secondUpsert = {
        user_id: 'user-composite-1',
        course_id: 'course-composite-100',
        progress_percentage: 75,
        completed_subchapters: ['sub-01', 'sub-02', 'sub-03']
      };

      await executeLocalQuery('user_course_progress', {
        type: 'upsert',
        data: secondUpsert,
        upsertOptions: { onConflict: 'user_id,course_id' }
      });

      const checkRes = await executeLocalQuery('user_course_progress', {
        type: 'select',
        filters: [
          { column: 'user_id', type: 'eq', value: 'user-composite-1' },
          { column: 'course_id', type: 'eq', value: 'course-composite-100' }
        ]
      });

      expect(checkRes.data.length).toBe(1);
      expect(checkRes.data[0].progress_percentage).toBe(75);
      expect(checkRes.data[0].completed_subchapters).toEqual(['sub-01', 'sub-02', 'sub-03']);
    });
  });

  describe('RPC Parity: calculate_irt & sync_course_progress_batch', () => {
    const testIrtId = 'test-irt-parity-suite';

    beforeAll(async () => {
      const irtTest = {
        id: testIrtId,
        title: 'IRT Parity Evaluation Test',
        raw_markdown: `# Q1 (PILGAN)
Nilai dari 2^3 adalah?
[[A]] 6
[[B]] 8
[[C]] 9
[[D]] 12
ANSWER: B
DISCUSSION:
2 pangkat 3 adalah 8.

# Q2 (PILGAN)
Hasil 10 / 2 adalah?
[[A]] 5
[[B]] 4
[[C]] 2
[[D]] 1
ANSWER: A
DISCUSSION:
10 dibagi 2 adalah 5.`,
        duration: 20,
        is_active: true
      };
      await executeLocalQuery('tests', { type: 'insert', data: irtTest });

      const attempts = [
        {
          id: 'att-irt-1',
          test_id: testIrtId,
          user_id: 'u1',
          status: 'finished',
          score: 100,
          responses: { '1': 'B', '2': 'A' }
        },
        {
          id: 'att-irt-2',
          test_id: testIrtId,
          user_id: 'u2',
          status: 'finished',
          score: 50,
          responses: { '1': 'B', '2': 'B' }
        },
        {
          id: 'att-irt-3',
          test_id: testIrtId,
          user_id: 'u3',
          status: 'finished',
          score: 50,
          responses: { '1': 'C', '2': 'A' }
        },
        {
          id: 'att-irt-4',
          test_id: testIrtId,
          user_id: 'u4',
          status: 'finished',
          score: 0,
          responses: { '1': 'D', '2': 'C' }
        }
      ];
      await executeLocalQuery('attempts', { type: 'insert', data: attempts });
    });

    it('calculates IRT metrics with correct p_score, d_score, and statuses', async () => {
      const res = await executeLocalRpc('calculate_irt', { p_test_id: testIrtId });
      expect(res.error).toBeNull();
      expect(Array.isArray(res.data)).toBe(true);
      expect(res.data.length).toBe(2);

      const q1 = res.data.find((q: any) => q.question_id === '1');
      expect(q1).toBeDefined();
      expect(q1.total_count).toBe(4);
      expect(q1.correct_count).toBe(2);
      expect(q1.p_score).toBe(0.5);
      expect(['excellent', 'good', 'marginal', 'poor']).toContain(q1.d_status);

      const q2 = res.data.find((q: any) => q.question_id === '2');
      expect(q2).toBeDefined();
      expect(q2.total_count).toBe(4);
      expect(q2.correct_count).toBe(2);
      expect(q2.p_score).toBe(0.5);
    });

    it('handles non-existent test in calculate_irt gracefully', async () => {
      const res = await executeLocalRpc('calculate_irt', { p_test_id: 'non-existent-test-id' });
      expect(res.error).toBeNull();
      expect(res.data).toEqual([]);
    });

    it('synchronizes batch course progress via sync_course_progress_batch', async () => {
      const batchItems = [
        {
          user_id: 'batch-u10',
          course_id: 'batch-c10',
          progress_percentage: 40,
          completed_subchapters: ['sub-a']
        },
        {
          user_id: 'batch-u20',
          course_id: 'batch-c10',
          progress_percentage: 80,
          completed_subchapters: ['sub-a', 'sub-b']
        }
      ];

      const rpcRes = await executeLocalRpc('sync_course_progress_batch', {
        p_payload: batchItems
      });

      expect(rpcRes.error).toBeNull();
      expect(rpcRes.data).toBe(2);

      const fetchProgress = await executeLocalQuery('user_course_progress', {
        type: 'select',
        filters: [{ column: 'course_id', type: 'eq', value: 'batch-c10' }]
      });

      expect(fetchProgress.data.length).toBe(2);
      const user10 = fetchProgress.data.find((p: any) => p.user_id === 'batch-u10');
      expect(user10).toBeDefined();
      expect(user10.progress_percentage).toBe(40);
    });

    it('returns 0 for empty payload in sync_course_progress_batch', async () => {
      const emptyRes = await executeLocalRpc('sync_course_progress_batch', {
        p_payload: []
      });
      expect(emptyRes.error).toBeNull();
      expect(emptyRes.data).toBe(0);
    });
  });
});

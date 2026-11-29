import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { NextRequest } from 'next/server';
import path from 'node:path';
import os from 'node:os';
import fs from 'node:fs';
import { POST, ALLOWED_TABLES, ALLOWED_RPCS } from '@/app/api/local-db/route';
import { signAdminSession } from '@/lib/adminSession';

describe('Local DB API Route RBAC & Validation Tests (/api/local-db)', () => {
  const tempDbPath = path.join(
    os.tmpdir(),
    `lexe-rbac-test-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.json`
  );
  let adminToken: string;

  beforeAll(() => {
    process.env.LOCAL_DB_PATH = tempDbPath;
    adminToken = signAdminSession({ role: 'admin' });
  });

  afterAll(() => {
    if (fs.existsSync(tempDbPath)) {
      try {
        fs.unlinkSync(tempDbPath);
      } catch {
        // ignore cleanup error
      }
    }
  });

  function createRequest(body: unknown, options?: { cookie?: string; authHeader?: string }): NextRequest {
    const headers = new Headers();
    headers.set('content-type', 'application/json');

    if (options?.cookie) {
      headers.set('cookie', options.cookie);
    }
    if (options?.authHeader) {
      headers.set('authorization', options.authHeader);
    }

    return new NextRequest('http://localhost:3000/api/local-db', {
      method: 'POST',
      headers,
      body: typeof body === 'string' ? body : JSON.stringify(body),
    });
  }

  describe('1. Request Schema & Table Validation', () => {
    it('rejects invalid JSON body with status 400', async () => {
      const req = new NextRequest('http://localhost:3000/api/local-db', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: 'invalid-json{{{',
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toContain('Invalid JSON request body');
    });

    it('rejects request with missing table field (non-RPC) with status 400', async () => {
      const req = createRequest({ query: { type: 'select' } });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Missing required field: table');
    });

    it('rejects unknown table names with status 400', async () => {
      const unknownTables = [
        'users',
        'secret_keys',
        'admin_credentials',
        'non_existent_table',
        '__proto__',
      ];

      for (const table of unknownTables) {
        const req = createRequest({
          table,
          query: { type: 'select' },
        });
        const res = await POST(req);
        const json = await res.json();

        expect(res.status).toBe(400);
        expect(json.data).toBeNull();
        expect(json.error).toBe(`Unknown or forbidden table: '${table}'`);
      }
    });

    it('verifies all ALLOWED_TABLES and ALLOWED_RPCS are exposed and defined', () => {
      expect(ALLOWED_TABLES.length).toBeGreaterThan(0);
      expect(ALLOWED_TABLES).toContain('students');
      expect(ALLOWED_TABLES).toContain('tests');
      expect(ALLOWED_TABLES).toContain('questions');
      expect(ALLOWED_TABLES).toContain('attempts');
      expect(ALLOWED_TABLES).toContain('courses');
      expect(ALLOWED_TABLES).toContain('user_course_progress');

      expect(ALLOWED_RPCS).toContain('calculate_irt');
      expect(ALLOWED_RPCS).toContain('sync_course_progress_batch');
    });
  });

  describe('2. Unauthenticated Admin Mutation Guards (Status 401)', () => {
    it('rejects unauthenticated mutations on tests table with status 401', async () => {
      const mutations = ['insert', 'update', 'delete'] as const;

      for (const mutationType of mutations) {
        const req = createRequest({
          table: 'tests',
          query: {
            type: mutationType,
            data: { title: 'Hacked Test' },
            filters: [{ type: 'eq', column: 'id', value: 'dummy' }],
          },
        });
        const res = await POST(req);
        const json = await res.json();

        expect(res.status).toBe(401);
        expect(json.data).toBeNull();
        expect(json.error).toBe('Unauthorized: Admin session required');
      }
    });

    it('rejects unauthenticated mutations on questions table with status 401', async () => {
      const req = createRequest({
        table: 'questions',
        query: {
          type: 'insert',
          data: { test_id: 'test-1', question_text: 'Unauthorized?' },
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Unauthorized: Admin session required');
    });

    it('rejects unauthenticated mutations on courses table with status 401', async () => {
      const req = createRequest({
        table: 'courses',
        query: {
          type: 'insert',
          data: { title: 'Malicious Course' },
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Unauthorized: Admin session required');
    });

    it('rejects unauthenticated attempts.delete with status 401', async () => {
      const req = createRequest({
        table: 'attempts',
        query: {
          type: 'delete',
          filters: [{ type: 'eq', column: 'id', value: 'att-1' }],
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Unauthorized: Admin session required');
    });

    it('rejects unauthenticated attempts.update with status 401', async () => {
      const req = createRequest({
        table: 'attempts',
        query: {
          type: 'update',
          data: { score: 100 },
          filters: [{ type: 'eq', column: 'id', value: 'att-1' }],
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Unauthorized: Admin session required');
    });

    it('rejects unauthenticated user_course_progress.delete with status 401', async () => {
      const req = createRequest({
        table: 'user_course_progress',
        query: {
          type: 'delete',
          filters: [{ type: 'eq', column: 'user_id', value: 'usr-1' }],
        },
      });
      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(401);
      expect(json.data).toBeNull();
      expect(json.error).toBe('Unauthorized: Admin session required');
    });

    it('rejects mutations with forged or expired admin_session cookie with status 401', async () => {
      const expiredToken = signAdminSession({ role: 'admin', expSeconds: -3600 });
      const reqExpired = createRequest(
        {
          table: 'tests',
          query: {
            type: 'insert',
            data: { title: 'Expired Session Test' },
          },
        },
        { cookie: `admin_session=${expiredToken}` }
      );

      const resExpired = await POST(reqExpired);
      expect(resExpired.status).toBe(401);

      const tamperedCookie = 'admin_session=eyJhbGciOiJIUzI1NiJ9.tampered.signature';
      const reqTampered = createRequest(
        {
          table: 'tests',
          query: {
            type: 'insert',
            data: { title: 'Tampered Session Test' },
          },
        },
        { cookie: tamperedCookie }
      );

      const resTampered = await POST(reqTampered);
      expect(resTampered.status).toBe(401);
    });
  });

  describe('3. Student Public Writes (Status 200)', () => {
    it('allows student public writes: attempts.insert with status 200 without admin session', async () => {
      const req = createRequest({
        table: 'attempts',
        query: {
          type: 'insert',
          data: {
            id: 'test-attempt-public-1',
            student_id: 'student-public-user',
            test_id: 'test-sample-1',
            score: 92,
            status: 'finished',
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
      expect(json.data.id).toBe('test-attempt-public-1');
      expect(json.data.score).toBe(92);
    });

    it('allows student public writes: user_course_progress.upsert with status 200 without admin session', async () => {
      const req = createRequest({
        table: 'user_course_progress',
        query: {
          type: 'upsert',
          data: {
            id: 'ucp-public-1',
            user_id: 'student-prog-1',
            course_id: 'course-sample-1',
            completed_materials: ['mat-1', 'mat-2'],
            progress_percent: 60,
          },
          upsertOptions: {
            onConflict: 'user_id,course_id',
          },
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
      expect(json.data.user_id).toBe('student-prog-1');
      expect(json.data.progress_percent).toBe(60);
    });
  });

  describe('4. Public Reads on Allowlisted Tables (Status 200)', () => {
    it('allows public select queries on all allowlisted tables with status 200', async () => {
      for (const table of ALLOWED_TABLES) {
        const req = createRequest({
          table,
          query: {
            type: 'select',
            limit: 5,
          },
        });

        const res = await POST(req);
        const json = await res.json();

        expect(res.status).toBe(200);
        expect(json.error).toBeNull();
        expect(Array.isArray(json.data)).toBe(true);
      }
    });

    it('allows public select with filter, count exact, and order with status 200', async () => {
      const req = createRequest({
        table: 'tests',
        query: {
          type: 'select',
          count: 'exact',
          filters: [{ type: 'neq', column: 'id', value: 'non-matching-id-xyz' }],
          order: { column: 'id', ascending: true },
          limit: 3,
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(typeof json.count).toBe('number');
      expect(Array.isArray(json.data)).toBe(true);
    });
  });

  describe('5. Authenticated Admin Mutations (Status 200)', () => {
    it('allows admin mutations with valid admin_session cookie (tests.insert)', async () => {
      const req = createRequest(
        {
          table: 'tests',
          query: {
            type: 'insert',
            data: {
              id: 'test-admin-created-1',
              title: 'Admin Created Test',
              description: 'Created with valid admin cookie',
              duration_minutes: 60,
            },
          },
        },
        { cookie: `admin_session=${adminToken}` }
      );

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
      expect(json.data.id).toBe('test-admin-created-1');
      expect(json.data.title).toBe('Admin Created Test');
    });

    it('allows admin mutations with valid Authorization Bearer header (questions.insert)', async () => {
      const req = createRequest(
        {
          table: 'questions',
          query: {
            type: 'insert',
            data: {
              id: 'q-admin-bearer-1',
              test_id: 'test-admin-created-1',
              question_text: 'Admin question via Bearer token',
            },
          },
        },
        { authHeader: `Bearer ${adminToken}` }
      );

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toBeDefined();
      expect(json.data.id).toBe('q-admin-bearer-1');
    });

    it('allows admin mutations: courses insert & update with status 200', async () => {
      // Insert course
      const insertReq = createRequest(
        {
          table: 'courses',
          query: {
            type: 'insert',
            data: {
              id: 'crs-admin-1',
              title: 'Original Admin Course',
            },
          },
        },
        { cookie: `admin_session=${adminToken}` }
      );

      const insertRes = await POST(insertReq);
      expect(insertRes.status).toBe(200);

      // Update course
      const updateReq = createRequest(
        {
          table: 'courses',
          query: {
            type: 'update',
            data: { title: 'Updated Admin Course' },
            filters: [{ type: 'eq', column: 'id', value: 'crs-admin-1' }],
          },
        },
        { cookie: `admin_session=${adminToken}` }
      );

      const updateRes = await POST(updateReq);
      const updateJson = await updateRes.json();

      expect(updateRes.status).toBe(200);
      expect(updateJson.error).toBeNull();
    });

    it('allows admin mutations: attempts.delete with status 200', async () => {
      const deleteReq = createRequest(
        {
          table: 'attempts',
          query: {
            type: 'delete',
            filters: [{ type: 'eq', column: 'id', value: 'test-attempt-public-1' }],
          },
        },
        { cookie: `admin_session=${adminToken}` }
      );

      const deleteRes = await POST(deleteReq);
      const deleteJson = await deleteRes.json();

      expect(deleteRes.status).toBe(200);
      expect(deleteJson.error).toBeNull();
    });
  });

  describe('6. RPC Calls (Status 200 & Validation)', () => {
    it('allows calculate_irt RPC call with status 200', async () => {
      const req = createRequest({
        type: 'rpc',
        rpc: 'calculate_irt',
        params: { p_test_id: 'non-existent-test' },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(Array.isArray(json.data)).toBe(true);
    });

    it('allows sync_course_progress_batch RPC call with status 200', async () => {
      const req = createRequest({
        type: 'rpc',
        fnName: 'sync_course_progress_batch',
        params: {
          p_payload: [
            {
              user_id: 'std-rpc-1',
              course_id: 'crs-rpc-1',
              progress_percent: 100,
            },
          ],
        },
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(200);
      expect(json.error).toBeNull();
      expect(json.data).toBe(1);
    });

    it('rejects unknown or forbidden RPC functions with status 400', async () => {
      const req = createRequest({
        type: 'rpc',
        rpc: 'drop_database',
        params: {},
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe("Unknown or forbidden RPC function: 'drop_database'");
    });

    it('rejects RPC request without function name with status 400', async () => {
      const req = createRequest({
        type: 'rpc',
      });

      const res = await POST(req);
      const json = await res.json();

      expect(res.status).toBe(400);
      expect(json.data).toBeNull();
      expect(json.error).toBe('RPC function name is required');
    });
  });
});

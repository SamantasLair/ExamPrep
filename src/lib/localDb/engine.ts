/* eslint-disable @typescript-eslint/no-explicit-any */
import fs from 'node:fs';
import path from 'node:path';
import { INITIAL_STUDENTS, INITIAL_TESTS, INITIAL_QUESTIONS, INITIAL_ATTEMPTS, INITIAL_ENROLLMENTS } from '../mockData';
import { INITIAL_COURSES } from '../coursesMockData';
import type { TestRow, Course, StudentRow } from '../types';
import { parseMarkdown } from '../parser';
import { isAnswerCorrect } from '../scoring';

export const TABLE_NAMES = [
  'students', 'tests', 'questions', 'attempts', 'courses', 'course_enrollments',
  'course_categories', 'course_chapters', 'course_subchapters', 'course_materials',
  'course_exercises', 'course_quizzes', 'user_course_progress'
] as const;

export interface LocalQueryFilter {
  type: 'eq' | 'neq' | 'in' | 'ilike' | 'gte' | 'lte' | 'contains';
  column: string;
  value: any;
}

export interface LocalQueryPayload {
  type?: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
  mutationType?: 'select' | 'insert' | 'update' | 'upsert' | 'delete';
  selectedColumns?: string;
  count?: 'exact';
  filters?: LocalQueryFilter[];
  order?: { column: string; ascending?: boolean };
  orderColumn?: string;
  orderAscending?: boolean;
  limit?: number;
  limitCount?: number;
  range?: { from: number; to: number };
  rangeFrom?: number;
  rangeTo?: number;
  single?: boolean;
  isSingle?: boolean;
  maybeSingle?: boolean;
  isMaybeSingle?: boolean;
  data?: any;
  mutationData?: any;
  upsertOptions?: { onConflict?: string };
}

function getDbPath(): string {
  return process.env.LOCAL_DB_PATH || path.join(process.cwd(), 'data', 'lexe-local.json');
}

function extractCourseEntities(courses: Course[]) {
  const categories: any[] = [], chapters: any[] = [], subchapters: any[] = [];
  const materials: any[] = [], exercises: any[] = [], quizzes: any[] = [];
  for (const c of courses) {
    for (const cat of c.categories || []) {
      const { chapters: catCh, ...catRest } = cat;
      categories.push({ ...catRest, course_id: c.id });
      for (const ch of catCh || []) {
        const { subchapters: chSub, ...chRest } = ch;
        chapters.push({ ...chRest, category_id: cat.id });
        for (const s of chSub || []) {
          const { materials: m = [], exercises: ex = [], quizzes: qz = [], ...sRest } = s;
          subchapters.push({ ...sRest, chapter_id: ch.id });
          m.forEach((it: any) => materials.push({ ...it, subchapter_id: s.id }));
          ex.forEach((it: any) => exercises.push({ ...it, subchapter_id: s.id }));
          qz.forEach((it: any) => quizzes.push({ ...it, subchapter_id: s.id }));
        }
      }
    }
  }
  return { categories, chapters, subchapters, materials, exercises, quizzes };
}

function getInitialDb(): Record<string, any[]> {
  const e = extractCourseEntities(INITIAL_COURSES);
  return {
    students: JSON.parse(JSON.stringify(INITIAL_STUDENTS)),
    tests: JSON.parse(JSON.stringify(INITIAL_TESTS)),
    questions: JSON.parse(JSON.stringify(INITIAL_QUESTIONS)),
    attempts: JSON.parse(JSON.stringify(INITIAL_ATTEMPTS)),
    courses: JSON.parse(JSON.stringify(INITIAL_COURSES)),
    course_enrollments: JSON.parse(JSON.stringify(INITIAL_ENROLLMENTS)),
    course_categories: e.categories, course_chapters: e.chapters,
    course_subchapters: e.subchapters, course_materials: e.materials,
    course_exercises: e.exercises, course_quizzes: e.quizzes,
    user_course_progress: []
  };
}

let writeMutex = Promise.resolve();
export function withWriteLock<T>(op: () => Promise<T> | T): Promise<T> {
  const next = writeMutex.then(() => op());
  writeMutex = next.then(() => {}, () => {});
  return next;
}

function atomicWriteJsonSync(filePath: string, data: any): void {
  const dir = path.dirname(filePath);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  const tmpPath = `${filePath}.tmp.${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const fd = fs.openSync(tmpPath, 'w');
  try {
    fs.writeFileSync(fd, JSON.stringify(data, null, 2), 'utf-8');
    fs.fsyncSync(fd);
  } finally {
    fs.closeSync(fd);
  }
  fs.renameSync(tmpPath, filePath);
}

export function loadDbSync(): Record<string, any[]> {
  const dbPath = getDbPath();
  if (!fs.existsSync(dbPath)) {
    const initial = getInitialDb();
    atomicWriteJsonSync(dbPath, initial);
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
    for (const t of TABLE_NAMES) if (!Array.isArray(parsed[t])) parsed[t] = [];
    return parsed;
  } catch {
    const initial = getInitialDb();
    atomicWriteJsonSync(dbPath, initial);
    return initial;
  }
}

function matchesFilter(row: any, { type, column, value }: LocalQueryFilter): boolean {
  const val = row[column];
  if (type === 'eq') return String(val) === String(value);
  if (type === 'neq') return String(val) !== String(value);
  if (type === 'in') return (Array.isArray(value) ? value : [value]).map(String).includes(String(val));
  if (type === 'ilike') return String(val || '').toLowerCase().includes(String(value || '').replace(/%/g, '').toLowerCase());
  if (type === 'gte') return val >= value;
  if (type === 'lte') return val <= value;
  if (type === 'contains') {
    let p = val;
    if (typeof p === 'string') { try { p = JSON.parse(p); } catch {} }
    if (!p || typeof p !== 'object') return false;
    if (Array.isArray(value)) return Array.isArray(p) && value.some(v => p.some((r: any) => String(r).toLowerCase() === String(v).toLowerCase()));
    return Object.keys(value).every(k => {
      const req = value[k], cur = p[k];
      if (!cur) return false;
      if (Array.isArray(req) && Array.isArray(cur)) return req.some(it => cur.some((c: any) => String(c).trim().toLowerCase() === String(it).trim().toLowerCase()));
      if (Array.isArray(cur)) return cur.some((c: any) => String(c).trim().toLowerCase() === String(req).trim().toLowerCase());
      if (Array.isArray(req)) return req.some(it => String(it).trim().toLowerCase() === String(cur).trim().toLowerCase());
      return String(cur).trim().toLowerCase() === String(req).trim().toLowerCase();
    });
  }
  return true;
}

export async function executeLocalQuery(table: string, query: LocalQueryPayload = {}): Promise<{ data: any; error: any; count?: number }> {
  const mutation = query.type || query.mutationType || 'select';

  if (mutation === 'select') {
    const db = loadDbSync();
    let rows = [...((db[table] || []) as any[])];
    for (const f of query.filters || []) rows = rows.filter(r => matchesFilter(r, f));
    const totalCount = rows.length;

    const col = query.order?.column || query.orderColumn;
    if (col) {
      const asc = query.order?.ascending ?? query.orderAscending ?? true;
      rows.sort((a, b) => (a[col] === b[col] ? 0 : a[col] == null ? 1 : b[col] == null ? -1 : asc ? (a[col] > b[col] ? 1 : -1) : (a[col] < b[col] ? 1 : -1)));
    }

    const from = query.range?.from ?? query.rangeFrom, to = query.range?.to ?? query.rangeTo;
    const limit = query.limit ?? query.limitCount;
    if (from !== undefined && to !== undefined) rows = rows.slice(from, to + 1);
    else if (limit !== undefined && limit !== null) rows = rows.slice(0, limit);

    const sel = query.selectedColumns || '*';
    if (table === 'attempts') {
      const tests = (db.tests || []) as TestRow[];
      rows = rows.map(att => ({ ...att, tests: tests.find(item => item.id === att.test_id) ? (sel.includes('tests(title)') ? { title: tests.find(item => item.id === att.test_id)?.title } : tests.find(item => item.id === att.test_id)) : null }));
    } else if (table === 'course_enrollments') {
      const courses = (db.courses || []) as Course[], students = (db.students || []) as StudentRow[];
      rows = rows.map(en => ({ ...en, course: courses.find(item => item.id === en.course_id) || null, courses: courses.find(item => item.id === en.course_id) || null, student: students.find(item => item.id === en.user_id) || null, students: students.find(item => item.id === en.user_id) || null }));
    } else if (table === 'courses' && (sel.includes('course_categories') || sel.includes('categories'))) {
      const cats = db.course_categories || [], chs = db.course_chapters || [], subs = db.course_subchapters || [];
      const mats = db.course_materials || [], exs = db.course_exercises || [], qzs = db.course_quizzes || [];
      rows = rows.map(course => {
        if (course.categories?.length) return course;
        const categories = cats.filter((c: any) => c.course_id === course.id)
          .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
          .map((c: any) => ({
            ...c,
            chapters: chs.filter((ch: any) => ch.category_id === c.id)
              .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
              .map((ch: any) => ({
                ...ch,
                subchapters: subs.filter((s: any) => s.chapter_id === ch.id)
                  .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                  .map((s: any) => ({
                    ...s,
                    materials: mats.filter((m: any) => m.subchapter_id === s.id),
                    exercises: exs.filter((e: any) => e.subchapter_id === s.id),
                    quizzes: qzs.filter((q: any) => q.subchapter_id === s.id)
                  }))
              }))
          }));
        return { ...course, categories };
      });
    }

    if (query.single || query.isSingle) return rows.length === 0 ? { data: null, error: { message: 'Row not found' }, count: 0 } : { data: rows[0], error: null, count: 1 };
    if (query.maybeSingle || query.isMaybeSingle) return { data: rows[0] || null, error: null, count: rows.length };
    return { data: rows, error: null, count: query.count === 'exact' ? totalCount : undefined };
  }

  return withWriteLock(() => {
    const db = loadDbSync(), current = (db[table] || []) as any[], pData = query.data ?? query.mutationData, filters = query.filters || [], now = new Date().toISOString();

    if (mutation === 'insert') {
      const rows = Array.isArray(pData) ? pData : [pData];
      const inserted = rows.map((r, i) => ({ id: r.id || `${table.slice(0, 3)}-${Date.now()}-${i}`, created_at: r.created_at || now, ...r }));
      const updated = [...current];
      for (const item of inserted) {
        const idx = updated.findIndex(r => item.id !== undefined && r.id === item.id);
        if (idx >= 0) updated[idx] = { ...updated[idx], ...item };
        else updated.unshift(item);
      }
      db[table] = updated;
      atomicWriteJsonSync(getDbPath(), db);
      return { data: (query.single || query.isSingle) ? inserted[0] : (Array.isArray(pData) ? inserted : inserted[0]), error: null };
    }

    if (mutation === 'upsert') {
      const rows = Array.isArray(pData) ? pData : [pData];
      const conflictCols = query.upsertOptions?.onConflict ? query.upsertOptions.onConflict.split(',').map(c => c.trim()) : null;
      const updated = [...current];
      for (const item of rows) {
        const idx = updated.findIndex(r => conflictCols ? conflictCols.every(c => r[c] !== undefined && r[c] === item[c]) : item.id !== undefined && r.id === item.id);
        if (idx >= 0) updated[idx] = { ...updated[idx], ...item };
        else updated.unshift({ id: item.id || `${table.slice(0, 3)}-${Date.now()}`, created_at: item.created_at || now, ...item });
      }
      db[table] = updated;
      atomicWriteJsonSync(getDbPath(), db);
      return { data: Array.isArray(pData) ? rows : rows[0], error: null };
    }

    if (mutation === 'update') {
      db[table] = current.map(row => (!filters.length || filters.every(f => matchesFilter(row, f))) ? { ...row, ...pData } : row);
      atomicWriteJsonSync(getDbPath(), db);
      return { data: pData, error: null };
    }

    if (mutation === 'delete') {
      db[table] = current.filter(row => !filters.every(f => matchesFilter(row, f)));
      atomicWriteJsonSync(getDbPath(), db);
      return { data: null, error: null };
    }

    return { data: null, error: { message: `Unknown mutation type: ${mutation}` } };
  });
}

export async function executeLocalRpc(fnName: string, params?: Record<string, any>): Promise<{ data: any; error: any }> {
  if (fnName === 'calculate_irt') {
    const testId = params?.p_test_id || params?.test_id_param;
    const db = loadDbSync();
    const targetTest = ((db.tests || []) as TestRow[]).find(t => t.id === testId);
    if (!targetTest) return { data: [], error: null };

    const questions = parseMarkdown(targetTest.raw_markdown);
    const finished = ((db.attempts || []) as any[]).filter(a => a.test_id === testId && a.status === 'finished');
    if (finished.length === 0) return { data: [], error: null };

    const sorted = [...finished].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    const N = sorted.length, nU = Math.max(1, Math.round(N * 0.27)), nL = nU;
    const upper = sorted.slice(0, nU), lower = sorted.slice(Math.max(0, N - nL));

    const irtResults = questions.map(q => {
      const qId = String(q.id);
      const reached = finished.filter(a => a.responses && a.responses[qId] !== undefined);
      const nReached = reached.length;
      const correct = reached.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length;
      const pScore = nReached > 0 ? Number((correct / nReached).toFixed(2)) : 0;
      const pU = upper.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length / nU;
      const pL = lower.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length / nL;
      const dScore = Number((pU - pL).toFixed(2));
      const dStatus = dScore >= 0.4 ? 'excellent' : dScore >= 0.3 ? 'good' : dScore >= 0.2 ? 'marginal' : 'poor';
      return { question_id: qId, p_score: pScore, d_score: dScore, d_status: dStatus, correct_count: correct, total_count: nReached };
    });
    return { data: irtResults, error: null };
  }

  if (fnName === 'sync_course_progress_batch') {
    const payload = params?.p_payload;
    if (!Array.isArray(payload) || payload.length === 0) return { data: 0, error: null };
    const res = await executeLocalQuery('user_course_progress', { type: 'upsert', data: payload, upsertOptions: { onConflict: 'user_id,course_id' } });
    return res.error ? { data: null, error: res.error } : { data: payload.length, error: null };
  }

  return { data: null, error: { message: `RPC ${fnName} not implemented in localDb` } };
}

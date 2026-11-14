/* eslint-disable @typescript-eslint/no-explicit-any */
import {
  INITIAL_STUDENTS,
  INITIAL_TESTS,
  INITIAL_QUESTIONS,
  INITIAL_ATTEMPTS,
  INITIAL_ENROLLMENTS,
  type MockAttemptRecord
} from './mockData';
import { INITIAL_COURSES } from './coursesMockData';
import type { StudentRow, TestRow, Course } from './types';
import { parseMarkdown } from './parser';
import { isAnswerCorrect } from './scoring';

export const STORAGE_KEYS = {
  students: 'exaprep_mock_students',
  tests: 'exaprep_mock_tests',
  questions: 'exaprep_mock_questions',
  attempts: 'exaprep_mock_attempts',
  courses: 'exaprep_mock_courses',
  course_enrollments: 'exaprep_mock_enrollments',
  course_categories: 'exaprep_mock_categories',
  course_chapters: 'exaprep_mock_chapters',
  course_subchapters: 'exaprep_mock_subchapters',
  course_materials: 'exaprep_mock_materials',
  course_exercises: 'exaprep_mock_exercises',
  course_quizzes: 'exaprep_mock_quizzes',
  user_course_progress: 'exaprep_mock_user_course_progress',
  seeded: 'exaprep_mock_seeded_v10'
};

// Flattened initial course sub-entities for relational tables
function extractCourseEntities(courses: Course[]) {
  const categories: any[] = [];
  const chapters: any[] = [];
  const subchapters: any[] = [];
  const materials: any[] = [];
  const exercises: any[] = [];
  const quizzes: any[] = [];

  for (const course of courses) {
    for (const cat of course.categories || []) {
      const { chapters: catChapters, ...catRest } = cat;
      categories.push({ ...catRest, course_id: course.id });
      for (const chap of catChapters || []) {
        const { subchapters: chapSub, ...chapRest } = chap;
        chapters.push({ ...chapRest, category_id: cat.id });
        for (const sub of chapSub || []) {
          const { materials: subMat, exercises: subEx, quizzes: subQuiz, ...subRest } = sub;
          subchapters.push({ ...subRest, chapter_id: chap.id });
          for (const mat of subMat || []) {
            materials.push({ ...mat, subchapter_id: sub.id });
          }
          for (const ex of subEx || []) {
            exercises.push({ ...ex, subchapter_id: sub.id });
          }
          for (const qz of subQuiz || []) {
            quizzes.push({ ...qz, subchapter_id: sub.id });
          }
        }
      }
    }
  }

  return { categories, chapters, subchapters, materials, exercises, quizzes };
}

const initialEntities = extractCourseEntities(INITIAL_COURSES);

// In-memory fallback for SSR / non-browser environments
const memoryStore: Record<string, any[]> = {
  students: [...INITIAL_STUDENTS],
  tests: [...INITIAL_TESTS],
  questions: [...INITIAL_QUESTIONS],
  attempts: [...INITIAL_ATTEMPTS],
  courses: [...INITIAL_COURSES],
  course_enrollments: [...INITIAL_ENROLLMENTS],
  course_categories: [...initialEntities.categories],
  course_chapters: [...initialEntities.chapters],
  course_subchapters: [...initialEntities.subchapters],
  course_materials: [...initialEntities.materials],
  course_exercises: [...initialEntities.exercises],
  course_quizzes: [...initialEntities.quizzes]
};

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function seedMockStorageIfEmpty(forceReset = false) {
  if (!isBrowser()) return;
  const alreadySeeded = localStorage.getItem(STORAGE_KEYS.seeded);
  if (!alreadySeeded || forceReset) {
    // Purge legacy mock keys if seeded version is outdated
    const keysToPurge: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('exaprep_mock_seeded_') && k !== STORAGE_KEYS.seeded) {
        keysToPurge.push(k);
      }
    }
    keysToPurge.forEach((k) => localStorage.removeItem(k));

    localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(INITIAL_STUDENTS));
    localStorage.setItem(STORAGE_KEYS.tests, JSON.stringify(INITIAL_TESTS));
    localStorage.setItem(STORAGE_KEYS.questions, JSON.stringify(INITIAL_QUESTIONS));
    localStorage.setItem(STORAGE_KEYS.attempts, JSON.stringify(INITIAL_ATTEMPTS));
    localStorage.setItem(STORAGE_KEYS.courses, JSON.stringify(INITIAL_COURSES));
    localStorage.setItem(STORAGE_KEYS.course_enrollments, JSON.stringify(INITIAL_ENROLLMENTS));
    localStorage.setItem(STORAGE_KEYS.course_categories, JSON.stringify(initialEntities.categories));
    localStorage.setItem(STORAGE_KEYS.course_chapters, JSON.stringify(initialEntities.chapters));
    localStorage.setItem(STORAGE_KEYS.course_subchapters, JSON.stringify(initialEntities.subchapters));
    localStorage.setItem(STORAGE_KEYS.course_materials, JSON.stringify(initialEntities.materials));
    localStorage.setItem(STORAGE_KEYS.course_exercises, JSON.stringify(initialEntities.exercises));
    localStorage.setItem(STORAGE_KEYS.course_quizzes, JSON.stringify(initialEntities.quizzes));
    localStorage.setItem(STORAGE_KEYS.seeded, 'true');
  }
}

function getTableData<T>(table: string): T[] {
  if (!isBrowser()) {
    return (memoryStore[table] || []) as T[];
  }
  seedMockStorageIfEmpty();
  const key = STORAGE_KEYS[table as keyof typeof STORAGE_KEYS];
  if (!key) return [];
  const stored = localStorage.getItem(key);
  if (!stored) return [];
  try {
    return JSON.parse(stored) as T[];
  } catch {
    return [];
  }
}

function setTableData<T>(table: string, data: T[]): void {
  if (!isBrowser()) {
    memoryStore[table] = data;
    return;
  }
  const key = STORAGE_KEYS[table as keyof typeof STORAGE_KEYS];
  if (key) {
    localStorage.setItem(key, JSON.stringify(data));
  }
}

export function resetMockData() {
  if (!isBrowser()) {
    memoryStore.students = JSON.parse(JSON.stringify(INITIAL_STUDENTS));
    memoryStore.tests = JSON.parse(JSON.stringify(INITIAL_TESTS));
    memoryStore.questions = JSON.parse(JSON.stringify(INITIAL_QUESTIONS));
    memoryStore.attempts = JSON.parse(JSON.stringify(INITIAL_ATTEMPTS));
    memoryStore.courses = JSON.parse(JSON.stringify(INITIAL_COURSES));
    memoryStore.course_enrollments = JSON.parse(JSON.stringify(INITIAL_ENROLLMENTS));
    memoryStore.course_categories = JSON.parse(JSON.stringify(initialEntities.categories));
    memoryStore.course_chapters = JSON.parse(JSON.stringify(initialEntities.chapters));
    memoryStore.course_subchapters = JSON.parse(JSON.stringify(initialEntities.subchapters));
    memoryStore.course_materials = JSON.parse(JSON.stringify(initialEntities.materials));
    memoryStore.course_exercises = JSON.parse(JSON.stringify(initialEntities.exercises));
    memoryStore.course_quizzes = JSON.parse(JSON.stringify(initialEntities.quizzes));
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.user_course_progress);
  seedMockStorageIfEmpty(true);
}


class MockQueryBuilder {
  private table: string;
  private selectedColumns = '*';
  private countOption?: 'exact';
  private filters: ((row: any) => boolean)[] = [];
  private orderColumn?: string;
  private orderAscending = true;
  private limitCount: number | null = null;
  private rangeFrom: number | null = null;
  private rangeTo: number | null = null;
  private isSingle = false;
  private isMaybeSingle = false;

  private mutationType: 'select' | 'insert' | 'upsert' | 'update' | 'delete' = 'select';
  private mutationData: any = null;

  constructor(table: string) {
    this.table = table;
  }

  select(columns = '*', options?: { count?: 'exact' }) {
    this.selectedColumns = columns;
    if (options?.count) this.countOption = options.count;
    return this;
  }

  eq(column: string, value: any) {
    this.filters.push(row => String(row[column]) === String(value));
    return this;
  }

  neq(column: string, value: any) {
    this.filters.push(row => String(row[column]) !== String(value));
    return this;
  }

  gte(column: string, value: any) {
    this.filters.push(row => row[column] >= value);
    return this;
  }

  lte(column: string, value: any) {
    this.filters.push(row => row[column] <= value);
    return this;
  }

  ilike(column: string, pattern: string) {
    const cleanPattern = pattern.replace(/%/g, '').toLowerCase();
    this.filters.push(row => {
      const val = String(row[column] || '').toLowerCase();
      return val.includes(cleanPattern);
    });
    return this;
  }

  in(column: string, values: any[]) {
    const stringValues = (Array.isArray(values) ? values : [values]).map(v => String(v));
    this.filters.push(row => stringValues.includes(String(row[column])));
    return this;
  }

  contains(column: string, value: any) {
    this.filters.push(row => {
      let rowVal = row[column];
      if (typeof rowVal === 'string') {
        try {
          rowVal = JSON.parse(rowVal);
        } catch {
          // ignore
        }
      }
      if (!rowVal || typeof rowVal !== 'object') return false;
      if (Array.isArray(value)) {
        if (!Array.isArray(rowVal)) return false;
        return value.some(val => rowVal.some(r => String(r).toLowerCase() === String(val).toLowerCase()));
      }
      for (const k of Object.keys(value)) {
        const requiredVal = value[k];
        const currentVal = rowVal[k];
        if (!currentVal) return false;
        if (Array.isArray(requiredVal) && Array.isArray(currentVal)) {
          const hasMatch = requiredVal.some(item =>
            currentVal.some(c => String(c).trim().toLowerCase() === String(item).trim().toLowerCase())
          );
          if (!hasMatch) return false;
        } else if (Array.isArray(currentVal)) {
          const hasMatch = currentVal.some(c => String(c).trim().toLowerCase() === String(requiredVal).trim().toLowerCase());
          if (!hasMatch) return false;
        } else if (Array.isArray(requiredVal)) {
          const hasMatch = requiredVal.some(item => String(item).trim().toLowerCase() === String(currentVal).trim().toLowerCase());
          if (!hasMatch) return false;
        } else {
          if (String(currentVal).trim().toLowerCase() !== String(requiredVal).trim().toLowerCase()) {
            return false;
          }
        }
      }
      return true;
    });
    return this;
  }

  order(column: string, options?: { ascending?: boolean }) {
    this.orderColumn = column;
    this.orderAscending = options?.ascending !== false;
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  range(from: number, to: number) {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }

  single() {
    this.isSingle = true;
    return this;
  }

  maybeSingle() {
    this.isMaybeSingle = true;
    return this;
  }


  insert(data: any | any[]) {
    this.mutationType = 'insert';
    this.mutationData = data;
    return this;
  }

  private upsertOptions?: { onConflict?: string };

  upsert(data: any | any[], options?: { onConflict?: string }) {
    this.mutationType = 'upsert';
    this.mutationData = data;
    this.upsertOptions = options;
    return this;
  }

  update(fields: Record<string, any>) {
    this.mutationType = 'update';
    this.mutationData = fields;
    return this;
  }

  delete() {
    this.mutationType = 'delete';
    return this;
  }

  private execute() {
    if (this.mutationType === 'insert') {
      const rows = Array.isArray(this.mutationData) ? this.mutationData : [this.mutationData];
      const current = getTableData<any>(this.table);
      const now = new Date().toISOString();

      const insertedRows = rows.map((r, idx) => ({
        id: r.id || `${this.table.slice(0, 3)}-${Date.now()}-${idx}`,
        created_at: r.created_at || now,
        ...r
      }));

      // In real database tables, primary keys are unique. Replace existing if match by id, otherwise prepend.
      const result = [...current];
      for (const item of insertedRows) {
        const existingIdx = result.findIndex(r => item.id !== undefined && r.id === item.id);
        if (existingIdx >= 0) {
          result[existingIdx] = { ...result[existingIdx], ...item };
        } else {
          result.unshift(item);
        }
      }
      setTableData(this.table, result);

      return {
        data: this.isSingle ? insertedRows[0] : (Array.isArray(this.mutationData) ? insertedRows : insertedRows[0]),
        error: null
      };
    }

    if (this.mutationType === 'upsert') {
      const rows = Array.isArray(this.mutationData) ? this.mutationData : [this.mutationData];
      const current = getTableData<any>(this.table);
      const now = new Date().toISOString();

      const conflictCols = this.upsertOptions?.onConflict
        ? this.upsertOptions.onConflict.split(',').map(c => c.trim())
        : null;

      const result = [...current];
      for (const item of rows) {
        const existingIdx = result.findIndex(r => {
          if (conflictCols && conflictCols.length > 0) {
            return conflictCols.every(col => r[col] !== undefined && r[col] === item[col]);
          }
          return item.id !== undefined && r.id === item.id;
        });

        if (existingIdx >= 0) {
          result[existingIdx] = { ...result[existingIdx], ...item };
        } else {
          result.unshift({
            id: item.id || `${this.table.slice(0, 3)}-${Date.now()}`,
            created_at: item.created_at || now,
            ...item
          });
        }
      }

      setTableData(this.table, result);
      return { data: Array.isArray(this.mutationData) ? rows : rows[0], error: null };
    }

    if (this.mutationType === 'update') {
      const current = getTableData<any>(this.table);
      const updated = current.map(row => {
        const match = this.filters.every(fn => fn(row));
        return match ? { ...row, ...this.mutationData } : row;
      });
      setTableData(this.table, updated);
      return { data: this.mutationData, error: null };
    }

    if (this.mutationType === 'delete') {
      const current = getTableData<any>(this.table);
      const kept = current.filter(row => !this.filters.every(fn => fn(row)));
      setTableData(this.table, kept);
      return { data: null, error: null };
    }

    // Default: SELECT
    let rows = [...getTableData<any>(this.table)];

    // Filter
    for (const filterFn of this.filters) {
      rows = rows.filter(filterFn);
    }

    const totalCount = rows.length;

    // Sort
    if (this.orderColumn) {
      const col = this.orderColumn;
      const asc = this.orderAscending;
      rows.sort((a, b) => {
        const valA = a[col];
        const valB = b[col];
        if (valA === valB) return 0;
        if (valA === undefined || valA === null) return 1;
        if (valB === undefined || valB === null) return -1;
        if (asc) {
          return valA > valB ? 1 : -1;
        } else {
          return valA < valB ? 1 : -1;
        }
      });
    }

    // Range / limit
    if (this.rangeFrom !== null && this.rangeTo !== null) {
      rows = rows.slice(this.rangeFrom, this.rangeTo + 1);
    } else if (this.limitCount !== null) {
      rows = rows.slice(0, this.limitCount);
    }

    // Resolve joined relations (e.g. tests(*), tests(title), courses(*), students(*))
    if (this.table === 'attempts') {
      const tests = getTableData<TestRow>('tests');
      rows = rows.map(att => {
        const matchingTest = tests.find(t => t.id === att.test_id);
        return {
          ...att,
          tests: matchingTest ? (this.selectedColumns.includes('tests(title)') ? { title: matchingTest.title } : matchingTest) : null
        };
      });
    } else if (this.table === 'course_enrollments') {
      const courses = getTableData<Course>('courses');
      const students = getTableData<StudentRow>('students');
      rows = rows.map(enroll => {
        const matchingCourse = courses.find(c => c.id === enroll.course_id);
        const matchingStudent = students.find(s => s.id === enroll.user_id);
        return {
          ...enroll,
          course: matchingCourse || null,
          courses: matchingCourse || null,
          student: matchingStudent || null,
          students: matchingStudent || null
        };
      });
    } else if (this.table === 'courses') {
      if (this.selectedColumns.includes('course_categories') || this.selectedColumns.includes('categories')) {
        const allCategories = getTableData<any>('course_categories');
        const allChapters = getTableData<any>('course_chapters');
        const allSubchapters = getTableData<any>('course_subchapters');
        const allMaterials = getTableData<any>('course_materials');
        const allExercises = getTableData<any>('course_exercises');
        const allQuizzes = getTableData<any>('course_quizzes');

        rows = rows.map(course => {
          if (course.categories && course.categories.length > 0) return course;
          const courseCategories = allCategories
            .filter((cat: any) => cat.course_id === course.id)
            .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
            .map((cat: any) => {
              const chapters = allChapters
                .filter((ch: any) => ch.category_id === cat.id)
                .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                .map((ch: any) => {
                  const subchapters = allSubchapters
                    .filter((sub: any) => sub.chapter_id === ch.id)
                    .sort((a: any, b: any) => (a.order_index ?? 0) - (b.order_index ?? 0))
                    .map((sub: any) => ({
                      ...sub,
                      materials: allMaterials.filter((m: any) => m.subchapter_id === sub.id),
                      exercises: allExercises.filter((e: any) => e.subchapter_id === sub.id),
                      quizzes: allQuizzes.filter((q: any) => q.subchapter_id === sub.id)
                    }));
                  return { ...ch, subchapters };
                });
              return { ...cat, chapters };
            });
          return { ...course, categories: courseCategories };
        });
      }
    }


    // Single / maybeSingle check
    if (this.isSingle) {
      if (rows.length === 0) {
        return { data: null, error: { message: 'Row not found in mock store' }, count: 0 };
      }
      return { data: rows[0], error: null, count: 1 };
    }

    if (this.isMaybeSingle) {
      return { data: rows.length > 0 ? rows[0] : null, error: null, count: rows.length };
    }


    return {
      data: rows,
      error: null,
      count: this.countOption === 'exact' ? totalCount : undefined
    };
  }

  // Thenable for await support
  then(onfulfilled?: (value: any) => any, onrejected?: (reason: any) => any) {
    try {
      const result = this.execute();
      return Promise.resolve(result).then(onfulfilled, onrejected);
    } catch (err) {
      return Promise.reject(err).then(onfulfilled, onrejected);
    }
  }
}

export const mockSupabaseClient = {
  from(table: string) {
    return new MockQueryBuilder(table);
  },

  async rpc(fnName: string, params?: Record<string, any>) {
    if (fnName === 'calculate_irt') {
      const testId = params?.p_test_id || params?.test_id_param;
      const tests = getTableData<TestRow>('tests');
      const attempts = getTableData<MockAttemptRecord>('attempts');

      const targetTest = tests.find(t => t.id === testId);
      if (!targetTest) {
        return { data: [], error: null };
      }

      const questions = parseMarkdown(targetTest.raw_markdown);
      const finishedAttempts = attempts.filter(a => a.test_id === testId && a.status === 'finished');

      if (finishedAttempts.length === 0) {
        return { data: [], error: null };
      }

      const sortedAttempts = [...finishedAttempts].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
      const N = sortedAttempts.length;
      const nU = Math.max(1, Math.round(N * 0.27));
      const nL = nU;

      const upperAttempts = sortedAttempts.slice(0, nU);
      const lowerAttempts = sortedAttempts.slice(Math.max(0, N - nL));

      const irtResults = questions.map(q => {
        const qId = String(q.id);
        const reachedAttempts = finishedAttempts.filter(a => a.responses && a.responses[qId] !== undefined);
        const nReached = reachedAttempts.length;
        const correct = reachedAttempts.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length;
        const pScore = nReached > 0 ? Number((correct / nReached).toFixed(2)) : 0;

        const correctU = upperAttempts.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length;
        const correctL = lowerAttempts.filter(a => a.responses && isAnswerCorrect(q, a.responses[qId])).length;

        const pU = correctU / nU;
        const pL = correctL / nL;
        const dScore = Number((pU - pL).toFixed(2));

        let dStatus: 'excellent' | 'good' | 'marginal' | 'poor' = 'poor';
        if (dScore >= 0.4) dStatus = 'excellent';
        else if (dScore >= 0.3) dStatus = 'good';
        else if (dScore >= 0.2) dStatus = 'marginal';

        return {
          question_id: qId,
          p_score: pScore,
          d_score: dScore,
          d_status: dStatus,
          correct_count: correct,
          total_count: nReached
        };
      });

      return { data: irtResults, error: null };
    }

    return { data: null, error: { message: `RPC ${fnName} not implemented in mock` } };
  }
};

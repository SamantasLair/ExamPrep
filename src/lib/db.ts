import Dexie, { type EntityTable, type Table } from 'dexie';
import type { QuestionRow } from './types';

export interface ExamSessionCache {
  examId: string;
  studentId?: string;
  answers: Record<string, string>;
  tipsUsed?: Record<string, number[]>;
  timeLeft?: number;
  startedAt: number;
  targetEndTime: number;
  updatedAt: number;
}

export interface AnswersQueueItem {
  id?: number;
  examId: string;
  questionId: string;
  answer: string;
  timestamp: number;
  synced: number; // 0 = false, 1 = true
}

export interface ScratchpadItem {
  examId: string;
  content: string;
  updatedAt: number;
}

export interface FlaggedItem {
  examId: string;
  flags: Record<string, boolean>;
  updatedAt: number;
}

export interface TestOfflineCache {
  id: string;
  title: string;
  duration_minutes: number;
  passing_grade: number;
  raw_markdown: string;
  cachedAt: number;
}

export interface OfflineAttemptSubmissionPayload {
  responses?: Record<string, string>;
  student_id?: string | null;
  score?: number | null;
  [key: string]: unknown;
}

export interface OfflineAttemptSubmission {
  id?: number;
  examId: string;
  studentId: string | null;
  payload: OfflineAttemptSubmissionPayload;
  status: 'pending' | 'synced' | 'failed';
  attempts: number;
  createdAt: number;
  syncedAt?: number;
  errorMessage?: string;
}

export type ProgressDeltaEntityType =
  | 'MATERIAL_READ'
  | 'MATERIAL_UNREAD'
  | 'EXERCISE_ANSWER'
  | 'EXERCISE_SUBMITTED'
  | 'QUIZ_SUBMIT'
  | 'material_read'
  | 'material_unread'
  | 'exercise_answer'
  | 'exercise_submitted'
  | 'quiz_submit';

export interface ProgressDeltaItem {
  id?: number;
  courseId: string;
  userId: string;
  entityType?: ProgressDeltaEntityType;
  type?: ProgressDeltaEntityType;
  entityId: string;
  payload: unknown;
  timestamp: number;
  synced: number;
  retryCount: number;
}


export interface CourseProgressRecord {
  id: string;
  courseId: string;
  userId: string;
  completedMaterials: string[];
  exerciseScores: Record<string, number>;
  quizScores: Record<string, number>;
  overallProgress: number;
  updatedAt: number;
}

export interface CourseEnrollmentRecord {
  id: string;
  userId: string;
  courseId: string;
  status: 'active' | 'completed' | 'suspended';
  policy: 'mandatory' | 'elective';
  assignedAt: string;
  dueDate?: string | null;
  completedAt?: string | null;
  progressPct: number;
  courseTitle?: string;
}

export interface CourseCacheRecord {
  id: string;
  slug?: string;
  level?: string;
  [key: string]: unknown;
}

class ExamPreparerDatabase extends Dexie {
  sessions!: EntityTable<ExamSessionCache, 'examId'>;
  answersQueue!: EntityTable<AnswersQueueItem, 'id'>;
  scratchpads!: EntityTable<ScratchpadItem, 'examId'>;
  flagged!: EntityTable<FlaggedItem, 'examId'>;
  testsCache!: EntityTable<TestOfflineCache, 'id'>;
  offlineSubmissions!: EntityTable<OfflineAttemptSubmission, 'id'>;
  courseProgress!: Table<CourseProgressRecord, string>;
  progressDeltas!: Table<ProgressDeltaItem, number>;
  courseEnrollments!: Table<CourseEnrollmentRecord, string>;
  coursesCache!: Table<CourseCacheRecord, string>;
  questions!: Table<QuestionRow, string>;

  constructor() {
    super('ExamPreparerDB');
    this.version(1).stores({
      sessions: 'examId, updatedAt',
      answersQueue: '++id, [examId+synced], examId, questionId, timestamp, synced',
      scratchpads: 'examId, updatedAt',
      flagged: 'examId, updatedAt',
      testsCache: 'id, cachedAt',
      offlineSubmissions: '++id, examId, status, createdAt'
    });
    this.version(2).stores({
      courseProgress: 'id, [courseId+userId], courseId, userId, updatedAt',
      progressDeltas: '++id, [courseId+synced], [userId+synced], courseId, userId, entityType, timestamp, synced'
    });
    this.version(3).stores({
      courseEnrollments: 'id, userId, courseId, [userId+courseId], status, policy',
      coursesCache: 'id, slug, level'
    });
    this.version(4).stores({
      questions: 'id, type',
    });
  }
}

export const db = new ExamPreparerDatabase();

export async function saveCourseProgressLocal(progress: CourseProgressRecord): Promise<string> {
  return await db.courseProgress.put(progress);
}

export async function getCourseProgressLocal(courseId: string, userId: string): Promise<CourseProgressRecord | undefined> {
  const composite = await db.courseProgress.where('[courseId+userId]').equals([courseId, userId]).first();
  if (composite) return composite;
  return await db.courseProgress.get(`${courseId}_${userId}`) || await db.courseProgress.get(courseId);
}

export async function enqueueCourseDelta(delta: Omit<ProgressDeltaItem, 'id' | 'synced' | 'retryCount'> & { id?: number; synced?: number; retryCount?: number }): Promise<number> {
  const normType = (delta.type || delta.entityType || '').toLowerCase();

  // If type === 'material_unread', remove any pending material_read delta for the same entityId
  if (normType === 'material_unread') {
    const pendingReadDeltas = await db.progressDeltas
      .where('[courseId+synced]')
      .equals([delta.courseId, 0])
      .filter(item => {
        const itemType = (item.type || item.entityType || '').toLowerCase();
        return item.userId === delta.userId &&
          item.entityId === delta.entityId &&
          itemType === 'material_read';
      })
      .toArray();

    if (pendingReadDeltas.length > 0) {
      const idsToDelete = pendingReadDeltas.map(d => d.id!).filter(Boolean);
      await db.progressDeltas.bulkDelete(idsToDelete);
    }
  }

  // Idempotency: Check if pending un-synced delta with identical (userId, courseId, entityId, type) exists
  const existingPending = await db.progressDeltas
    .where('[courseId+synced]')
    .equals([delta.courseId, 0])
    .filter(item => {
      const itemType = (item.type || item.entityType || '').toLowerCase();
      return item.userId === delta.userId &&
        item.entityId === delta.entityId &&
        itemType === normType;
    })
    .first();

  if (existingPending && existingPending.id) {
    // If payload/timestamp updated, update the existing record instead of creating duplicate
    await db.progressDeltas.update(existingPending.id, {
      payload: delta.payload,
      timestamp: delta.timestamp || Date.now()
    });
    return existingPending.id;
  }

  const item: ProgressDeltaItem = {
    ...delta,
    entityType: delta.entityType || (delta.type ? delta.type.toUpperCase() as ProgressDeltaEntityType : undefined),
    type: delta.type || delta.entityType,
    synced: delta.synced ?? 0,
    retryCount: delta.retryCount ?? 0
  };
  return (await db.progressDeltas.add(item)) as number;
}

export async function getPendingCourseDeltas(courseId?: string, userId?: string): Promise<ProgressDeltaItem[]> {
  if (courseId && userId) {
    return await db.progressDeltas
      .where('[courseId+synced]')
      .equals([courseId, 0])
      .filter(item => item.userId === userId)
      .toArray();
  }
  if (courseId) {
    return await db.progressDeltas.where('[courseId+synced]').equals([courseId, 0]).toArray();
  }
  if (userId) {
    return await db.progressDeltas.where('[userId+synced]').equals([userId, 0]).toArray();
  }
  return await db.progressDeltas.where('synced').equals(0).toArray();
}

export async function markCourseDeltasSynced(ids: number[]): Promise<number> {
  if (!ids.length) return 0;
  return await db.progressDeltas.where('id').anyOf(ids).modify({ synced: 1 });
}

export async function saveCourseEnrollmentsLocal(enrollments: CourseEnrollmentRecord[]): Promise<void> {
  if (!enrollments.length) return;
  await db.courseEnrollments.bulkPut(enrollments);
}

export async function getCourseEnrollmentsLocal(userId: string): Promise<CourseEnrollmentRecord[]> {
  return await db.courseEnrollments.where('userId').equals(userId).toArray();
}

export async function getCachedQuestions(ids: string[]): Promise<QuestionRow[]> {
  try {
    return await db.questions.where('id').anyOf(ids).toArray();
  } catch (err) {
    console.warn('[db:questions] Failed to get cached questions:', err);
    return [];
  }
}

export async function saveCachedQuestions(questions: QuestionRow[]): Promise<void> {
  try {
    await db.questions.bulkPut(questions);
  } catch (err) {
    console.warn('[db:questions] Failed to save cached questions:', err);
  }
}

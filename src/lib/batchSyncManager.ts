import {
  db,
  getPendingCourseDeltas,
  markCourseDeltasSynced,
  getCourseProgressLocal,
  type ProgressDeltaItem,
  type CourseProgressRecord,
  type OfflineAttemptSubmissionPayload
} from './db';
import { isMockMode, supabase } from './supabase';
import { getCourseByIdOrSlug } from './coursesMockData';

export interface BatchSyncStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingQueueCount: number;
  lastSyncedAt: number | null;
  error: string | null;
}

type SyncListener = (status: BatchSyncStatus) => void;

class BatchSyncManager {
  private syncIntervalMs = 25000; // 25s periodic ticker for background sync
  private timer: ReturnType<typeof setInterval> | null = null;
  private isSyncing = false;
  private isSyncingCourse = false;
  private listeners: Set<SyncListener> = new Set();
  private lastSyncedAt: number | null = null;
  private lastError: string | null = null;
  private isOnline = typeof navigator !== 'undefined' && 'onLine' in navigator ? Boolean(navigator.onLine) : true;

  public setOnlineStatus(online: boolean) {
    this.isOnline = online;
    this.notify();
  }

  constructor() {
    if (typeof window !== 'undefined') {
      window.addEventListener('online', () => {
        this.isOnline = true;
        this.notify();
        this.syncAllPending();
      });
      window.addEventListener('offline', () => {
        this.isOnline = false;
        this.notify();
      });

      // Tri-Trigger Sync: Visibility / Unload Flush
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden' && this.isOnline) {
          this.flushAll();
        }
      });
      window.addEventListener('pagehide', () => {
        if (this.isOnline) {
          this.flushAll();
        }
      });
    }
  }

  public subscribe(listener: SyncListener): () => void {
    this.listeners.add(listener);
    this.emitStatus(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => this.emitStatus(l));
  }

  private async emitStatus(listener: SyncListener) {
    let pendingCount = 0;
    try {
      pendingCount = await db.answersQueue.where('synced').equals(0).count();
      const pendingSubmissions = await db.offlineSubmissions.where('status').equals('pending').count();
      const pendingDeltas = await db.progressDeltas.where('synced').equals(0).count();
      pendingCount += pendingSubmissions + pendingDeltas;
    } catch {
      // IndexedDB might not be accessible yet in SSR
    }

    listener({
      isOnline: this.isOnline,
      isSyncing: this.isSyncing,
      pendingQueueCount: pendingCount,
      lastSyncedAt: this.lastSyncedAt,
      error: this.lastError
    });
  }

  public startPeriodicSync() {
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (this.isOnline && !this.isSyncing) {
        this.syncAllPending();
      }
    }, this.syncIntervalMs);
  }

  public stopPeriodicSync() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Enqueue a question answer change to Dexie IndexedDB
   */
  public async enqueueAnswer(examId: string, questionId: string, answer: string) {
    try {
      await db.answersQueue.add({
        examId,
        questionId,
        answer,
        timestamp: Date.now(),
        synced: 0
      });
      this.notify();
    } catch (e) {
      console.error('[BatchSyncManager] Failed to enqueue answer:', e);
    }
  }

  /**
   * Enqueue full exam submission to Dexie when offline or on failure
   */
  public async enqueueSubmission(examId: string, studentId: string | null, payload: OfflineAttemptSubmissionPayload | Record<string, unknown>): Promise<number> {
    const typedPayload = { ...(payload as OfflineAttemptSubmissionPayload) };
    if (!typedPayload.clientAttemptId && typeof crypto !== 'undefined' && crypto.randomUUID) {
      typedPayload.clientAttemptId = crypto.randomUUID();
    }

    const existingPending = await db.offlineSubmissions
      .where('examId')
      .equals(examId)
      .filter((s) => s.status === 'pending' && (s.studentId ?? null) === (studentId ?? null))
      .first();

    if (existingPending?.id !== undefined) {
      const mergedPayload: OfflineAttemptSubmissionPayload = {
        ...typedPayload,
        clientAttemptId: existingPending.payload?.clientAttemptId || typedPayload.clientAttemptId,
      };
      await db.offlineSubmissions.update(existingPending.id, {
        payload: mergedPayload,
        createdAt: Date.now(),
      });
      this.notify();
      return existingPending.id;
    }

    const id = await db.offlineSubmissions.add({
      examId,
      studentId,
      payload: typedPayload,
      status: 'pending',
      attempts: 0,
      createdAt: Date.now()
    });
    this.notify();
    return id as number;
  }

  /**
   * Sync Course Progress:
   * Mengambil pending deltas dari Dexie, mengelompokkan per courseId & userId,
   * dan mengirim ke Supabase via RPC sync_course_progress_batch dengan fallback REST upsert.
   */
  public async syncCourseProgress(courseId?: string, userId?: string): Promise<boolean> {
    if (!this.isOnline || this.isSyncingCourse) return false;
    this.isSyncingCourse = true;

    try {
      const deltas: ProgressDeltaItem[] = await getPendingCourseDeltas(courseId, userId);
      if (!deltas || deltas.length === 0) return true;

      // Group deltas by courseId and userId
      const grouped = new Map<string, { courseId: string; userId: string; deltas: ProgressDeltaItem[] }>();
      for (const d of deltas) {
        const key = `${d.courseId}_${d.userId}`;
        if (!grouped.has(key)) {
          grouped.set(key, { courseId: d.courseId, userId: d.userId, deltas: [] });
        }
        grouped.get(key)!.deltas.push(d);
      }

      const payloadList: Array<{
        user_id: string;
        course_id: string;
        completed_materials: string[];
        exercise_scores: Record<string, number>;
        quiz_scores: Record<string, number>;
        overall_progress: number;
        updated_at: string;
      }> = [];

      for (const group of grouped.values()) {
        const localRecord: CourseProgressRecord | undefined = await getCourseProgressLocal(group.courseId, group.userId);

        let completedMaterials = localRecord ? [...localRecord.completedMaterials] : [];
        const exerciseScores = localRecord ? { ...localRecord.exerciseScores } : {};
        const quizScores = localRecord ? { ...localRecord.quizScores } : {};
        const overallProgress = localRecord ? localRecord.overallProgress : 0;

        // Determine retryPolicy for course (default: 'best_attempt')
        let retryPolicy: 'best_attempt' | 'latest_attempt' | 'average' = 'best_attempt';
        const matchedCourse = getCourseByIdOrSlug(group.courseId);
        if (matchedCourse?.settings?.retryPolicy) {
          retryPolicy = matchedCourse.settings.retryPolicy;
        }

        // Apply deltas in memory if needed
        for (const d of group.deltas) {
          const deltaType = (d.entityType || d.type || '').toUpperCase();
          if (deltaType === 'MATERIAL_READ') {
            if (!completedMaterials.includes(d.entityId)) {
              completedMaterials.push(d.entityId);
            }
          } else if (deltaType === 'MATERIAL_UNREAD') {
            completedMaterials = completedMaterials.filter((id) => id !== d.entityId);
          } else if (deltaType === 'EXERCISE_ANSWER' || deltaType === 'EXERCISE_SUBMITTED') {
            // If entityId is a per-question answer (contains underscore like 'ex-01_q-1'), only treat as audit trail
            if (deltaType === 'EXERCISE_ANSWER' && d.entityId.includes('_')) {
              // Audit trail only, no exerciseScores mutation
              continue;
            }
            let score = 0;
            if (typeof d.payload === 'number') {
              score = d.payload;
            } else if (d.payload && typeof d.payload === 'object') {
              const p = d.payload as Record<string, unknown>;
              if (typeof p.score === 'number') {
                score = p.score;
              } else if (typeof p.isCorrect === 'boolean') {
                score = p.isCorrect ? 100 : 0;
              } else if (p.score !== undefined && !isNaN(Number(p.score))) {
                score = Number(p.score);
              }
            }
            if (retryPolicy === 'best_attempt' && exerciseScores[d.entityId] !== undefined) {
              exerciseScores[d.entityId] = Math.max(exerciseScores[d.entityId] || 0, score);
            } else if (retryPolicy === 'average' && exerciseScores[d.entityId] !== undefined) {
              exerciseScores[d.entityId] = Math.round(((exerciseScores[d.entityId] || 0) + score) / 2);
            } else {
              exerciseScores[d.entityId] = score;
            }
          } else if (deltaType === 'QUIZ_SUBMIT') {
            let score = 0;
            if (typeof d.payload === 'number') {
              score = d.payload;
            } else if (d.payload && typeof d.payload === 'object') {
              const p = d.payload as Record<string, unknown>;
              if (typeof p.score === 'number') {
                score = p.score;
              } else if (p.score !== undefined && !isNaN(Number(p.score))) {
                score = Number(p.score);
              }
            }
            if (retryPolicy === 'best_attempt' && quizScores[d.entityId] !== undefined) {
              quizScores[d.entityId] = Math.max(quizScores[d.entityId] || 0, score);
            } else if (retryPolicy === 'average' && quizScores[d.entityId] !== undefined) {
              quizScores[d.entityId] = Math.round(((quizScores[d.entityId] || 0) + score) / 2);
            } else {
              quizScores[d.entityId] = score;
            }
          }
        }

        payloadList.push({
          user_id: group.userId,
          course_id: group.courseId,
          completed_materials: completedMaterials,
          exercise_scores: exerciseScores,
          quiz_scores: quizScores,
          overall_progress: overallProgress,
          updated_at: new Date().toISOString()
        });
      }

      // Try RPC first
      let syncSuccess = false;
      try {
        const { error: rpcError } = await supabase.rpc('sync_course_progress_batch', {
          p_payload: payloadList
        });
        if (!rpcError) {
          syncSuccess = true;
        } else {
          console.warn('[BatchSyncManager] RPC sync_course_progress_batch failed, trying REST fallback:', rpcError.message);
        }
      } catch (rpcErr) {
        console.warn('[BatchSyncManager] RPC call exception, trying REST fallback:', rpcErr);
      }

      // REST Fallback if RPC failed or not available (with deep merge of existing server data)
      if (!syncSuccess) {
        const mergedPayloadList: typeof payloadList = [];

        for (const item of payloadList) {
          try {
            const { data: serverRow } = await supabase
              .from('user_course_progress')
              .select('completed_materials, exercise_scores, quiz_scores, overall_progress')
              .eq('user_id', item.user_id)
              .eq('course_id', item.course_id)
              .maybeSingle();

            if (serverRow) {
              const serverMaterials: string[] = Array.isArray(serverRow.completed_materials) ? serverRow.completed_materials : [];
              const serverExerciseScores: Record<string, number> = (serverRow.exercise_scores && typeof serverRow.exercise_scores === 'object') ? serverRow.exercise_scores : {};
              const serverQuizScores: Record<string, number> = (serverRow.quiz_scores && typeof serverRow.quiz_scores === 'object') ? serverRow.quiz_scores : {};

              const groupItem = grouped.get(`${item.course_id}_${item.user_id}`);
              const unreadIds = new Set(
                (groupItem?.deltas || [])
                  .filter((d) => (d.entityType || d.type || '').toUpperCase() === 'MATERIAL_UNREAD')
                  .map((d) => d.entityId)
              );

              const activeServerMaterials = serverMaterials.filter((id) => !unreadIds.has(id));
              const mergedMaterials = Array.from(new Set([...activeServerMaterials, ...item.completed_materials]));

              // Resolve retryPolicy: if best_attempt (or undefined default), use Math.max
              let retryPolicy: 'best_attempt' | 'latest_attempt' | 'average' = 'best_attempt';
              const matchedCourse = getCourseByIdOrSlug(item.course_id);
              if (matchedCourse?.settings?.retryPolicy) {
                retryPolicy = matchedCourse.settings.retryPolicy;
              }

              const mergedExerciseScores = { ...serverExerciseScores };
              for (const [exId, incomingScore] of Object.entries(item.exercise_scores)) {
                if (retryPolicy === 'best_attempt') {
                  mergedExerciseScores[exId] = Math.max(serverExerciseScores[exId] || 0, incomingScore);
                } else if (retryPolicy === 'average' && serverExerciseScores[exId] !== undefined) {
                  mergedExerciseScores[exId] = Math.round(((serverExerciseScores[exId] || 0) + incomingScore) / 2);
                } else {
                  mergedExerciseScores[exId] = incomingScore;
                }
              }

              const mergedQuizScores = { ...serverQuizScores };
              for (const [quizId, incomingScore] of Object.entries(item.quiz_scores)) {
                if (retryPolicy === 'best_attempt') {
                  mergedQuizScores[quizId] = Math.max(serverQuizScores[quizId] || 0, incomingScore);
                } else if (retryPolicy === 'average' && serverQuizScores[quizId] !== undefined) {
                  mergedQuizScores[quizId] = Math.round(((serverQuizScores[quizId] || 0) + incomingScore) / 2);
                } else {
                  mergedQuizScores[quizId] = incomingScore;
                }
              }

              const mergedProgress = Math.max(serverRow.overall_progress || 0, item.overall_progress || 0);

              mergedPayloadList.push({
                ...item,
                completed_materials: mergedMaterials,
                exercise_scores: mergedExerciseScores,
                quiz_scores: mergedQuizScores,
                overall_progress: mergedProgress
              });
            } else {

              mergedPayloadList.push(item);
            }
          } catch {
            mergedPayloadList.push(item);
          }
        }

        const { error: restError } = await supabase
          .from('user_course_progress')
          .upsert(mergedPayloadList, { onConflict: 'user_id,course_id' });

        if (restError) {
          throw new Error(`REST fallback sync failed: ${restError.message}`);
        }
        syncSuccess = true;
      }

      if (syncSuccess) {
        const deltaIds = deltas.map(d => d.id!).filter(Boolean);
        await markCourseDeltasSynced(deltaIds);
        this.lastSyncedAt = Date.now();
        this.notify();
      }

      return syncSuccess;
    } catch (err: unknown) {
      console.error('[BatchSyncManager] Course progress sync error:', err);
      this.lastError = err instanceof Error ? err.message : String(err);
      this.notify();
      return false;
    } finally {
      this.isSyncingCourse = false;
    }
  }

  /**
   * Milestone Instant Sync:
   * Bypass throttle untuk sinkronisasi instan saat menyelesaikan materi, latihan, atau kuis.
   */
  public async syncCourseMilestone(courseId: string, userId: string): Promise<boolean> {
    return await this.syncCourseProgress(courseId, userId);
  }

  /**
   * Flush all pending exam submissions, answers, and course progress immediately
   */
  public async flushAll(): Promise<void> {
    await Promise.allSettled([
      this.syncAllPending(),
    ]);
  }

  /**
   * Perform sync for both individual answer changes, offline attempt submissions, and course progress
   */
  public async syncAllPending(): Promise<boolean> {
    if (!this.isOnline || this.isSyncing) return false;

    const runSync = async (): Promise<boolean> => {
      if (!this.isOnline || this.isSyncing) return false;
      this.isSyncing = true;
      this.lastError = null;
      this.notify();

      try {
        // Process offline submissions first
        const pendingSubmissions = await db.offlineSubmissions.where('status').equals('pending').toArray();
        for (const sub of pendingSubmissions) {
          try {
            let syncedAttemptId: string | null = null;

            if (!isMockMode) {
              const response = await fetch('/api/exam/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  testId: sub.examId,
                  studentId: sub.studentId || 'ANON',
                  answers: sub.payload.responses || {},
                  tipsUsed: sub.payload.tips_used,
                  violationCount: sub.payload.violation_count,
                  startedAt: sub.payload.started_at,
                  clientAttemptId: sub.payload.clientAttemptId,
                }),
              });

              if (!response.ok) {
                const errorBody = await response.json().catch(() => null) as { error?: string } | null;
                throw new Error(errorBody?.error || `Sync attempt failed with HTTP ${response.status}`);
              }

              const result = await response.json() as { attemptId?: string };
              if (!result?.attemptId) {
                throw new Error('Sync attempt returned no attemptId');
              }
              syncedAttemptId = result.attemptId;
            } else {
              const payload = {
                ...(sub.payload.clientAttemptId ? { id: sub.payload.clientAttemptId } : {}),
                ...sub.payload,
                offline_sync_at: new Date().toISOString(),
              };
              const { data, error } = await supabase.from('attempts').insert(payload).select().single();

              if (error || !data) {
                throw error || new Error('Sync attempt returned no data');
              }
              syncedAttemptId = data.id;
            }

            await db.offlineSubmissions.update(sub.id!, {
              status: 'synced',
              syncedAt: Date.now()
            });
            if (typeof localStorage !== 'undefined' && syncedAttemptId) {
              localStorage.setItem(`exaprep_finished_${sub.examId}`, syncedAttemptId);
              localStorage.removeItem(`exaprep_offline_sync_${sub.examId}`);
            }
          } catch (subErr: unknown) {
            console.warn('[BatchSyncManager] Submission sync retry failed:', subErr);
            const nextAttempts = sub.attempts + 1;
            await db.offlineSubmissions.update(sub.id!, {
              attempts: nextAttempts,
              status: nextAttempts >= 5 ? 'failed' : 'pending',
              errorMessage: subErr instanceof Error ? subErr.message : String(subErr)
            });
          }
        }

        // Mark processed answer queue items
        const pendingAnswers = await db.answersQueue.where('synced').equals(0).toArray();
        if (pendingAnswers.length > 0) {
          const ids = pendingAnswers.map(a => a.id!).filter(Boolean);
          await db.answersQueue.where('id').anyOf(ids).modify({ synced: 1 });
        }

        // Process course progress deltas
        await this.syncCourseProgress();

        this.lastSyncedAt = Date.now();
        return true;
      } catch (err: unknown) {
        this.lastError = err instanceof Error ? err.message : String(err);
        return false;
      } finally {
        this.isSyncing = false;
        this.notify();
      }
    };

    if (typeof navigator !== 'undefined' && navigator.locks?.request) {
      return await navigator.locks.request(
        'exaprep-batch-sync-pending',
        { ifAvailable: true },
        async (lock) => {
          if (!lock) return false;
          return await runSync();
        }
      );
    }

    return await runSync();
  }
}

export const batchSyncManager = new BatchSyncManager();

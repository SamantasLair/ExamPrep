import { db, type CourseProgressRecord, type CourseEnrollmentRecord } from '@/lib/db';
import { supabase, isMockMode } from '@/lib/supabase';
import { INITIAL_ENROLLMENTS } from '@/lib/mockData';
import type { UserCourseProgress, CourseEnrollment } from '@/lib/types';

export interface StudentCourseData {
  progressRecords: CourseProgressRecord[];
  enrollments: CourseEnrollmentRecord[];
}

function mapRemoteProgress(row: UserCourseProgress, studentId: string): CourseProgressRecord {
  return {
    id: row.id || `${row.course_id}_${studentId}`,
    courseId: row.course_id,
    userId: row.user_id || studentId,
    completedMaterials: Array.isArray(row.completed_materials) ? row.completed_materials : [],
    exerciseScores: row.exercise_scores || {},
    quizScores: row.quiz_scores || {},
    overallProgress: Number(row.overall_progress) || 0,
    updatedAt: row.updated_at ? new Date(row.updated_at).getTime() : 0,
  };
}

function mapRemoteEnrollment(row: CourseEnrollment, studentId: string): CourseEnrollmentRecord {
  return {
    id: row.id,
    userId: row.user_id || studentId,
    courseId: row.course_id,
    status: row.status,
    policy: row.policy,
    assignedAt: row.assigned_at,
    dueDate: row.due_date ?? null,
    completedAt: row.completed_at ?? null,
    progressPct: Number(row.progress_pct ?? 0),
  };
}

export async function loadStudentCourseData(studentId?: string | null): Promise<StudentCourseData> {
  if (!studentId) {
    return { progressRecords: [], enrollments: [] };
  }

  const [localProgress, localEnrollments, remoteProgressRes, remoteEnrollRes] = await Promise.all([
    db.courseProgress.where('userId').equals(studentId).toArray().catch(() => [] as CourseProgressRecord[]),
    db.courseEnrollments.where('userId').equals(studentId).toArray().catch(() => [] as CourseEnrollmentRecord[]),
    Promise.resolve(supabase.from('user_course_progress').select('*').eq('user_id', studentId)).catch(() => ({ data: null })),
    Promise.resolve(supabase.from('course_enrollments').select('*').eq('user_id', studentId)).catch(() => ({ data: null })),
  ]);

  const progressByCourse = new Map<string, CourseProgressRecord>();
  if (Array.isArray(remoteProgressRes?.data)) {
    (remoteProgressRes.data as UserCourseProgress[]).forEach((row) => {
      progressByCourse.set(row.course_id, mapRemoteProgress(row, studentId));
    });
  }
  localProgress.forEach((rec) => {
    const existing = progressByCourse.get(rec.courseId);
    if (!existing || rec.updatedAt >= existing.updatedAt) {
      progressByCourse.set(rec.courseId, rec);
    }
  });

  const enrollmentsByCourse = new Map<string, CourseEnrollmentRecord>();
  if (Array.isArray(remoteEnrollRes?.data)) {
    (remoteEnrollRes.data as CourseEnrollment[]).forEach((row) => {
      enrollmentsByCourse.set(row.course_id, mapRemoteEnrollment(row, studentId));
    });
  }
  localEnrollments.forEach((rec) => {
    enrollmentsByCourse.set(rec.courseId, rec);
  });

  if (enrollmentsByCourse.size === 0 && isMockMode) {
    INITIAL_ENROLLMENTS
      .filter((e) => e.user_id === studentId)
      .forEach((e) => {
        enrollmentsByCourse.set(e.course_id, mapRemoteEnrollment(e, studentId));
      });
  }

  return {
    progressRecords: Array.from(progressByCourse.values()),
    enrollments: Array.from(enrollmentsByCourse.values()),
  };
}

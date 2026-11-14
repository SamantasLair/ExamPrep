import type { CourseProgressRecord, CourseEnrollmentRecord } from '@/lib/db';
import { INITIAL_ENROLLMENTS } from '@/lib/mockData';

export function getDefaultCourseProgress(studentId: string): CourseProgressRecord[] {
  return [
    {
      id: `course-geom-01_${studentId}`,
      courseId: 'course-geom-01',
      userId: studentId,
      completedMaterials: ['mat-geom-01', 'mat-geom-02', 'mat-geom-03'],
      exerciseScores: { 'ex-geom-01': 90, 'ex-geom-02': 85 },
      quizScores: { 'quiz-geom-01': 88 },
      overallProgress: 75,
      updatedAt: Date.now() - 3600000 * 24
    },
    {
      id: `course-alj-01_${studentId}`,
      courseId: 'course-alj-01',
      userId: studentId,
      completedMaterials: ['mat-alj-01', 'mat-alj-02'],
      exerciseScores: { 'ex-alj-01': 80 },
      quizScores: {},
      overallProgress: 40,
      updatedAt: Date.now() - 3600000 * 48
    },
    {
      id: `course-kalk-01_${studentId}`,
      courseId: 'course-kalk-01',
      userId: studentId,
      completedMaterials: ['mat-kalk-01'],
      exerciseScores: {},
      quizScores: {},
      overallProgress: 20,
      updatedAt: Date.now() - 3600000 * 72
    }
  ];
}

export function getDefaultEnrollments(studentId: string): CourseEnrollmentRecord[] {
  const userEnrollments = INITIAL_ENROLLMENTS.filter((e) => e.user_id === studentId);
  return (userEnrollments.length > 0 ? userEnrollments : INITIAL_ENROLLMENTS).map((e) => ({
    id: e.id,
    userId: studentId,
    courseId: e.course_id,
    status: e.status,
    policy: e.policy,
    assignedAt: e.assigned_at,
    dueDate: e.due_date,
    completedAt: e.completed_at,
    progressPct: e.progress_pct ?? 0
  }));
}

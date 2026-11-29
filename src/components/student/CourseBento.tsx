'use client';

import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import { db, type CourseProgressRecord, type CourseEnrollmentRecord } from '@/lib/db';
import type { Course } from '@/lib/types';
import { GraduationCap, ArrowRight, Compass } from 'lucide-react';
import { cn } from '@/lib/utils';
import { CourseBentoSummaryCards } from './bento/CourseBentoSummaryCards';
import { CourseBentoMandatoryCard, type AssignedMandatoryCourse } from './bento/CourseBentoMandatoryCard';
import { CourseBentoActiveCard, type EnrolledCourseProgress } from './bento/CourseBentoActiveCard';
import { getDefaultCourseProgress, getDefaultEnrollments } from './bento/bentoDataDefaults';

export interface CourseBentoProps {
  studentId: string;
  className?: string;
}

export function CourseBento({ studentId, className }: CourseBentoProps) {
  const [courses] = useState<Course[]>(INITIAL_COURSES);
  const [progressRecords, setProgressRecords] = useState<CourseProgressRecord[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollmentRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    async function loadStudentCourses() {
      try {
        setLoading(true);
        const [records, enrollRecords] = await Promise.all([
          db.courseProgress.where('userId').equals(studentId).toArray(),
          db.courseEnrollments.where('userId').equals(studentId).toArray()
        ]);

        if (isMounted) {
          setProgressRecords(records.length > 0 ? records : getDefaultCourseProgress(studentId));
          setEnrollments(enrollRecords.length > 0 ? enrollRecords : getDefaultEnrollments(studentId));
        }
      } catch (err) {
        console.warn('[CourseBento] Failed to read IndexedDB courseProgress/enrollments:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    if (studentId) {
      loadStudentCourses();
    }
    return () => {
      isMounted = false;
    };
  }, [studentId]);

  const activeEnrolled = useMemo<EnrolledCourseProgress[]>(() => {
    const map = new Map<string, CourseProgressRecord>();
    progressRecords.forEach((rec) => map.set(rec.courseId, rec));

    return courses
      .filter((c) => map.has(c.id))
      .map((course) => {
        const rec = map.get(course.id)!;
        const progress = Math.min(100, Math.max(0, rec.overallProgress || 0));
        const completedUnitsCount = (rec.completedMaterials?.length || 0) +
          Object.keys(rec.exerciseScores || {}).length +
          Object.keys(rec.quizScores || {}).length;

        const quizScores = Object.values(rec.quizScores || {});
        const exerciseScores = Object.values(rec.exerciseScores || {});
        const allScores = [...quizScores, ...exerciseScores];
        const masteryScore = allScores.length > 0
          ? Math.round(allScores.reduce((acc, curr) => acc + curr, 0) / allScores.length)
          : Math.round(progress * 0.9);

        return {
          course,
          progress,
          completedUnitsCount,
          masteryScore
        };
      })
      .sort((a, b) => b.progress - a.progress);
  }, [courses, progressRecords]);

  const mandatoryAssigned = useMemo<AssignedMandatoryCourse[]>(() => {
    const progressMap = new Map<string, number>();
    progressRecords.forEach((rec) => progressMap.set(rec.courseId, rec.overallProgress || 0));

    const mandatoryList = enrollments.filter((e) => e.policy === 'mandatory');

    return mandatoryList
      .map((enrollment) => {
        const course = courses.find((c) => c.id === enrollment.courseId);
        if (!course) return null;

        const progress = progressMap.has(course.id)
          ? progressMap.get(course.id)!
          : enrollment.progressPct || 0;

        let dueDateFormatted = 'Bebas Tenggat';
        let isOverdue = false;

        if (enrollment.dueDate) {
          const dueTimestamp = new Date(enrollment.dueDate).getTime();
          if (!isNaN(dueTimestamp)) {
            dueDateFormatted = new Date(enrollment.dueDate).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric'
            });
            isOverdue = Date.now() > dueTimestamp && progress < 100;
          }
        }

        return {
          enrollment,
          course,
          progress: Math.min(100, Math.max(0, progress)),
          dueDateFormatted,
          isOverdue
        };
      })
      .filter((item): item is AssignedMandatoryCourse => item !== null);
  }, [enrollments, courses, progressRecords]);

  const totalCoursesEnrolled = activeEnrolled.length;
  const averageMasteryScore = totalCoursesEnrolled > 0
    ? Math.round(activeEnrolled.reduce((acc, curr) => acc + curr.masteryScore, 0) / totalCoursesEnrolled)
    : 0;
  const totalCompletedUnits = activeEnrolled.reduce((acc, curr) => acc + curr.completedUnitsCount, 0);

  return (
    <div className={cn('space-y-4', className)}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-1 border-b border-[#E6E4DD]">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-[#E6F2EC] border border-[#23533B]/20 flex items-center justify-center text-[#23533B] shrink-0">
            <GraduationCap className="w-4 h-4" />
          </div>
          <div>
            <h2 className="font-serif text-base font-bold text-zinc-900 tracking-tight flex items-center gap-1.5">
              Program Kursus & Modul Belajar
            </h2>
            <p className="text-xs text-zinc-500 font-sans">
              Progres kurikulum terstruktur dan evaluasi unit pembelajaran aktif
            </p>
          </div>
        </div>

        <Link href="/course">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-xs font-semibold rounded-lg gap-1.5 border-[#E6E4DD] text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA] self-start sm:self-auto cursor-pointer"
          >
            <Compass className="w-3.5 h-3.5 text-[#23533B]" />
            <span>Katalog Kursus</span>
            <ArrowRight className="w-3 h-3 text-zinc-400" />
          </Button>
        </Link>
      </div>

      <CourseBentoSummaryCards
        totalCoursesEnrolled={totalCoursesEnrolled}
        averageMasteryScore={averageMasteryScore}
        totalCompletedUnits={totalCompletedUnits}
      />

      <CourseBentoMandatoryCard mandatoryAssigned={mandatoryAssigned} />

      <CourseBentoActiveCard loading={loading} activeEnrolled={activeEnrolled} />
    </div>
  );
}

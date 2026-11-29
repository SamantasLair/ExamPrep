'use client';

import React, { useEffect, useState, use } from 'react';
import { useRouter } from 'next/navigation';
import { CourseSyllabus } from '@/components/course/CourseSyllabus';
import { StudentSidebar } from '@/components/student/portal/StudentSidebar';
import { StudentTopHeader } from '@/components/student/portal/StudentTopHeader';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { getCourseByIdOrSlug } from '@/lib/coursesMockData';
import { getCourseProgressLocal } from '@/lib/db';
import { supabase } from '@/lib/supabase';
import type { Course, StudentRow, UserCourseProgress } from '@/lib/types';
import { AlertCircle } from 'lucide-react';

interface PageProps {
  params: Promise<{ id: string }> | { id: string };
}

export default function CourseDetailPage(props: PageProps) {
  const resolvedParams = props.params instanceof Promise ? use(props.params) : props.params;
  const courseId = resolvedParams.id;

  const router = useRouter();
  const [course, setCourse] = useState<Course | null>(() => getCourseByIdOrSlug(courseId) || null);
  const [student, setStudent] = useState<StudentRow | null>(null);
  const [progress, setProgress] = useState<UserCourseProgress | null>(null);
  const [loading, setLoading] = useState<boolean>(() => !getCourseByIdOrSlug(courseId));

  useEffect(() => {
    const foundCourse = getCourseByIdOrSlug(courseId);
    if (foundCourse) {
      setCourse(foundCourse);
    }

    let currentStudentId: string | null = null;
    const savedStudentStr = localStorage.getItem('exaprep_student');
    if (savedStudentStr) {
      try {
        const parsed = JSON.parse(savedStudentStr);
        setStudent(parsed);
        currentStudentId = parsed.id;
      } catch {
        /* ignore parsing error */
      }
    }

    async function loadProgress() {
      if (!currentStudentId) {
        setProgress(null);
        setLoading(false);
        return;
      }
      const canonicalCourseId = foundCourse?.id || courseId;
      try {
        const [localRec, remoteRes] = await Promise.all([
          getCourseProgressLocal(canonicalCourseId, currentStudentId).catch(() => undefined),
          Promise.resolve(
            supabase
              .from('user_course_progress')
              .select('*')
              .eq('user_id', currentStudentId)
              .eq('course_id', canonicalCourseId)
              .maybeSingle()
          ).catch(() => ({ data: null })),
        ]);
        const validLocal = localRec && (!localRec.userId || localRec.userId === currentStudentId) ? localRec : undefined;
        const remote = (remoteRes?.data as UserCourseProgress | null) ?? null;
        const remoteTs = remote?.updated_at ? new Date(remote.updated_at).getTime() : 0;

        if (validLocal && (!remote || validLocal.updatedAt >= remoteTs)) {
          setProgress({
            id: validLocal.id,
            user_id: validLocal.userId || currentStudentId,
            course_id: validLocal.courseId,
            completed_materials: validLocal.completedMaterials || [],
            exercise_scores: validLocal.exerciseScores || {},
            quiz_scores: validLocal.quizScores || {},
            overall_progress: validLocal.overallProgress || 0,
            updated_at: new Date(validLocal.updatedAt).toISOString()
          });
        } else if (remote) {
          setProgress(remote);
        } else {
          setProgress(null);
        }
      } catch {
        /* progress fallback to null */
      } finally {
        setLoading(false);
      }
    }

    loadProgress();
  }, [courseId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8F7F4] text-zinc-900 font-sans">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 rounded-full border-2 border-[#23533B] border-t-transparent animate-spin" />
          <span className="text-xs text-zinc-500 font-medium">Memuat Silabus Kursus...</span>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center p-6 bg-[#F8F7F4] text-zinc-900 font-sans space-y-4">
        <Card className="p-8 max-w-md w-full text-center space-y-4 rounded-xl border-[#E6E4DD] bg-white shadow-2xs">
          <div className="w-12 h-12 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto border border-rose-200">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h2 className="text-base font-bold text-zinc-900 font-serif">Kursus Tidak Ditemukan</h2>
            <p className="text-xs text-zinc-500">
              Modul pembelajaran dengan pengenal <span className="font-mono font-semibold text-zinc-800">&quot;{courseId}&quot;</span> tidak terdaftar dalam kurikulum aktif.
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row gap-2 justify-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => router.push('/course')}
              className="text-xs cursor-pointer rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA]"
            >
              Kembali ke Katalog
            </Button>
            <Button
              size="sm"
              onClick={() => router.push('/')}
              className="text-xs cursor-pointer rounded-lg bg-[#23533B] hover:bg-[#1B402D] text-white"
            >
              Beranda Portal
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-[#F8F7F4] text-zinc-900 font-sans overflow-hidden">
      <StudentSidebar
        studentId={student?.id || 'SEM'}
        activeNav="bank-soal"
        className="hidden lg:flex"
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Unified 56px Header Anchor: <header className="h-14"> */}
        <StudentTopHeader
          activeSectionLabel="Katalog & Bank Soal"
          subSectionLabel={course.title}
          backHref="/course"
          studentName={student?.name || 'Sem (SEM)'}
          studentId={student?.id || 'SEM'}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6 md:px-8 md:py-8 space-y-6 custom-scrollbar">
          <CourseSyllabus course={course} progress={progress} />
        </main>
      </div>
    </div>
  );
}

'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { StudentRow, CourseEnrollment } from '@/lib/types';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { EditorialToast } from '@/components/ui/editorial-toast';
import { User, RefreshCw } from 'lucide-react';
import { StudentRosterCard } from '@/components/admin/StudentRosterCard';
import { AssignCourseDialog } from '@/components/admin/students/AssignCourseDialog';
import { StudentRegistrationForms } from '@/components/admin/students/StudentRegistrationForms';

async function mutateEnrollment(method: 'POST' | 'DELETE', payload: unknown): Promise<string | null> {
  const res = await fetch('/api/admin/enrollments', {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
  if (!res.ok || json?.error) return json?.error || `HTTP ${res.status}`;
  return null;
}

interface StudentsTabProps {
  studentList: StudentRow[];
  enrollments?: CourseEnrollment[];
  stuPrefix: string;
  setStuPrefix: (val: string) => void;
  stuCount: number | string;
  setStuCount: React.Dispatch<React.SetStateAction<string>> | ((val: string) => void);
  generatingStu: boolean;
  stuMsg: string | null;
  onGenerateStudents: () => Promise<void>;
  onRefresh: () => void;
  onSingleRegister: (id: string, name: string) => Promise<void>;
  onAssignCourse?: (payload: {
    userId: string;
    courseId: string;
    policy?: 'mandatory' | 'elective';
    dueDate?: string | null;
  }) => Promise<void>;
  onUnassignCourse?: (courseId: string, studentId: string) => Promise<void>;
}

export function StudentsTab({
  studentList, enrollments: propEnrollments, stuPrefix, setStuPrefix, stuCount, setStuCount,
  generatingStu, stuMsg, onGenerateStudents, onRefresh, onSingleRegister,
  onAssignCourse, onUnassignCourse,
}: StudentsTabProps) {
  const [manualId, setManualId] = useState('');
  const [manualName, setManualName] = useState('');
  const [localEnrollments, setLocalEnrollments] = useState<CourseEnrollment[]>([]);
  const [selectedStu, setSelectedStu] = useState<StudentRow | null>(null);
  const [assignCourseId, setAssignCourseId] = useState(INITIAL_COURSES[0]?.id || '');
  const [assignPolicy, setAssignPolicy] = useState<'mandatory' | 'elective'>('mandatory');
  const [assignDueDate, setAssignDueDate] = useState('');
  const [unassigningKey, setUnassigningKey] = useState<string | null>(null);
  const [localErrorMsg, setLocalErrorMsg] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const enrollmentsReqIdRef = useRef(0);
  const registerInFlightRef = useRef(false);
  const assignInFlightRef = useRef(false);
  const unassignInFlightRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const fetchEnrollments = useCallback(async (isCancelled?: () => boolean) => {
    const reqId = ++enrollmentsReqIdRef.current;
    try {
      const { data, error } = await supabase.from('course_enrollments').select('*');
      if (error || isCancelled?.() || !isMountedRef.current || reqId !== enrollmentsReqIdRef.current) return;
      if (Array.isArray(data)) setLocalEnrollments(data);
    } catch {
      // Ignore transient network errors during background enrollment sync
    }
  }, []);

  useEffect(() => {
    if (propEnrollments) return;
    let cancelled = false;
    fetchEnrollments(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [propEnrollments, fetchEnrollments]);

  const activeEnrollments = propEnrollments || localEnrollments;

  const handleRegister = async () => {
    if (!manualId.trim() || !manualName.trim() || registerInFlightRef.current) return;
    registerInFlightRef.current = true;
    try {
      await onSingleRegister(manualId.trim(), manualName.trim());
      if (isMountedRef.current) {
        setManualId('');
        setManualName('');
      }
    } finally {
      registerInFlightRef.current = false;
    }
  };

  const handleAssignCourse = async () => {
    if (!selectedStu || !assignCourseId || assignInFlightRef.current) return;
    if (activeEnrollments.some(e => e.user_id === selectedStu.id && e.course_id === assignCourseId)) {
      setSelectedStu(null);
      return;
    }

    assignInFlightRef.current = true;
    try {
      if (onAssignCourse) {
        await onAssignCourse({
          userId: selectedStu.id,
          courseId: assignCourseId,
          policy: assignPolicy,
          dueDate: assignDueDate ? new Date(assignDueDate).toISOString() : null,
        });
      } else {
        const newEnroll: CourseEnrollment = {
          id: `enroll-${Date.now()}`,
          user_id: selectedStu.id,
          course_id: assignCourseId,
          status: 'active',
          policy: assignPolicy,
          assigned_at: new Date().toISOString(),
          due_date: assignDueDate ? new Date(assignDueDate).toISOString() : null,
          completed_at: null,
          progress_pct: 0,
        };
        const errMsg = await mutateEnrollment('POST', newEnroll);
        if (errMsg) {
          if (isMountedRef.current) setLocalErrorMsg(`Gagal menugaskan kursus: ${errMsg}`);
          return;
        }
        await fetchEnrollments();
      }
      if (isMountedRef.current) setSelectedStu(null);
    } catch (err) {
      if (isMountedRef.current) {
        setLocalErrorMsg(`Gagal menugaskan kursus: ${err instanceof Error ? err.message : 'Gagal menghubungi server'}`);
      }
    } finally {
      assignInFlightRef.current = false;
    }
  };

  const handleUnassign = async (courseId: string, studentId: string) => {
    if (unassignInFlightRef.current) return;
    unassignInFlightRef.current = true;
    const itemKey = `${courseId}-${studentId}`;
    setUnassigningKey(itemKey);
    try {
      if (onUnassignCourse) {
        await onUnassignCourse(courseId, studentId);
      } else {
        const errMsg = await mutateEnrollment('DELETE', { course_id: courseId, user_id: studentId });
        if (errMsg) {
          if (isMountedRef.current) setLocalErrorMsg(`Gagal membatalkan penugasan: ${errMsg}`);
          return;
        }
        await fetchEnrollments();
      }
    } catch (err) {
      if (isMountedRef.current) {
        setLocalErrorMsg(`Gagal membatalkan penugasan: ${err instanceof Error ? err.message : 'Gagal menghubungi server'}`);
      }
    } finally {
      unassignInFlightRef.current = false;
      if (isMountedRef.current) setUnassigningKey(null);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Standardized Editorial Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
            Manajemen Data Siswa
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            ({studentList.length} Siswa Terdaftar)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={onRefresh}
            className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Segarkan Data
          </Button>
        </div>
      </div>

      <EditorialToast message={localErrorMsg || stuMsg} onClear={() => setLocalErrorMsg(null)} />

      <StudentRegistrationForms
        manualId={manualId}
        setManualId={setManualId}
        manualName={manualName}
        setManualName={setManualName}
        generatingStu={generatingStu}
        onRegister={handleRegister}
        stuPrefix={stuPrefix}
        setStuPrefix={setStuPrefix}
        stuCount={stuCount}
        setStuCount={setStuCount}
        onGenerateStudents={onGenerateStudents}
      />

      {studentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl bg-card">
          <User className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-serif font-bold text-foreground">Basis Data Siswa Kosong</h3>
          <p className="text-xs text-muted-foreground">Daftarkan siswa secara manual atau gunakan mesin otomatis di atas.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {studentList.map((stu) => (
            <StudentRosterCard
              key={stu.id}
              student={stu}
              enrollments={activeEnrollments}
              unassigningKey={unassigningKey}
              onOpenAssign={setSelectedStu}
              onUnassign={handleUnassign}
            />
          ))}
        </div>
      )}

      <AssignCourseDialog
        selectedStu={selectedStu}
        onClose={() => setSelectedStu(null)}
        assignCourseId={assignCourseId}
        setAssignCourseId={setAssignCourseId}
        assignPolicy={assignPolicy}
        setAssignPolicy={setAssignPolicy}
        assignDueDate={assignDueDate}
        setAssignDueDate={setAssignDueDate}
        onAssignCourse={handleAssignCourse}
      />
    </div>
  );
}

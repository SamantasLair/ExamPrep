import { useState, useCallback, useRef } from 'react';
import { supabase } from '@/lib/supabase';
import type { StudentRow, CourseEnrollment } from '@/lib/types';

async function readResponseError(res: Response, fallback: string): Promise<string | null> {
  const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
  if (!res.ok || json?.error) return json?.error || fallback;
  return null;
}

export function useAdminStudents() {
  const [studentList, setStudentList] = useState<StudentRow[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [stuPrefix, setStuPrefix] = useState('SMA-');
  const [stuCount, setStuCount] = useState('10');
  const [generatingStu, setGeneratingStu] = useState(false);
  const [stuMsg, setStuMsg] = useState('');

  const requestIdRef = useRef({ students: 0, enrollments: 0 });
  const inFlightRef = useRef({ generate: false, delete: false, assign: false, unassign: false });

  const loadEnrollments = useCallback(async () => {
    const reqId = ++requestIdRef.current.enrollments;
    try {
      const { data, error } = await supabase.from('course_enrollments').select('*');
      if (reqId !== requestIdRef.current.enrollments) return;
      if (error) {
        setStuMsg(error.message || 'Gagal memuat enrollment');
        return;
      }
      if (data) setEnrollments(data);
    } catch (err) {
      if (reqId === requestIdRef.current.enrollments) {
        setStuMsg(err instanceof Error ? err.message : 'Gagal memuat enrollment');
      }
    }
  }, []);

  const loadStudents = useCallback(async () => {
    const reqId = ++requestIdRef.current.students;
    try {
      const { data, error } = await supabase.from('students').select('*').order('created_at', { ascending: false }).limit(50);
      if (reqId !== requestIdRef.current.students) return;
      if (error) {
        setStuMsg(error.message || 'Gagal memuat siswa');
        return;
      }
      if (data) setStudentList(data);
      await loadEnrollments();
    } catch (err) {
      if (reqId === requestIdRef.current.students) {
        setStuMsg(err instanceof Error ? err.message : 'Gagal memuat siswa');
      }
    }
  }, [loadEnrollments]);

  const handleGenerateStudents = useCallback(async () => {
    const count = parseInt(stuCount, 10);
    if (isNaN(count) || count <= 0) return setStuMsg('Jumlah tidak valid');
    if (!stuPrefix.trim()) return setStuMsg('Prefix tidak boleh kosong');
    if (inFlightRef.current.generate) return;

    inFlightRef.current.generate = true;
    setGeneratingStu(true);
    setStuMsg('');
    const newStudents: { id: string; name: string; birthday: string | null; avatar_url: string | null }[] = [];
    const startIdx = studentList.length + 1;

    for (let i = 0; i < count; i++) {
      const num = String(startIdx + i).padStart(3, '0');
      const id = `${stuPrefix.trim()}${num}`;
      newStudents.push({ id, name: id, birthday: null, avatar_url: null });
    }

    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: newStudents }),
      });
      const errMsg = await readResponseError(res, `Gagal generate siswa (${res.status})`);
      if (errMsg) {
        setStuMsg(errMsg);
      } else {
        setStuMsg(`Berhasil generate ${count} siswa.`);
        await loadStudents();
      }
    } catch (err) {
      setStuMsg(err instanceof Error ? err.message : 'Gagal menghubungi server');
    } finally {
      inFlightRef.current.generate = false;
      setGeneratingStu(false);
    }
  }, [stuCount, stuPrefix, studentList.length, loadStudents]);

  const handleExportCSV = useCallback(() => {
    if (studentList.length === 0) return;
    const header = 'ID,Nama,Tanggal Lahir\n';
    const rows = studentList.map(s => `"${s.id}","${s.name || s.id}","${s.birthday || ''}"`).join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `students_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [studentList]);

  const handleDeleteStudent = useCallback(async (id: string) => {
    if (inFlightRef.current.delete) return;
    if (!window.confirm(`Hapus siswa ${id}?`)) return;
    inFlightRef.current.delete = true;
    try {
      const res = await fetch('/api/admin/students', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const errMsg = await readResponseError(res, `Gagal menghapus siswa (${res.status})`);
      if (errMsg) {
        setStuMsg(errMsg);
        return;
      }
      await loadStudents();
    } catch (err) {
      setStuMsg(err instanceof Error ? err.message : 'Gagal menghubungi server');
    } finally {
      inFlightRef.current.delete = false;
    }
  }, [loadStudents]);

  const handleAssignCourse = useCallback(async (payload: {
    userId: string;
    courseId: string;
    policy?: 'mandatory' | 'elective';
    dueDate?: string | null;
  }) => {
    if (inFlightRef.current.assign) return;
    inFlightRef.current.assign = true;
    const newEnrollment: CourseEnrollment = {
      id: `enroll-${Date.now()}`,
      user_id: payload.userId,
      course_id: payload.courseId,
      status: 'active',
      policy: payload.policy || 'mandatory',
      assigned_at: new Date().toISOString(),
      due_date: payload.dueDate || null,
      completed_at: null,
      progress_pct: 0,
    };
    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newEnrollment),
      });
      const errMsg = await readResponseError(res, String(res.status));
      if (errMsg) {
        setStuMsg(`Gagal menugaskan kursus: ${errMsg}`);
      } else {
        await loadEnrollments();
      }
    } catch (err) {
      setStuMsg(`Gagal menugaskan kursus: ${err instanceof Error ? err.message : 'Gagal menghubungi server'}`);
    } finally {
      inFlightRef.current.assign = false;
    }
  }, [loadEnrollments]);

  const handleUnassignCourse = useCallback(async (courseId: string, studentId: string) => {
    if (inFlightRef.current.unassign) return;
    inFlightRef.current.unassign = true;
    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: courseId, user_id: studentId }),
      });
      const errMsg = await readResponseError(res, String(res.status));
      if (errMsg) {
        setStuMsg(`Gagal membatalkan penugasan: ${errMsg}`);
      } else {
        await loadEnrollments();
      }
    } catch (err) {
      setStuMsg(`Gagal membatalkan penugasan: ${err instanceof Error ? err.message : 'Gagal menghubungi server'}`);
    } finally {
      inFlightRef.current.unassign = false;
    }
  }, [loadEnrollments]);

  return {
    studentList,
    setStudentList,
    enrollments,
    setEnrollments,
    stuPrefix,
    setStuPrefix,
    stuCount,
    setStuCount,
    generatingStu,
    setGeneratingStu,
    stuMsg,
    setStuMsg,
    loadStudents,
    loadEnrollments,
    handleGenerateStudents,
    handleExportCSV,
    handleDeleteStudent,
    handleAssignCourse,
    handleUnassignCourse,
  };
}

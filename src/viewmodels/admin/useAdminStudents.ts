import { useState, useCallback } from 'react';
import { supabase } from '@/lib/supabase';
import type { StudentRow, CourseEnrollment } from '@/lib/types';

export function useAdminStudents() {
  const [studentList, setStudentList] = useState<StudentRow[]>([]);
  const [enrollments, setEnrollments] = useState<CourseEnrollment[]>([]);
  const [stuPrefix, setStuPrefix] = useState('SMA-');
  const [stuCount, setStuCount] = useState('10');
  const [generatingStu, setGeneratingStu] = useState(false);
  const [stuMsg, setStuMsg] = useState('');

  const loadEnrollments = useCallback(async () => {
    const { data } = await supabase.from('course_enrollments').select('*');
    if (data) setEnrollments(data);
  }, []);

  const loadStudents = useCallback(async () => {
    const { data } = await supabase.from('students').select('*').order('created_at', { ascending: false }).limit(50);
    if (data) setStudentList(data);
    await loadEnrollments();
  }, [loadEnrollments]);

  const handleGenerateStudents = useCallback(async () => {
    const count = parseInt(stuCount, 10);
    if (isNaN(count) || count <= 0) return setStuMsg('Jumlah tidak valid');
    if (!stuPrefix.trim()) return setStuMsg('Prefix tidak boleh kosong');

    setGeneratingStu(true);
    setStuMsg('');
    const newStudents: { id: string; name: string; birthday: string | null; avatar_url: string | null }[] = [];
    const startIdx = studentList.length + 1;

    for (let i = 0; i < count; i++) {
      const num = String(startIdx + i).padStart(3, '0');
      const id = `${stuPrefix.trim()}${num}`;
      newStudents.push({ id, name: id, birthday: null, avatar_url: null });
    }

    const { error } = await supabase.from('students').insert(newStudents);
    setGeneratingStu(false);
    if (error) {
      setStuMsg(error.message);
    } else {
      setStuMsg(`Berhasil generate ${count} siswa.`);
      loadStudents();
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
    if (!window.confirm(`Hapus siswa ${id}?`)) return;
    await supabase.from('students').delete().eq('id', id);
    loadStudents();
  }, [loadStudents]);

  const handleAssignCourse = useCallback(async (payload: {
    userId: string;
    courseId: string;
    policy?: 'mandatory' | 'elective';
    dueDate?: string | null;
  }) => {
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
    const { error } = await supabase.from('course_enrollments').upsert([newEnrollment], { onConflict: 'user_id,course_id' });
    if (error) {
      setStuMsg(`Gagal menugaskan kursus: ${error.message}`);
    } else {
      await loadEnrollments();
    }
  }, [loadEnrollments]);

  const handleUnassignCourse = useCallback(async (courseId: string, studentId: string) => {
    const { error } = await supabase
      .from('course_enrollments')
      .delete()
      .eq('course_id', courseId)
      .eq('user_id', studentId);
    if (error) {
      setStuMsg(`Gagal membatalkan penugasan: ${error.message}`);
    } else {
      await loadEnrollments();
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

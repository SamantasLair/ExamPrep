import { useState, useCallback, useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import type { Course } from '@/lib/types';

export interface CourseActiveNode {
  type: 'course' | 'category' | 'chapter' | 'subchapter' | 'material' | 'exercise' | 'quiz';
  id: string;
}

export function useAdminCourses() {
  const [coursesList, setCoursesList] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState('');
  const [activeNode, setActiveNode] = useState<CourseActiveNode | null>(null);
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);

  const loadCourses = useCallback(async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
      setCoursesList(error || !data || data.length === 0 ? INITIAL_COURSES : (data as Course[]));
    } catch {
      setCoursesList(INITIAL_COURSES);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCourses();
  }, [loadCourses]);

  const selectCourse = useCallback((id: string) => {
    setSelectedCourseId(id);
    setActiveNode({ type: 'course', id });
  }, []);

  const createCourse = useCallback(async () => {
    setLoading(true);
    setMsg('');
    const newCourse: Partial<Course> = {
      title: 'Kursus Baru',
      slug: `kursus-baru-${Date.now()}`,
      description: 'Deskripsi modul pembelajaran baru.',
      level: 'SMA',
      tags: ['Umum'],
      estimated_hours: 2,
    };
    try {
      const { data, error } = await supabase.from('courses').insert(newCourse).select().single();
      if (error) {
        setMsg(`Gagal membuat kursus: ${error.message}`);
      } else if (data) {
        setMsg('Kursus baru berhasil dibuat.');
        await loadCourses();
        selectCourse(data.id);
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  }, [loadCourses, selectCourse]);

  const saveCourse = useCallback(async (courseData: Partial<Course> & { id: string }) => {
    setLoading(true);
    setMsg('');
    try {
      const sanitizedData = { ...courseData };
      if (typeof sanitizedData.tags === 'string') {
        sanitizedData.tags = (sanitizedData.tags as string).split(',').map(s => s.trim()).filter(Boolean);
      }
      const { error } = await supabase.from('courses').update({ ...sanitizedData, updated_at: new Date().toISOString() }).eq('id', sanitizedData.id);
      if (error) setMsg(`Gagal memperbarui: ${error.message}`);
      else {
        setMsg('Kursus berhasil disimpan.');
        setCoursesList(prev => prev.map(c => c.id === sanitizedData.id ? { ...c, ...sanitizedData } : c));
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.');
    } finally {
      setLoading(false);
    }
  }, []);

  const deleteCourse = useCallback(async (id: string) => {
    if (!window.confirm('Hapus kursus ini secara permanen?')) return;
    setLoading(true);
    setMsg('');
    try {
      const { error } = await supabase.from('courses').delete().eq('id', id);
      if (error) setMsg(`Gagal menghapus: ${error.message}`);
      else {
        setMsg('Kursus berhasil dihapus.');
        if (selectedCourseId === id) {
          setSelectedCourseId(null);
          setActiveNode(null);
        }
        setCoursesList(prev => prev.filter(c => c.id !== id));
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus.');
    } finally {
      setLoading(false);
    }
  }, [selectedCourseId]);

  const assignStudentsToCourse = useCallback(async (courseId: string, studentIds: string[], dueDate?: string, policy: 'mandatory' | 'elective' = 'mandatory') => {
    if (!studentIds.length) return setMsg('Pilih minimal satu siswa.');
    setLoading(true);
    setMsg('');
    try {
      const payloads = studentIds.map(userId => ({
        course_id: courseId,
        user_id: userId,
        due_date: dueDate || null,
        status: 'active',
        policy: policy || 'mandatory',
        progress_pct: 0,
      }));
      const { error } = await supabase.from('course_enrollments').upsert(payloads, { onConflict: 'user_id,course_id' });
      if (error) setMsg(`Gagal menugaskan: ${error.message}`);
      else {
        setMsg(`Berhasil menugaskan ${studentIds.length} siswa ke kursus.`);
        setAssignmentModalOpen(false);
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan penugasan.');
    } finally {
      setLoading(false);
    }
  }, []);

  const unassignStudentFromCourse = useCallback(async (courseId: string, studentId: string) => {
    setLoading(true);
    setMsg('');
    try {
      const { error } = await supabase
        .from('course_enrollments')
        .delete()
        .eq('course_id', courseId)
        .eq('user_id', studentId);
      if (error) setMsg(`Gagal membatalkan penugasan: ${error.message}`);
      else {
        setMsg('Penugasan siswa berhasil dibatalkan.');
      }
    } catch (err: unknown) {
      setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat membatalkan penugasan.');
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    coursesList,
    selectedCourseId,
    loading,
    msg,
    activeNode,
    assignmentModalOpen,
    setAssignmentModalOpen,
    loadCourses,
    selectCourse,
    setActiveNode,
    saveCourse,
    deleteCourse,
    createCourse,
    assignStudentsToCourse,
    unassignStudentFromCourse,
  };
}

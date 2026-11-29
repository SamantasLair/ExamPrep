import { useState, useCallback, useEffect, useRef } from 'react';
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
  const requestIdRef = useRef(0);
  const inFlightRef = useRef(false);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => { mountedRef.current = false; };
  }, []);

  useEffect(() => {
    if (!msg) return;
    const timer = setTimeout(() => setMsg(''), 3200);
    return () => clearTimeout(timer);
  }, [msg]);

  const clearMsg = useCallback(() => setMsg(''), []);

  const loadCourses = useCallback(async () => {
    const reqId = ++requestIdRef.current;
    setLoading(true);
    try {
      const { data, error } = await supabase.from('courses').select('*').order('created_at', { ascending: false });
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setCoursesList(error || !data || data.length === 0 ? INITIAL_COURSES : (data as Course[]));
    } catch {
      if (!mountedRef.current || reqId !== requestIdRef.current) return;
      setCoursesList(INITIAL_COURSES);
    } finally {
      if (mountedRef.current && reqId === requestIdRef.current) setLoading(false);
    }
  }, []);

  useEffect(() => { loadCourses(); }, [loadCourses]);

  const selectCourse = useCallback((id: string) => {
    setSelectedCourseId(id);
    setActiveNode({ type: 'course', id });
  }, []);

  const createCourse = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true); setMsg('');
    const newCourse: Partial<Course> = {
      title: 'Kursus Baru', slug: `kursus-baru-${Date.now()}`,
      description: 'Deskripsi modul pembelajaran baru.', level: 'SMA', tags: ['Umum'], estimated_hours: 2,
    };
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newCourse),
      });
      const json = (await res.json().catch(() => null)) as { data?: { id?: string } | { id?: string }[] | null; error?: string | null } | null;
      const createdId = json?.data ? (Array.isArray(json.data) ? json.data[0]?.id : json.data?.id) : undefined;
      if (!mountedRef.current) return;
      if (!res.ok || json?.error) setMsg(`Gagal membuat kursus: ${json?.error || `HTTP ${res.status}`}`);
      else if (createdId) { setMsg('Kursus baru berhasil dibuat.'); await loadCourses(); if (mountedRef.current) selectCourse(createdId); }
      else setMsg('Gagal membuat kursus: respons server tidak valid.');
    } catch (err: unknown) {
      if (mountedRef.current) setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan sistem.');
    } finally { inFlightRef.current = false; if (mountedRef.current) setLoading(false); }
  }, [loadCourses, selectCourse]);

  const saveCourse = useCallback(async (courseData: Partial<Course> & { id: string }) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true); setMsg('');
    const sanitized = { ...courseData };
    if (typeof sanitized.tags === 'string') sanitized.tags = (sanitized.tags as string).split(',').map(s => s.trim()).filter(Boolean);
    setCoursesList(prev => prev.map(c => c.id === sanitized.id ? { ...c, ...sanitized } : c));
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...sanitized, updated_at: new Date().toISOString() }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      if (!mountedRef.current) return;
      if (!res.ok || json?.error) setMsg(`Gagal memperbarui: ${json?.error || `HTTP ${res.status}`}`);
      else setMsg('Kursus berhasil disimpan.');
    } catch (err: unknown) {
      if (mountedRef.current) setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan.');
    } finally { inFlightRef.current = false; if (mountedRef.current) setLoading(false); }
  }, []);

  const deleteCourse = useCallback(async (id: string) => {
    if (inFlightRef.current) return;
    if (!window.confirm('Hapus kursus ini secara permanen?')) return;
    inFlightRef.current = true;
    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/admin/courses', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      if (!mountedRef.current) return;
      if (!res.ok || json?.error) setMsg(`Gagal menghapus: ${json?.error || `HTTP ${res.status}`}`);
      else {
        setMsg('Kursus berhasil dihapus.');
        if (selectedCourseId === id) { setSelectedCourseId(null); setActiveNode(null); }
        setCoursesList(prev => prev.filter(c => c.id !== id));
      }
    } catch (err: unknown) {
      if (mountedRef.current) setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menghapus.');
    } finally { inFlightRef.current = false; if (mountedRef.current) setLoading(false); }
  }, [selectedCourseId]);

  const assignStudentsToCourse = useCallback(async (courseId: string, studentIds: string[], dueDate?: string, policy: 'mandatory' | 'elective' = 'mandatory') => {
    if (inFlightRef.current) return;
    if (!studentIds.length) return setMsg('Pilih minimal satu siswa.');
    inFlightRef.current = true;
    setLoading(true); setMsg('');
    try {
      const payloads = studentIds.map(userId => ({ course_id: courseId, user_id: userId, due_date: dueDate || null, status: 'active', policy: policy || 'mandatory', progress_pct: 0 }));
      const res = await fetch('/api/admin/enrollments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ items: payloads }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      if (!mountedRef.current) return;
      if (!res.ok || json?.error) setMsg(`Gagal menugaskan: ${json?.error || `HTTP ${res.status}`}`);
      else { setMsg(`Berhasil menugaskan ${studentIds.length} siswa ke kursus.`); setAssignmentModalOpen(false); }
    } catch (err: unknown) {
      if (mountedRef.current) setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan penugasan.');
    } finally { inFlightRef.current = false; if (mountedRef.current) setLoading(false); }
  }, []);

  const unassignStudentFromCourse = useCallback(async (courseId: string, studentId: string) => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true); setMsg('');
    try {
      const res = await fetch('/api/admin/enrollments', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course_id: courseId, user_id: studentId }),
      });
      const json = (await res.json().catch(() => null)) as { error?: string | null } | null;
      if (!mountedRef.current) return;
      if (!res.ok || json?.error) setMsg(`Gagal membatalkan penugasan: ${json?.error || `HTTP ${res.status}`}`);
      else setMsg('Penugasan siswa berhasil dibatalkan.');
    } catch (err: unknown) {
      if (mountedRef.current) setMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat membatalkan penugasan.');
    } finally { inFlightRef.current = false; if (mountedRef.current) setLoading(false); }
  }, []);

  return {
    coursesList, selectedCourseId, loading, msg, clearMsg, activeNode,
    assignmentModalOpen, setAssignmentModalOpen, loadCourses, selectCourse,
    setActiveNode, saveCourse, deleteCourse, createCourse,
    assignStudentsToCourse, unassignStudentFromCourse,
  };
}

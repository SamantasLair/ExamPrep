'use client';

import React, { useState, useEffect, useCallback } from 'react';
import type { StudentRow, CourseEnrollment } from '@/lib/types';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import { supabase } from '@/lib/supabase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { User, Plus, Settings2, Database } from 'lucide-react';
import { StudentRosterCard } from '@/components/admin/StudentRosterCard';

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

  const fetchEnrollments = useCallback(async () => {
    const { data } = await supabase.from('course_enrollments').select('*');
    if (data) setLocalEnrollments(data);
  }, []);

  useEffect(() => {
    if (!propEnrollments) {
      fetchEnrollments();
    }
  }, [propEnrollments, fetchEnrollments]);

  const activeEnrollments = propEnrollments || localEnrollments;

  const handleRegister = async () => {
    if (!manualId.trim() || !manualName.trim()) return;
    await onSingleRegister(manualId.trim(), manualName.trim());
    setManualId('');
    setManualName('');
  };

  const handleAssignCourse = async () => {
    if (!selectedStu || !assignCourseId) return;
    if (activeEnrollments.some(e => e.user_id === selectedStu.id && e.course_id === assignCourseId)) {
      setSelectedStu(null);
      return;
    }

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
      await supabase.from('course_enrollments').upsert([newEnroll], { onConflict: 'user_id,course_id' });
      await fetchEnrollments();
    }
    setSelectedStu(null);
  };

  const handleUnassign = async (courseId: string, studentId: string) => {
    const itemKey = `${courseId}-${studentId}`;
    setUnassigningKey(itemKey);
    try {
      if (onUnassignCourse) {
        await onUnassignCourse(courseId, studentId);
      } else {
        await supabase.from('course_enrollments').delete().eq('course_id', courseId).eq('user_id', studentId);
        await fetchEnrollments();
      }
    } finally {
      setUnassigningKey(null);
    }
  };

  return (
    <div className="flex-1 space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Manajemen Data Siswa</h2>
          <p className="text-sm text-muted-foreground mt-1">Buat ID Siswa dan kelola penugasan roster kursus siswa.</p>
        </div>
        <Button onClick={onRefresh} className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs gap-2 h-10 px-5 font-semibold rounded-xl">Segarkan Data</Button>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="border-border/60 shadow-xs bg-card rounded-xl">
          <CardHeader className="p-5 border-b border-border/60 bg-muted/20 pb-4"><CardTitle className="text-base font-semibold text-foreground flex items-center gap-2"><User className="w-5 h-5 text-primary" /> Pendaftaran Tunggal</CardTitle></CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="space-y-2"><Label className="text-xs font-semibold text-muted-foreground uppercase">ID Siswa (Unik)</Label><Input placeholder="Cth: Budi-2024" value={manualId} onChange={(e) => setManualId(e.target.value)} className="h-10 bg-muted/30 rounded-xl border-border/60" /></div>
            <div className="space-y-2"><Label className="text-xs font-semibold text-muted-foreground uppercase">Nama Lengkap</Label><Input placeholder="Cth: Budi Santoso" value={manualName} onChange={(e) => setManualName(e.target.value)} className="h-10 bg-muted/30 rounded-xl border-border/60" /></div>
            <Button onClick={handleRegister} disabled={generatingStu || !manualId.trim() || !manualName.trim()} className="w-full h-10 font-semibold gap-2 rounded-xl shadow-xs">{generatingStu ? 'Memproses...' : <><Plus className="w-4 h-4"/> Daftarkan Siswa</>}</Button>
          </CardContent>
        </Card>
        <Card className="border-border/60 shadow-xs bg-card relative overflow-hidden rounded-xl">
          <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none"><Settings2 className="w-32 h-32" /></div>
          <CardHeader className="p-5 border-b border-border/60 bg-muted/20 pb-4 relative z-10"><CardTitle className="text-base font-semibold text-foreground flex items-center gap-2"><Settings2 className="w-5 h-5 text-primary" /> Generate ID Massal</CardTitle></CardHeader>
          <CardContent className="p-5 space-y-4 relative z-10">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label className="text-xs font-semibold text-muted-foreground uppercase">Prefix</Label><Input placeholder="SMA-" value={stuPrefix} onChange={e => setStuPrefix(e.target.value)} className="h-10 bg-muted/30 font-mono rounded-xl border-border/60" /></div>
              <div className="space-y-2"><Label className="text-xs font-semibold text-muted-foreground uppercase">Jumlah</Label><Input type="number" placeholder="10" value={stuCount} onChange={e => setStuCount(e.target.value)} className="h-10 bg-muted/30 rounded-xl border-border/60" /></div>
            </div>
            <div className="pt-2 text-xs text-muted-foreground bg-muted/50 p-2.5 rounded-xl border border-border/60">Sistem akan menghasilkan: <strong className="font-mono text-foreground">{stuPrefix}001</strong> s/d <strong className="font-mono text-foreground">{stuPrefix}{String(stuCount).padStart(3, '0')}</strong></div>
            <Button onClick={onGenerateStudents} disabled={generatingStu} className="w-full h-10 font-semibold bg-primary hover:bg-primary/90 text-primary-foreground shadow-xs gap-2 rounded-xl">{generatingStu ? 'Mesin Bekerja...' : <><Database className="w-4 h-4"/> Generate Otomatis</>}</Button>
          </CardContent>
        </Card>
      </div>
      {stuMsg && <div className="p-4 bg-primary/10 text-primary border border-primary/20 rounded-xl text-sm font-semibold shadow-xs flex items-center justify-center">{stuMsg}</div>}
      {studentList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-xl bg-muted/10 mt-6"><User className="w-12 h-12 text-muted-foreground/50 mb-4" /><h3 className="text-lg font-semibold text-foreground">Basis Data Siswa Kosong</h3><p className="text-sm text-muted-foreground mb-6">Daftarkan siswa secara manual atau gunakan mesin otomatis di atas.</p></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-8">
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
      <Dialog open={!!selectedStu} onOpenChange={(open) => !open && setSelectedStu(null)}>
        <DialogContent className="sm:max-w-md rounded-xl">
          <DialogHeader><DialogTitle>Tugaskan Kursus ke Siswa</DialogTitle></DialogHeader>
          <div className="space-y-4 py-2">
            <div className="text-sm bg-muted/40 p-3 rounded-lg border border-border/60"><span className="text-muted-foreground">Target Siswa:</span> <strong className="text-foreground">{selectedStu?.name || selectedStu?.id}</strong> <span className="text-xs font-mono text-muted-foreground">({selectedStu?.id})</span></div>
            <div className="space-y-1.5">
              <Label className="text-xs uppercase font-semibold text-muted-foreground">Pilih Kursus</Label>
              <select value={assignCourseId} onChange={e => setAssignCourseId(e.target.value)} className="w-full h-10 px-3 bg-muted/30 border border-border/60 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-ring">
                {INITIAL_COURSES.map(c => <option key={c.id} value={c.id}>{c.title} ({c.level})</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs uppercase font-semibold text-muted-foreground">Kebijakan Status</Label>
                <select value={assignPolicy} onChange={e => setAssignPolicy(e.target.value as 'mandatory' | 'elective')} className="w-full h-10 px-3 bg-muted/30 border border-border/60 rounded-xl text-sm focus:outline-hidden focus:ring-2 focus:ring-ring">
                  <option value="mandatory">Wajib</option><option value="elective">Pilihan</option>
                </select>
              </div>
              <div className="space-y-1.5"><Label className="text-xs uppercase font-semibold text-muted-foreground">Batas Waktu</Label><Input type="date" value={assignDueDate} onChange={e => setAssignDueDate(e.target.value)} className="h-10 bg-muted/30 rounded-xl border-border/60 text-sm" /></div>
            </div>
          </div>
          <DialogFooter className="gap-2 sm:gap-0"><Button variant="outline" onClick={() => setSelectedStu(null)} className="rounded-xl">Batal</Button><Button onClick={handleAssignCourse} className="rounded-xl bg-primary text-primary-foreground">Tugaskan Sekarang</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

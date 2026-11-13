'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Search, X, Check, Users, Calendar, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/lib/supabase';
import { INITIAL_STUDENTS } from '@/lib/mockData';
import type { Course, StudentRow } from '@/lib/types';

interface CourseAssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course;
  onAssign: (studentIds: string[], dueDate?: string, policy?: 'mandatory' | 'elective') => Promise<void>;
}

export function CourseAssignmentModal({ isOpen, onClose, course, onAssign }: CourseAssignmentModalProps) {
  const [mounted, setMounted] = useState(false);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [policy, setPolicy] = useState<'mandatory' | 'elective'>('mandatory');
  const [dueDate, setDueDate] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prevOverflow; };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    async function fetchStudents() {
      try {
        const { data, error } = await supabase.from('students').select('*');
        if (error || !data || data.length === 0) {
          setStudents(INITIAL_STUDENTS);
        } else {
          setStudents(data);
        }
      } catch {
        setStudents(INITIAL_STUDENTS);
      }
    }
    fetchStudents();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(s => s.id.toLowerCase().includes(q) || s.name.toLowerCase().includes(q));
  }, [students, search]);

  const toggleStudent = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const toggleAll = () => {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map(s => s.id)));
    }
  };

  const handleSubmit = async () => {
    if (selectedIds.size === 0 || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onAssign(Array.from(selectedIds), dueDate || undefined, policy);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/60 backdrop-blur-sm animate-in fade-in duration-150" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative w-full max-w-xl bg-card border border-border shadow-2xl rounded-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/60 bg-muted/20">
          <div>
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Penugasan Kursus
            </h2>
            <p className="text-xs text-muted-foreground line-clamp-1">{course.title} ({course.level})</p>
          </div>
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-lg" onClick={onClose}><X className="w-4 h-4" /></Button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Kebijakan Penugasan</label>
              <div className="flex rounded-lg border border-input p-0.5 bg-muted/30">
                <button type="button" onClick={() => setPolicy('mandatory')} className={`flex-1 text-xs py-1.5 px-2 rounded-md font-medium transition-colors ${policy === 'mandatory' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Wajib</button>
                <button type="button" onClick={() => setPolicy('elective')} className={`flex-1 text-xs py-1.5 px-2 rounded-md font-medium transition-colors ${policy === 'elective' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>Pilihan</button>
              </div>
            </div>
            <div>
              <label className="text-xs font-semibold text-muted-foreground block mb-1.5">Tenggat Waktu</label>
              <div className="relative">
                <Input type="date" value={dueDate} onChange={e => setDueDate(e.target.value)} className="h-8 text-xs pl-8" />
                <Calendar className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-muted-foreground">Pilih Siswa ({selectedIds.size}/{filtered.length})</label>
              {filtered.length > 0 && (
                <button type="button" onClick={toggleAll} className="text-xs font-medium text-primary hover:underline">
                  {selectedIds.size === filtered.length ? 'Batalkan Semua' : 'Pilih Semua'}
                </button>
              )}
            </div>
            <div className="relative">
              <Input placeholder="Cari ID (SMA-001) atau nama..." value={search} onChange={e => setSearch(e.target.value)} className="h-8 text-xs pl-8" />
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-muted-foreground pointer-events-none" />
            </div>
            <div className="border border-border/70 rounded-lg max-h-48 overflow-y-auto divide-y divide-border/40 bg-card">
              {filtered.length === 0 ? (
                <div className="p-4 text-center text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5" /> Tidak ada siswa ditemukan
                </div>
              ) : (
                filtered.map(student => {
                  const isChecked = selectedIds.has(student.id);
                  return (
                    <div key={student.id} onClick={() => toggleStudent(student.id)} className={`flex items-center justify-between px-3 py-2 cursor-pointer transition-colors text-xs ${isChecked ? 'bg-primary/10' : 'hover:bg-muted/40'}`}>
                      <div className="flex items-center gap-2.5">
                        <div className={`w-4 h-4 rounded border flex items-center justify-center transition-colors ${isChecked ? 'bg-primary border-primary text-primary-foreground' : 'border-input'}`}>
                          {isChecked && <Check className="w-3 h-3 stroke-[3]" />}
                        </div>
                        <div>
                          <p className="font-semibold text-foreground">{student.name}</p>
                          <p className="text-[11px] text-muted-foreground">{student.id}</p>
                        </div>
                      </div>
                      <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4">Aktif</Badge>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-border/60 bg-muted/10">
          <Button variant="ghost" size="sm" onClick={onClose} disabled={isSubmitting} className="text-xs">Batal</Button>
          <Button size="sm" onClick={handleSubmit} disabled={selectedIds.size === 0 || isSubmitting} className="text-xs font-semibold">
            {isSubmitting ? 'Memproses...' : `Tugaskan ke ${selectedIds.size} Siswa`}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

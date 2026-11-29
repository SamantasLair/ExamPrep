'use client';

import React from 'react';
import type { StudentRow } from '@/lib/types';
import { INITIAL_COURSES } from '@/lib/coursesMockData';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';

interface AssignCourseDialogProps {
  selectedStu: StudentRow | null;
  onClose: () => void;
  assignCourseId: string;
  setAssignCourseId: (id: string) => void;
  assignPolicy: 'mandatory' | 'elective';
  setAssignPolicy: (policy: 'mandatory' | 'elective') => void;
  assignDueDate: string;
  setAssignDueDate: (date: string) => void;
  onAssignCourse: () => void;
}

export function AssignCourseDialog({
  selectedStu,
  onClose,
  assignCourseId,
  setAssignCourseId,
  assignPolicy,
  setAssignPolicy,
  assignDueDate,
  setAssignDueDate,
  onAssignCourse,
}: AssignCourseDialogProps) {
  return (
    <Dialog open={!!selectedStu} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md rounded-xl border-[#E6E4DD]">
        <DialogHeader><DialogTitle className="font-serif font-bold text-base">Tugaskan Kursus ke Siswa</DialogTitle></DialogHeader>
        <div className="space-y-3 py-2 text-xs">
          <div className="bg-[#F8F7F4] p-2.5 rounded-lg border border-[#E6E4DD]">
            <span className="text-muted-foreground">Target Siswa:</span> <strong className="text-foreground">{selectedStu?.name || selectedStu?.id}</strong> <span className="font-mono text-muted-foreground">({selectedStu?.id})</span>
          </div>
          <div className="space-y-1">
            <Label className="text-xs uppercase font-semibold text-muted-foreground">Pilih Kursus</Label>
            <select value={assignCourseId} onChange={e => setAssignCourseId(e.target.value)} className="w-full h-8 px-2.5 bg-background border border-[#E6E4DD] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#23533B]">
              {INITIAL_COURSES.map(c => <option key={c.id} value={c.id}>{c.title} ({c.level})</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label className="text-xs uppercase font-semibold text-muted-foreground">Kebijakan Status</Label>
              <select value={assignPolicy} onChange={e => setAssignPolicy(e.target.value as 'mandatory' | 'elective')} className="w-full h-8 px-2.5 bg-background border border-[#E6E4DD] rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-[#23533B]">
                <option value="mandatory">Wajib</option><option value="elective">Pilihan</option>
              </select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs uppercase font-semibold text-muted-foreground">Batas Waktu</Label>
              <Input type="date" value={assignDueDate} onChange={e => setAssignDueDate(e.target.value)} className="h-8 bg-background rounded-lg border-[#E6E4DD] text-xs" />
            </div>
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="outline" size="sm" onClick={onClose} className="rounded-lg text-xs border-[#E6E4DD]">Batal</Button>
          <Button size="sm" onClick={onAssignCourse} className="rounded-lg text-xs bg-[#23533B] hover:bg-[#1A3E2C] text-white">Tugaskan Sekarang</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

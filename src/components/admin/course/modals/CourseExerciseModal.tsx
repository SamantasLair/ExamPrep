'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { FileQuestion, X, Save, Plus, AlertCircle, HelpCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { BankSoalPickerModal } from '@/components/admin/modals/BankSoalPickerModal';
import type { CourseExercise, QuestionRow } from '@/lib/types';

interface CourseExerciseModalProps {
  isOpen: boolean;
  onClose: () => void;
  exercise?: CourseExercise | null;
  subChapterId: string;
  onSave: (data: Partial<CourseExercise>) => Promise<void> | void;
}

export function CourseExerciseModal({ isOpen, onClose, exercise, subChapterId, onSave }: CourseExerciseModalProps) {
  const [mounted, setMounted] = useState(false);
  const [title, setTitle] = useState('');
  const [materialContent, setMaterialContent] = useState('');
  const [questionIds, setQuestionIds] = useState<string[]>([]);
  const [isBankPickerOpen, setIsBankPickerOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape' && !isBankPickerOpen) onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isBankPickerOpen, onClose]);

  useEffect(() => {
    if (exercise) {
      setTitle(exercise.title || '');
      setMaterialContent(exercise.material_content || '');
      setQuestionIds(exercise.question_ids || []);
    } else {
      setTitle('');
      setMaterialContent('');
      setQuestionIds([]);
    }
    setIsBankPickerOpen(false);
  }, [exercise, isOpen]);

  const handleAddSelectedQuestions = (selected: QuestionRow[]) => {
    const newIds = selected.map(q => q.id);
    setQuestionIds(prev => Array.from(new Set([...prev, ...newIds])));
    setIsBankPickerOpen(false);
  };

  const handleRemoveQuestion = (idToRemove: string) => {
    setQuestionIds(prev => prev.filter(id => id !== idToRemove));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSave({
        subchapter_id: subChapterId,
        title: title.trim(),
        material_content: materialContent.trim() || undefined,
        question_ids: questionIds,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-150"
        onClick={(e) => { if (e.target === e.currentTarget && !isBankPickerOpen) onClose(); }}
      >
        <div className="relative w-full max-w-2xl bg-card border border-border shadow-2xl rounded-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
          <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/20">
            <div className="flex items-center gap-2">
              <FileQuestion className="size-4 text-primary" />
              <h2 className="text-base font-bold text-foreground">{exercise ? 'Edit Latihan Soal' : 'Tambah Latihan Baru'}</h2>
            </div>
            <Button variant="ghost" size="icon" className="size-8 rounded-lg" onClick={onClose}><X className="size-4" /></Button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
            <div className="p-5 space-y-4 overflow-y-auto flex-1">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Judul Latihan *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Latihan Soal Bab 1" required />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Panduan Singkat / Petunjuk</label>
                <textarea
                  value={materialContent}
                  onChange={(e) => setMaterialContent(e.target.value)}
                  placeholder="Petunjuk ringkas untuk siswa sebelum mengerjakan latihan ini (opsional)..."
                  rows={3}
                  className="w-full rounded-md border border-border bg-background p-3 text-xs shadow-xs focus:ring-1 focus:ring-primary outline-none custom-scrollbar resize-none"
                />
              </div>

              <div className="space-y-2.5 rounded-lg border border-border/80 p-3.5 bg-muted/10">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <HelpCircle className="size-3.5 text-primary" /> Daftar Soal Latihan ({questionIds.length})
                    </h4>
                    <p className="text-[11px] text-muted-foreground">Pilih soal dari bank soal terpusat untuk latihan ini.</p>
                  </div>
                  <Button type="button" size="sm" variant="outline" onClick={() => setIsBankPickerOpen(true)} className="h-8 gap-1.5 text-xs">
                    <Plus className="size-3.5" /> Pilih dari Bank Soal
                  </Button>
                </div>

                {questionIds.length === 0 ? (
                  <div className="flex items-center gap-2 p-3 text-xs text-muted-foreground bg-muted/20 rounded-md border border-dashed border-border">
                    <AlertCircle className="size-4 text-amber-500 shrink-0" />
                    <span>Belum ada butir soal terpilih. Klik tombol di atas untuk memilih dari Bank Soal.</span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto custom-scrollbar p-1">
                    {questionIds.map((qid, idx) => (
                      <div key={qid} className="flex items-center justify-between p-2 rounded-md bg-card border border-border text-xs">
                        <span className="font-mono text-[11px] text-muted-foreground truncate mr-2">#{idx + 1} {qid}</span>
                        <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveQuestion(qid)} className="size-6 text-destructive hover:bg-destructive/10">
                          <X className="size-3" />
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/10">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>Batal</Button>
              <Button type="submit" size="sm" disabled={!title.trim() || isSubmitting} className="gap-1.5">
                <Save className="size-3.5" />
                {isSubmitting ? 'Menyimpan...' : 'Simpan Latihan'}
              </Button>
            </div>
          </form>
        </div>
      </div>
      {isBankPickerOpen && (
        <BankSoalPickerModal
          onClose={() => setIsBankPickerOpen(false)}
          onAddSelected={handleAddSelectedQuestions}
          existingIds={questionIds}
          contextTitle={title || 'Latihan'}
        />
      )}
    </>,
    document.body
  );
}

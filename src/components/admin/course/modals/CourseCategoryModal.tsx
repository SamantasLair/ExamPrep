'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Folder, X, Save } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { CourseCategory } from '@/lib/types';

interface CourseCategoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  category?: CourseCategory | null;
  courseId?: string;
  onSave: (data: Partial<CourseCategory>) => Promise<void> | void;
}

export function CourseCategoryModal({ isOpen, onClose, category, courseId, onSave }: CourseCategoryModalProps) {
  const [mounted, setMounted] = useState(false);
  const [title, setTitle] = useState('');
  const [orderIndex, setOrderIndex] = useState(1);
  const [description, setDescription] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (category) {
      setTitle(category.title || '');
      setOrderIndex(category.order_index ?? 1);
      setDescription(category.description || '');
    } else {
      setTitle('');
      setOrderIndex(1);
      setDescription('');
    }
    setError('');
  }, [category, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (trimmedTitle.length < 3) {
      setError('Judul kategori minimal 3 karakter.');
      return;
    }
    setIsSubmitting(true);
    setError('');
    try {
      await onSave({
        ...(category?.id ? { id: category.id } : {}),
        course_id: category?.course_id || courseId,
        title: trimmedTitle,
        order_index: Number(orderIndex) || 1,
        description: description.trim() || undefined,
      });
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan kategori.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-150" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative w-full max-w-lg bg-card border border-border shadow-2xl rounded-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/20">
          <div className="flex items-center gap-2">
            <Folder className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">{category ? 'Edit Kategori Kursus' : 'Tambah Kategori Baru'}</h2>
          </div>
          <Button variant="ghost" size="icon" className="size-8 rounded-lg" onClick={onClose}><X className="size-4" /></Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <div className="p-5 space-y-4">
            {error && (
              <div className="p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs font-medium">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="sm:col-span-3 space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Judul Kategori *</label>
                <Input value={title} onChange={(e) => { setTitle(e.target.value); if (error) setError(''); }} placeholder="Contoh: Fondasi Logika & Aljabar" required autoFocus />
                <span className="text-[11px] text-muted-foreground">Minimal 3 karakter</span>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Urutan</label>
                <Input type="number" min={1} value={orderIndex} onChange={(e) => setOrderIndex(Math.max(1, Number(e.target.value)))} />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-muted-foreground">Deskripsi (Opsional)</label>
              <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Ringkasan topik cakupan kategori ini..." rows={3} className="text-xs resize-none" />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/10">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Batal</Button>
            <Button type="submit" size="sm" disabled={title.trim().length < 3 || isSubmitting} className="gap-1.5 font-semibold">
              <Save className="size-3.5" />
              {isSubmitting ? 'Menyimpan...' : 'Simpan Kategori'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

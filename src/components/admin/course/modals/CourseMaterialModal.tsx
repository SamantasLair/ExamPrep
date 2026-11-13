'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { FileText, X, Save, Eye, Edit3, Clock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { parseCourseMarkdown } from '@/lib/courseParser';
import { ContentBlockRenderer } from '@/components/exam/ContentBlockRenderer';
import type { CourseMaterial } from '@/lib/types';

interface CourseMaterialModalProps {
  isOpen: boolean;
  onClose: () => void;
  material?: CourseMaterial | null;
  subChapterId: string;
  onSave: (data: Partial<CourseMaterial>) => Promise<void> | void;
}

export function CourseMaterialModal({ isOpen, onClose, material, subChapterId, onSave }: CourseMaterialModalProps) {
  const [mounted, setMounted] = useState(false);
  const [title, setTitle] = useState('');
  const [estimatedMinutes, setEstimatedMinutes] = useState(5);
  const [content, setContent] = useState('');
  const [activeTab, setActiveTab] = useState<'edit' | 'preview'>('edit');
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
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (material) {
      setTitle(material.title || '');
      setEstimatedMinutes(material.estimated_read_minutes ?? 5);
      setContent(material.content || '');
    } else {
      setTitle('');
      setEstimatedMinutes(5);
      setContent('');
    }
    setActiveTab('edit');
  }, [material, isOpen]);

  const parsedBlocks = useMemo(() => parseCourseMarkdown(content), [content]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || isSubmitting) return;
    setIsSubmitting(true);
    try {
      await onSave({ subchapter_id: subChapterId, title: title.trim(), estimated_read_minutes: Number(estimatedMinutes) || 5, content });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-150" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative w-full max-w-3xl bg-card border border-border shadow-2xl rounded-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/20">
          <div className="flex items-center gap-2">
            <FileText className="size-4 text-primary" />
            <h2 className="text-base font-bold text-foreground">{material ? 'Edit Materi Pembelajaran' : 'Tambah Materi Baru'}</h2>
          </div>
          <Button variant="ghost" size="icon" className="size-8 rounded-lg" onClick={onClose}><X className="size-4" /></Button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
          <div className="p-5 space-y-4 overflow-y-auto flex-1">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2 space-y-1">
                <label className="text-xs font-semibold text-muted-foreground">Judul Materi *</label>
                <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Contoh: Pengenalan Aljabar Linier" required />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1"><Clock className="size-3" /> Estimasi (Menit)</label>
                <Input type="number" min={1} max={300} value={estimatedMinutes} onChange={(e) => setEstimatedMinutes(Math.max(1, Number(e.target.value)))} />
              </div>
            </div>

            <div className="space-y-1.5 flex flex-col flex-1">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-muted-foreground">Konten Materi (Markdown & KaTeX)</label>
                <div className="flex rounded-lg border border-border p-0.5 bg-muted/30">
                  <button type="button" onClick={() => setActiveTab('edit')} className={`flex items-center gap-1 text-xs py-1 px-2.5 rounded-md font-medium transition-colors ${activeTab === 'edit' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Edit3 className="size-3" /> Edit
                  </button>
                  <button type="button" onClick={() => setActiveTab('preview')} className={`flex items-center gap-1 text-xs py-1 px-2.5 rounded-md font-medium transition-colors ${activeTab === 'preview' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}>
                    <Eye className="size-3" /> Preview
                  </button>
                </div>
              </div>

              {activeTab === 'edit' ? (
                <textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tulis materi pembelajaran di sini. Dukungan KaTeX $...$, diagram, tabel, dan callouts..."
                  rows={10}
                  className="w-full rounded-md border border-border bg-background p-3 text-xs font-mono shadow-xs focus:ring-1 focus:ring-primary outline-none custom-scrollbar resize-none"
                />
              ) : (
                <div className="min-h-[220px] max-h-[320px] overflow-y-auto p-4 rounded-md border border-border bg-background/50 custom-scrollbar space-y-3">
                  {parsedBlocks.length === 0 ? (
                    <p className="text-xs text-muted-foreground italic">Belum ada konten untuk ditampilkan.</p>
                  ) : (
                    parsedBlocks.map((b, i) => <ContentBlockRenderer key={i} block={b} />)
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/10">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Batal</Button>
            <Button type="submit" size="sm" disabled={!title.trim() || isSubmitting} className="gap-1.5">
              <Save className="size-3.5" />
              {isSubmitting ? 'Menyimpan...' : 'Simpan Materi'}
            </Button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

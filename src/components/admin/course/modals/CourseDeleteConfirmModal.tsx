'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CourseDeleteConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  itemType: string;
  childrenCount?: number;
  onConfirm: () => Promise<void> | void;
}

export function CourseDeleteConfirmModal({
  isOpen, onClose, title, itemType, childrenCount = 0, onConfirm,
}: CourseDeleteConfirmModalProps) {
  const [mounted, setMounted] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const handleConfirm = async () => {
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } finally {
      setIsDeleting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-150" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="relative w-full max-w-md bg-card border border-border shadow-2xl rounded-2xl flex flex-col overflow-hidden animate-in zoom-in-95 duration-150" role="dialog" aria-modal="true">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/20">
          <div className="flex items-center gap-2 text-destructive">
            <Trash2 className="size-4" />
            <h2 className="text-base font-bold text-foreground">Hapus {itemType}</h2>
          </div>
          <Button variant="ghost" size="icon" className="size-8 rounded-lg" onClick={onClose}><X className="size-4" /></Button>
        </div>

        <div className="p-5 space-y-3">
          <p className="text-xs text-muted-foreground leading-relaxed">
            Apakah Anda yakin ingin menghapus {itemType.toLowerCase()} <span className="font-semibold text-foreground">&quot;{title}&quot;</span>? Tindakan ini tidak dapat dibatalkan.
          </p>

          {childrenCount > 0 && (
            <div className="flex items-start gap-2.5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <AlertTriangle className="size-4 shrink-0 mt-0.5" />
              <p>Menghapus ini juga akan menghapus <span className="font-bold">{childrenCount}</span> item di dalamnya.</p>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-border bg-muted/10">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isDeleting}>Batal</Button>
          <Button variant="destructive" size="sm" onClick={handleConfirm} disabled={isDeleting} className="gap-1.5 font-semibold">
            <Trash2 className="size-3.5" />
            {isDeleting ? 'Menghapus...' : `Hapus ${itemType}`}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

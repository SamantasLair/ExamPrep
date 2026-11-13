'use client';

import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { AlertCircle, Send } from 'lucide-react';
import type { QuizConfirmDialogProps } from './types';

export function QuizConfirmDialog({
  open,
  onOpenChange,
  answeredCount,
  totalQuestions,
  isSubmitting,
  onConfirm,
}: QuizConfirmDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="sm:max-w-md">
        <DialogHeader>
          <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center mb-1">
            <AlertCircle className="w-5 h-5 text-primary" />
          </div>
          <DialogTitle className="text-base font-semibold text-foreground">
            Konfirmasi Pengumpulan Kuis
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground leading-relaxed pt-1">
            {answeredCount < totalQuestions ? (
              <span>
                Anda baru menjawab <strong>{answeredCount}</strong> dari <strong>{totalQuestions}</strong> soal.
                Soal yang belum dijawab akan dihitung sebagai salah. Yakin ingin mengumpulkan sekarang?
              </span>
            ) : (
              <span>
                Seluruh {totalQuestions} soal telah dijawab. Nilai Anda akan dihitung langsung untuk penentu
                kelulusan bab ini.
              </span>
            )}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-0 pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="text-xs font-semibold border-border/80"
          >
            Periksa Kembali
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onConfirm}
            disabled={isSubmitting}
            className="text-xs font-semibold gap-1.5 shadow-xs"
          >
            <Send className="w-3.5 h-3.5" />
            {isSubmitting ? 'Mengumpulkan...' : 'Ya, Kumpulkan Sekarang'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

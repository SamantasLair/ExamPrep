'use client';

import {
  Dialog, DialogContent, DialogDescription, DialogFooter,
  DialogHeader, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';

export interface ExamSubmitDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  totalQuestions: number;
  answeredCount: number;
  flaggedCount: number;
  onSubmit: () => void;
  isSubmitting?: boolean;
}

export function ExamSubmitDialog({
  open,
  onOpenChange,
  totalQuestions,
  answeredCount,
  flaggedCount,
  onSubmit,
  isSubmitting = false,
}: ExamSubmitDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-md rounded-2xl p-6">
        <DialogHeader>
          <DialogTitle className="text-base font-semibold text-foreground">
            Konfirmasi Pengumpulan Ujian
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground pt-1 space-y-2">
            <span>Anda telah menjawab {answeredCount} dari {totalQuestions} butir soal yang tersedia.</span>
            {flaggedCount > 0 && (
              <span className="block font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 p-2.5 rounded-xl border border-amber-500/20">
                Perhatian: Masih ada {flaggedCount} butir soal yang ditandai ragu-ragu.
              </span>
            )}
            {answeredCount < totalQuestions && (
              <strong className="block text-destructive bg-destructive/10 p-2.5 rounded-xl border border-destructive/20 font-medium">
                Peringatan: Masih ada {totalQuestions - answeredCount} butir soal yang belum dijawab!
              </strong>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-0 mt-4">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
            className="rounded-xl text-xs font-medium"
          >
            Batal & Lanjutkan Ujian
          </Button>
          <Button
            variant="destructive"
            onClick={onSubmit}
            disabled={isSubmitting}
            className="rounded-xl text-xs font-semibold"
          >
            {isSubmitting ? 'Mengirim...' : 'Ya, Kumpulkan Ujian'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

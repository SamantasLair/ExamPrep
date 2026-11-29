'use client';

import React from 'react';
import { AlertCircle, ArrowLeft, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

export function ExamReviewLoadingGuard(): React.JSX.Element {
  return (
    <div className="min-h-screen flex items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-xs text-muted-foreground font-medium">Memuat pembahasan ujian...</p>
      </div>
    </div>
  );
}

export interface ExamReviewErrorGuardProps {
  error: string | null;
  onBackToHome?: () => void;
}

export function ExamReviewErrorGuard({
  error,
  onBackToHome,
}: ExamReviewErrorGuardProps): React.JSX.Element {
  const handleBack = () => {
    if (onBackToHome) {
      onBackToHome();
    } else if (typeof window !== 'undefined') {
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="max-w-md w-full text-center space-y-4 p-8 border border-border/70 rounded-2xl bg-card shadow-xs">
        <div className="w-12 h-12 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-semibold text-foreground">Akses Pembahasan Ditutup</h2>
        <p className="text-xs text-muted-foreground leading-relaxed">
          {error ||
            'Pembahasan untuk ujian ini belum dibuka atau telah dibatasi oleh pengajar. Silakan hubungi admin ujian jika ada pertanyaan.'}
        </p>
        <Button
          onClick={handleBack}
          className="rounded-xl text-xs font-semibold px-5 inline-flex items-center gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Beranda</span>
        </Button>
      </div>
    </div>
  );
}

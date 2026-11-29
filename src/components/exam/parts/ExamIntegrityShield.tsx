'use client';

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShieldAlert, Maximize2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useIsClient } from '@/hooks/useIsClient';

export interface ExamIntegrityShieldProps {
  violationCount: number;
  maxViolations: number;
  fullscreenRequired: boolean;
  isFullscreen: boolean;
  onRequestFullscreen: () => void;
  fullscreenDenied?: boolean;
  onContinueWithoutFullscreen?: () => void;
  isZenFocus?: boolean;
}

export function ExamIntegrityShield({
  violationCount,
  maxViolations,
  fullscreenRequired,
  isFullscreen,
  onRequestFullscreen,
  fullscreenDenied = false,
  onContinueWithoutFullscreen,
  isZenFocus = false,
}: ExamIntegrityShieldProps): React.JSX.Element | null {
  const mounted = useIsClient();

  const showBanner = violationCount > 0 && !isZenFocus;
  const showOverlay = fullscreenRequired && !isFullscreen;

  useEffect(() => {
    if (showOverlay && mounted && typeof document !== 'undefined') {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [showOverlay, mounted]);

  if (!showBanner && (!showOverlay || !mounted)) {
    return null;
  }

  const bannerContent = showBanner ? (
    <div
      role="alert"
      className="bg-destructive/10 text-destructive px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 border-b border-destructive/20 z-30 shrink-0"
    >
      <AlertTriangle className="w-4 h-4 shrink-0" />
      <span>
        Peringatan Integritas: Anda terdeteksi keluar dari ujian ({violationCount}/{maxViolations} kali). Jika melampaui batas, ujian akan dikumpulkan otomatis.
      </span>
    </div>
  ) : null;

  const overlayContent =
    showOverlay && mounted && typeof document !== 'undefined'
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="fullscreen-enforcement-title"
            className="fixed inset-0 z-[100] bg-background/90 backdrop-blur-xl flex flex-col items-center justify-center p-4 text-center"
          >
            <div className="bg-card border border-border p-6 rounded-2xl shadow-2xl max-w-md w-full flex flex-col items-center text-center">
              <div className="w-12 h-12 rounded-2xl bg-destructive/10 border border-destructive/20 flex items-center justify-center mb-4 text-destructive">
                <ShieldAlert className="w-6 h-6 animate-pulse" />
              </div>
              <h2
                id="fullscreen-enforcement-title"
                className="text-lg font-bold text-foreground mb-2"
              >
                Mode Layar Penuh Diwajibkan
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed mb-6">
                Ujian ini mengaktifkan protokol integritas ketat. Anda wajib berada
                dalam mode layar penuh untuk melanjutkan pengerjaan soal.
              </p>
              <Button
                type="button"
                onClick={onRequestFullscreen}
                className="w-full h-10 rounded-xl font-semibold text-xs flex items-center justify-center gap-2"
              >
                <Maximize2 className="w-4 h-4" />
                Aktifkan Layar Penuh
              </Button>
              {fullscreenDenied && onContinueWithoutFullscreen && (
                <div className="mt-3 w-full space-y-2">
                  <p className="text-[11px] text-amber-700 dark:text-amber-300">
                    Browser menolak atau tidak mendukung mode layar penuh otomatis.
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={onContinueWithoutFullscreen}
                    className="w-full h-9 rounded-xl font-medium text-xs"
                  >
                    Lanjutkan Tanpa Layar Penuh
                  </Button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      {bannerContent}
      {overlayContent}
    </>
  );
}

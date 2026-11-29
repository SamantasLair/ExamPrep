'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface EditorialToastProps {
  message: string | null;
  onClear: () => void;
  isError?: boolean;
}

export function EditorialToast({ message, onClear, isError }: EditorialToastProps) {
  const isClient = useIsClient();
  if (!isClient || !message) return null;

  const isDestructive = isError || /gagal|error|salah|peringatan/i.test(message);

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 rounded-xl bg-white border border-[#E6E4DD] shadow-lg text-xs font-medium text-zinc-900 animate-in fade-in slide-in-from-bottom-2 duration-200 pointer-events-auto"
    >
      {isDestructive ? (
        <AlertCircle className="w-4 h-4 text-destructive shrink-0" aria-hidden="true" />
      ) : (
        <CheckCircle2 className="w-4 h-4 text-[#1F5138] shrink-0" aria-hidden="true" />
      )}
      <span className="max-w-xs truncate">{message}</span>
      <button
        type="button"
        onClick={onClear}
        className="ml-1 p-0.5 rounded-md text-zinc-400 hover:text-zinc-700 hover:bg-[#F1EFEA] transition-colors"
        aria-label="Tutup notifikasi"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    </div>,
    document.body
  );
}

'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { FileEdit, Trash2, Maximize2, Minus, X, Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ExamScratchpadModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  minimized: boolean;
  onToggleMinimize: () => void;
  text: string;
  onChangeText: (text: string) => void;
}

export function ExamScratchpadModal({
  open,
  onOpenChange,
  minimized,
  onToggleMinimize,
  text,
  onChangeText,
}: ExamScratchpadModalProps) {
  const mounted = useIsClient();

  if (!open || !mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className={cn(
        "fixed bottom-16 sm:bottom-4 right-2 sm:right-4 z-40 bg-card/95 backdrop-blur-md border border-border/80 shadow-2xl rounded-2xl flex flex-col transition-all duration-200 overflow-hidden",
        minimized
          ? "w-72 h-12"
          : "w-[94vw] sm:w-96 md:w-[420px] h-[340px] sm:h-[380px]"
      )}
    >
      <div className="h-11 px-4 border-b border-border/60 bg-muted/30 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center gap-2 min-w-0">
          <FileEdit className="w-4 h-4 text-primary shrink-0" />
          <span className="text-xs font-semibold text-foreground truncate">
            Lembar Coretan & Rumus
          </span>
          <span className="text-[10px] font-mono text-muted-foreground hidden sm:inline">[S]</span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!minimized && text && (
            <Button
              size="sm"
              variant="ghost"
              onClick={() => onChangeText('')}
              className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive rounded-lg"
              title="Bersihkan coretan"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          )}

          <Button
            size="sm"
            variant="ghost"
            onClick={onToggleMinimize}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground rounded-lg"
            title={minimized ? "Perbesar Lembar Coretan" : "Perkecil Lembar Coretan"}
          >
            {minimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minus className="w-3.5 h-3.5" />}
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={() => onOpenChange(false)}
            className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground rounded-lg"
            title="Tutup Lembar Coretan"
          >
            <X className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>

      {!minimized && (
        <div className="flex-1 flex flex-col p-3 overflow-hidden">
          <Textarea
            value={text}
            onChange={(e) => onChangeText(e.target.value)}
            placeholder="Tulis hitungan rumus, coret eliminasi opsi, atau catatan di sini. Tersimpan otomatis..."
            spellCheck={false}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            className="flex-1 text-xs leading-relaxed resize-none p-3 rounded-xl border-border/80 focus:border-primary bg-background/80 custom-scrollbar font-mono"
            autoFocus
          />
          <div className="flex items-center justify-between pt-2 px-1 text-[11px] text-muted-foreground shrink-0">
            <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
              <Check className="w-3 h-3 stroke-[2.5]" />
              Tersimpan Otomatis
            </span>
            <span>{text.length} karakter</span>
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}

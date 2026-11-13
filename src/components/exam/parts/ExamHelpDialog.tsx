'use client';

import {
  Dialog, DialogContent, DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { HelpCircle } from 'lucide-react';

export interface ExamHelpDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ExamHelpDialog({
  open,
  onOpenChange,
}: ExamHelpDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-lg p-0 rounded-2xl overflow-hidden border-border/80 shadow-2xl">
        <div className="px-6 py-4 border-b border-border/60 flex items-center justify-between bg-muted/20">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-4 h-4 text-primary" />
            <DialogTitle className="text-base font-semibold text-foreground">
              Pintasan Keyboard (Ergonomi Alami)
            </DialogTitle>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="h-8 px-3 rounded-xl text-xs font-semibold"
          >
            Tutup
          </Button>
        </div>

        <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto custom-scrollbar text-xs">
          <div className="space-y-2">
            <div className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground">Pengerjaan & Jawaban</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Pilih Jawaban A - E</span>
                <div className="flex gap-1 font-mono text-[11px]">
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">A</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">E</kbd>
                </div>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Pilih Opsi 1 - 5</span>
                <div className="flex gap-1 font-mono text-[11px]">
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">1</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">5</kbd>
                </div>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Tandai / Batal Ragu</span>
                <kbd className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30 font-bold font-mono text-[11px]">F</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Lompat Soal Kosong</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">J</kbd>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground">Navigasi Soal</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Soal Sebelumnya</span>
                <div className="flex gap-1 font-mono text-[11px]">
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">&larr;</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">P</kbd>
                </div>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Soal Selanjutnya</span>
                <div className="flex gap-1 font-mono text-[11px]">
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">&rarr;</kbd>
                  <kbd className="px-1.5 py-0.5 rounded bg-card border border-border/80 font-bold">N</kbd>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="font-semibold text-foreground text-xs uppercase tracking-wider text-muted-foreground">Alat Kognitif & Utilitas</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Aksi HUD Cepat</span>
                <kbd className="px-2 py-0.5 rounded bg-primary/10 text-primary border border-primary/30 font-bold font-mono text-[11px]">K / Ctrl+K</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Lembar Coretan PiP</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">S / C</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Daftar Nomor Soal</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">Q / G</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Sembunyikan Timer</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">T</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Siklus Rasio Split</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">V</kbd>
              </div>
              <div className="flex items-center justify-between p-2 rounded-xl bg-muted/40 border border-border/60">
                <span className="text-muted-foreground">Tutup Semua Modal</span>
                <kbd className="px-2 py-0.5 rounded bg-card border border-border/80 font-bold font-mono text-[11px]">ESC</kbd>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

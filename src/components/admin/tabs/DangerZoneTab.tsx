'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AlertTriangle, Database, Trash2, RotateCcw } from 'lucide-react';

interface DangerZoneTabProps {
  onExecuteWipe: (action: string) => Promise<void>;
  isSaving: boolean;
}

const ACTION_LABELS: Record<string, string> = {
  WIPE_QUESTIONS: 'Kosongkan Seluruh Bank Soal',
  WIPE_TESTS: 'Kosongkan Seluruh Daftar Ujian',
  WIPE_ATTEMPTS: 'Hapus Riwayat Nilai Siswa',
  WIPE_STUDENTS: 'Hapus Seluruh Data Siswa',
  WIPE_LOCAL: 'Bersihkan Cache Offline & Dexie Storage',
  WIPE_ALL: 'Reset Total Basis Data (Semua Entitas)',
};

export function DangerZoneTab({ onExecuteWipe, isSaving }: DangerZoneTabProps) {
  const [dangerAction, setDangerAction] = useState<string | null>(null);
  const [dangerConfirmText, setDangerConfirmText] = useState('');

  const handleRunWipe = async (action: string) => {
    await onExecuteWipe(action);
    setDangerAction(null);
    setDangerConfirmText('');
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Standardized Editorial Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-destructive whitespace-nowrap flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-destructive" /> Danger Zone &amp; Reset Sistem
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            (Pembersihan Database &amp; Storage)
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Left Column: Targeted Deletion */}
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 border border-[#E6E4DD] rounded-xl bg-card shadow-2xs">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-2 text-foreground">
              <Database className="w-4 h-4 text-[#1F5138]" /> Pembersihan Parsial
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Tindakan ini akan menghapus entitas tertentu secara permanen dan tidak dapat dibatalkan.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <Button
                variant="outline"
                className="h-9 border-destructive/30 text-destructive hover:bg-destructive hover:text-white justify-start text-xs rounded-lg"
                onClick={() => { setDangerAction('WIPE_QUESTIONS'); setDangerConfirmText(''); }}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Kosongkan Bank Soal
              </Button>
              <Button
                variant="outline"
                className="h-9 border-destructive/30 text-destructive hover:bg-destructive hover:text-white justify-start text-xs rounded-lg"
                onClick={() => { setDangerAction('WIPE_TESTS'); setDangerConfirmText(''); }}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Kosongkan Daftar Ujian
              </Button>
              <Button
                variant="outline"
                className="h-9 border-destructive/30 text-destructive hover:bg-destructive hover:text-white justify-start text-xs rounded-lg"
                onClick={() => { setDangerAction('WIPE_ATTEMPTS'); setDangerConfirmText(''); }}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Hapus Riwayat Nilai
              </Button>
              <Button
                variant="outline"
                className="h-9 border-destructive/30 text-destructive hover:bg-destructive hover:text-white justify-start text-xs rounded-lg"
                onClick={() => { setDangerAction('WIPE_STUDENTS'); setDangerConfirmText(''); }}
              >
                <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Hapus Semua Siswa
              </Button>
              <Button
                variant="outline"
                className="h-9 border-destructive/30 text-destructive hover:bg-destructive hover:text-white justify-start text-xs rounded-lg col-span-1 sm:col-span-2"
                onClick={() => { setDangerAction('WIPE_LOCAL'); setDangerConfirmText(''); }}
              >
                <RotateCcw className="w-3.5 h-3.5 mr-1.5" /> Bersihkan Cache Offline &amp; Storage Lokal
              </Button>
            </div>
          </div>

          {dangerAction && dangerAction !== 'WIPE_ALL' && (
            <div className="p-4 bg-destructive/5 rounded-xl border border-destructive/30 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <Label className="text-destructive font-bold text-xs uppercase tracking-wider">
                  Konfirmasi Tindakan: {ACTION_LABELS[dangerAction] || dangerAction}
                </Label>
                <Button size="xs" variant="ghost" onClick={() => setDangerAction(null)} className="h-6 text-xs text-muted-foreground hover:text-foreground">
                  Batal
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Ketik kata <strong className="font-mono bg-destructive/15 text-destructive px-1.5 py-0.5 rounded border border-destructive/20">WIPE CLEAN</strong> di bawah untuk mengeksekusi:
              </p>
              <div className="flex flex-col sm:flex-row gap-2">
                <Input
                  value={dangerConfirmText}
                  onChange={e => setDangerConfirmText(e.target.value)}
                  placeholder="Ketik WIPE CLEAN..."
                  className="h-8 text-xs font-mono bg-background border-destructive/40 focus-visible:ring-destructive rounded-lg flex-1"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={dangerConfirmText !== 'WIPE CLEAN' || isSaving}
                  onClick={() => handleRunWipe(dangerAction)}
                  className="h-8 text-xs font-semibold rounded-lg shrink-0"
                >
                  {isSaving ? 'Menghapus...' : 'Eksekusi Penghapusan'}
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Factory Reset */}
        <div className="space-y-4">
          <div className="p-5 border border-destructive/40 rounded-xl bg-destructive/5 shadow-2xs">
            <h3 className="text-sm font-semibold flex items-center gap-2 mb-2 text-destructive">
              <AlertTriangle className="w-4 h-4 text-destructive" /> Reset Pabrik Total
            </h3>
            <p className="text-xs text-muted-foreground mb-4">
              Mengembalikan sistem ke kondisi awal bawaan. Menghapus seluruh sesi ujian, hasil siswa, dan bank soal secara menyeluruh.
            </p>
            <Button
              variant="destructive"
              className="w-full h-9 text-xs font-semibold rounded-lg"
              onClick={() => { setDangerAction('WIPE_ALL'); setDangerConfirmText(''); }}
            >
              Reset Total Sistem
            </Button>
          </div>

          {dangerAction === 'WIPE_ALL' && (
            <div className="p-4 bg-destructive/10 rounded-xl border border-destructive/50 space-y-3 animate-in fade-in duration-200">
              <div className="flex items-center justify-between">
                <Label className="text-destructive font-bold text-xs uppercase tracking-wider">
                  Konfirmasi Reset Total
                </Label>
                <Button size="xs" variant="ghost" onClick={() => setDangerAction(null)} className="h-6 text-xs text-muted-foreground hover:text-foreground">
                  Batal
                </Button>
              </div>
              <p className="text-xs text-muted-foreground">
                Ketik kata <strong className="font-mono bg-destructive/20 text-destructive px-1.5 py-0.5 rounded border border-destructive/30">RESET TOTAL</strong> untuk mengonfirmasi:
              </p>
              <div className="space-y-2">
                <Input
                  value={dangerConfirmText}
                  onChange={e => setDangerConfirmText(e.target.value)}
                  placeholder="Ketik RESET TOTAL..."
                  className="h-8 text-xs font-mono bg-background border-destructive/50 focus-visible:ring-destructive rounded-lg w-full"
                />
                <Button
                  variant="destructive"
                  size="sm"
                  disabled={dangerConfirmText !== 'RESET TOTAL' || isSaving}
                  onClick={() => handleRunWipe('WIPE_ALL')}
                  className="w-full h-8 text-xs font-semibold rounded-lg"
                >
                  {isSaving ? 'Mereset Sistem...' : 'Konfirmasi Reset Total'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

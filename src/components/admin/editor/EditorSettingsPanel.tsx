'use client';

import React from 'react';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FileText, Calendar, CheckCircle2, HelpCircle } from 'lucide-react';

interface EditorSettingsPanelProps {
  examTitle: string;
  setExamTitle: (val: string) => void;
  examDescription: string;
  setExamDescription: (val: string) => void;
  duration: number;
  setDuration: (val: number) => void;
  passingGrade: number;
  setPassingGrade: (val: number) => void;
  startAt: string;
  setStartAt: (val: string) => void;
  endAt: string;
  setEndAt: (val: string) => void;
  isDaily: boolean;
  handleDailyToggle: (val: boolean) => void;
  showAnswer: boolean;
  setShowAnswer: (val: boolean) => void;
  immediateFeedback: boolean;
  setImmediateFeedback: (val: boolean) => void;
  enableProctoring: boolean;
  setEnableProctoring: (val: boolean) => void;
  enableTipPenalty: boolean;
  setEnableTipPenalty: (val: boolean) => void;
  penaltyTheoryConfig: string;
  setPenaltyTheoryConfig: (val: string) => void;
  penaltyPracticeConfig: string;
  setPenaltyPracticeConfig: (val: string) => void;
}

export function EditorSettingsPanel({
  examTitle,
  setExamTitle,
  examDescription,
  setExamDescription,
  duration,
  setDuration,
  passingGrade,
  setPassingGrade,
  startAt,
  setStartAt,
  endAt,
  setEndAt,
  isDaily,
  handleDailyToggle,
  showAnswer,
  setShowAnswer,
  immediateFeedback,
  setImmediateFeedback,
  enableProctoring,
  setEnableProctoring,
  enableTipPenalty,
  setEnableTipPenalty,
  penaltyTheoryConfig,
  setPenaltyTheoryConfig,
  penaltyPracticeConfig,
  setPenaltyPracticeConfig,
}: EditorSettingsPanelProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 mb-8 animate-in slide-in-from-top-4 duration-500">
      {/* 1: Identitas Ujian */}
      <Card className="p-5 shadow-sm space-y-4 hover:border-primary/30 transition-colors border-border/60">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b border-border/50 pb-3">
          <FileText className="w-4 h-4" /> Identitas Dasar
        </h3>
        <div className="space-y-2">
          <Label htmlFor="exam-title" className="text-xs font-bold text-muted-foreground">Judul Ujian</Label>
          <Input id="exam-title" placeholder="Cth: Ujian Harian" value={examTitle} onChange={(e) => setExamTitle(e.target.value)} className="h-10 text-sm bg-muted/30 focus-visible:bg-background" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="exam-desc" className="text-xs font-bold text-muted-foreground">Deskripsi Singkat (Opsional)</Label>
          <Textarea id="exam-desc" placeholder="Instruksi tambahan untuk siswa..." value={examDescription} onChange={(e) => setExamDescription(e.target.value)} className="min-h-[80px] text-sm bg-muted/30 focus-visible:bg-background resize-none" />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="duration" className="text-xs font-bold text-muted-foreground">Durasi (m)</Label>
            <Input id="duration" type="number" min={1} value={duration} onChange={(e) => setDuration(Number(e.target.value))} className="h-10 text-sm bg-muted/30 focus-visible:bg-background" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="kkm" className="text-xs font-bold text-muted-foreground">KKM</Label>
            <Input id="kkm" type="number" min={0} max={100} value={passingGrade} onChange={(e) => setPassingGrade(Number(e.target.value))} className="h-10 text-sm bg-muted/30 focus-visible:bg-background" />
          </div>
        </div>
      </Card>

      {/* 2: Akses & Penjadwalan */}
      <Card className="p-5 shadow-sm space-y-4 hover:border-primary/30 transition-colors border-border/60">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b border-border/50 pb-3">
          <Calendar className="w-4 h-4" /> Penjadwalan
        </h3>
        <div className="space-y-2">
          <Label htmlFor="start-at" className="text-xs font-bold text-muted-foreground">Waktu Mulai</Label>
          <Input id="start-at" type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} disabled={isDaily} className="h-10 text-sm bg-muted/30 focus-visible:bg-background disabled:opacity-50" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="end-at" className="text-xs font-bold text-muted-foreground">Waktu Selesai</Label>
          <Input id="end-at" type="datetime-local" value={endAt} onChange={(e) => setEndAt(e.target.value)} disabled={isDaily} className="h-10 text-sm bg-muted/30 focus-visible:bg-background disabled:opacity-50" />
        </div>
        <label className="flex items-center justify-between p-3 bg-primary/5 rounded-xl border border-primary/20 cursor-pointer hover:bg-primary/10 transition-colors mt-2">
          <span className="text-xs font-bold text-primary">Setel Sebagai Ujian Harian</span>
          <input type="checkbox" checked={isDaily} onChange={(e) => handleDailyToggle(e.target.checked)} className="h-4 w-4 rounded border-primary text-primary accent-primary" />
        </label>
      </Card>

      {/* 3: Jawaban & Feedback */}
      <Card className="p-5 shadow-sm space-y-4 hover:border-primary/30 transition-colors border-border/60">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b border-border/50 pb-3">
          <CheckCircle2 className="w-4 h-4" /> Feedback & Review
        </h3>
        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-border/50 bg-muted/10 hover:bg-muted/30 hover:border-primary/30 transition-all">
          <input type="checkbox" checked={showAnswer} onChange={(e) => setShowAnswer(e.target.checked)} className="mt-1 h-4 w-4 rounded accent-primary" />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-none">Tampilkan Kunci</span>
            <span className="text-xs text-muted-foreground leading-tight">Berikan akses review komprehensif di akhir ujian.</span>
          </div>
        </label>
        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-border/50 bg-muted/10 hover:bg-muted/30 hover:border-primary/30 transition-all">
          <input type="checkbox" checked={immediateFeedback} onChange={(e) => setImmediateFeedback(e.target.checked)} className="mt-1 h-4 w-4 rounded accent-primary" />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-none">Feedback Instan</span>
            <span className="text-xs text-muted-foreground leading-tight">Munculkan animasi benar/salah saat memilih jawaban.</span>
          </div>
        </label>
        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-border/50 bg-muted/10 hover:bg-muted/30 hover:border-primary/30 transition-all">
          <input type="checkbox" checked={enableProctoring} onChange={(e) => setEnableProctoring(e.target.checked)} className="mt-1 h-4 w-4 rounded accent-primary" />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-none">Proctoring Anti-Pindah Tab</span>
            <span className="text-xs text-muted-foreground leading-tight">Batas 3x pelanggaran fokus sebelum auto-submit.</span>
          </div>
        </label>
      </Card>

      {/* 4: Pengaturan Bantuan Tips (AI) */}
      <Card className="p-5 shadow-sm space-y-4 hover:border-primary/30 transition-colors border-border/60">
        <h3 className="text-xs font-black uppercase tracking-widest flex items-center gap-2 text-primary border-b border-border/50 pb-3">
          <HelpCircle className="w-4 h-4" /> Penalti AI Tips
        </h3>
        <label className="flex items-start gap-3 cursor-pointer p-3 rounded-xl border border-border/50 bg-muted/10 hover:bg-muted/30 hover:border-primary/30 transition-all mb-4">
          <input type="checkbox" checked={enableTipPenalty} onChange={(e) => setEnableTipPenalty(e.target.checked)} className="mt-1 h-4 w-4 rounded accent-primary" />
          <div className="flex flex-col gap-1">
            <span className="text-sm font-bold leading-none">Aktifkan Pengurangan Nilai</span>
            <span className="text-xs text-muted-foreground leading-tight">Pengurangan persentase spesifik tiap tips.</span>
          </div>
        </label>
        <div className="grid grid-cols-2 gap-3 transition-opacity" style={{ opacity: enableTipPenalty ? 1 : 0.4 }}>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">Teori (%)</Label>
            <Input value={penaltyTheoryConfig} onChange={(e) => setPenaltyTheoryConfig(e.target.value)} placeholder="10, 15..." className="h-10 text-xs bg-muted/30 font-mono" disabled={!enableTipPenalty} />
          </div>
          <div className="space-y-2">
            <Label className="text-xs font-bold text-muted-foreground">Praktik (%)</Label>
            <Input value={penaltyPracticeConfig} onChange={(e) => setPenaltyPracticeConfig(e.target.value)} placeholder="15, 20..." className="h-10 text-xs bg-muted/30 font-mono" disabled={!enableTipPenalty} />
          </div>
        </div>
      </Card>
    </div>
  );
}

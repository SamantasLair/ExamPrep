'use client';

import React from 'react';
import type { TestRow } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { FileText, Plus, Clock, Target, LineChart, Link as LinkIcon, Eye, Edit2, Trash2, ShieldCheck, Compass } from 'lucide-react';

interface TestsTabProps {
  testList: TestRow[];
  onCreateNew: () => void;
  onEdit: (test: TestRow) => void;
  onDelete: (testId: string) => void;
  onAnalytics: (testId: string) => void;
  onCopyLink: (testId: string) => void;
}

export function TestsTab({ testList, onCreateNew, onEdit, onDelete, onAnalytics, onCopyLink }: TestsTabProps) {
  return (
    <div className="flex-1 animate-in fade-in slide-in-from-bottom-4 duration-500 space-y-4 text-left">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">Daftar Ujian Aktif</h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">({testList.length} Sesi Terdaftar)</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={onCreateNew} className="bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg">
            <Plus className="w-3.5 h-3.5" /> Buat Ujian Baru
          </Button>
        </div>
      </div>

      {testList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl bg-card">
          <FileText className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-serif font-bold text-foreground">Belum ada ujian yang dibuat</h3>
          <p className="text-xs text-muted-foreground mb-4">Mulai rakit sesi ujian pertama Anda dengan editor markdown atau AI Prompt.</p>
          <Button onClick={onCreateNew} variant="outline" className="gap-1.5 rounded-lg text-xs font-medium border-[#E6E4DD] hover:bg-[#F1EFEA]">
            <Plus className="w-3.5 h-3.5" /> Buat Ujian
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {testList.map((test) => {
            const isDaily = !test.start_at && !test.end_at;
            const isStrict = test.enable_proctoring !== false;
            return (
              <Card key={test.id} className="group border border-[#E6E4DD] bg-card rounded-xl shadow-2xs hover:shadow-xs hover:border-[#23533B]/40 transition-all duration-200 overflow-hidden flex flex-col justify-between">
                <div>
                  <CardHeader className="p-4 border-b border-[#E6E4DD]/60 bg-[#FBFBF9] pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <CardTitle className="font-serif font-bold text-base leading-snug text-foreground line-clamp-2">{test.title}</CardTitle>
                      <span className={`text-[10px] font-mono font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md border shrink-0 ${isDaily ? 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20' : 'bg-muted/60 text-muted-foreground border-border/60'}`}>
                        {isDaily ? 'HARIAN' : 'TERJADWAL'}
                      </span>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 space-y-3.5">
                    <div className="grid grid-cols-3 gap-2 text-xs py-1">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] uppercase font-mono font-semibold text-muted-foreground tracking-wider">Durasi</span>
                        <span className="font-mono font-bold tabular-nums text-foreground flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 text-[#1F5138]" /> {test.duration_minutes}m
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] uppercase font-mono font-semibold text-muted-foreground tracking-wider">KKM</span>
                        <span className="font-mono font-bold tabular-nums text-foreground flex items-center gap-1">
                          <Target className="w-3.5 h-3.5 text-[#1F5138]" /> {test.passing_grade}
                        </span>
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span className="text-[10px] uppercase font-mono font-semibold text-muted-foreground tracking-wider">Pengawasan</span>
                        <span className="text-[11px] font-medium text-foreground flex items-center gap-1">
                          {isStrict ? <><ShieldCheck className="w-3.5 h-3.5 text-[#1F5138]" /><span>Ketat</span></> : <><Compass className="w-3.5 h-3.5 text-muted-foreground" /><span className="text-muted-foreground">Mandiri</span></>}
                        </span>
                      </div>
                    </div>
                    {(test.start_at || test.end_at) && (
                      <div className="bg-[#F8F7F4] p-2.5 rounded-lg text-xs space-y-1.5 border border-[#E6E4DD]">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground font-medium">Mulai:</span>
                          <span className="font-mono font-semibold text-foreground">{test.start_at ? new Date(test.start_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                        </div>
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="text-muted-foreground font-medium">Selesai:</span>
                          <span className="font-mono font-semibold text-foreground">{test.end_at ? new Date(test.end_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}</span>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </div>
                <div className="p-3 border-t border-[#E6E4DD]/70 bg-[#FBFBF9] flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-[#1F5138] hover:bg-[#E6F2EC] gap-1 font-medium rounded-lg text-xs" onClick={() => onAnalytics(test.id)} title="Analisis Butir Soal">
                      <LineChart className="w-3.5 h-3.5" /><span className="text-[11px] hidden sm:inline">Analitik</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-[#F1EFEA] gap-1 font-medium rounded-lg text-xs" onClick={() => onCopyLink(test.id)} title="Salin Tautan Ujian">
                      <LinkIcon className="w-3.5 h-3.5" /><span className="text-[11px] hidden sm:inline">Salin</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-muted-foreground hover:text-foreground hover:bg-[#F1EFEA] gap-1 font-medium rounded-lg text-xs" onClick={() => window.open(`/exam/${test.id}`, '_blank')} title="Pratinjau Ujian">
                      <Eye className="w-3.5 h-3.5" /><span className="text-[11px] hidden sm:inline">Lihat</span>
                    </Button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button size="sm" variant="outline" className="h-7 px-2.5 gap-1 border-[#E6E4DD] bg-white hover:bg-[#F1EFEA] text-foreground font-medium rounded-lg text-xs shadow-2xs" onClick={() => onEdit(test)}>
                      <Edit2 className="w-3 h-3" /><span>Edit</span>
                    </Button>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0 border border-transparent text-zinc-400 hover:text-destructive hover:bg-destructive/10 hover:border-destructive/20 rounded-lg" onClick={() => onDelete(test.id)} title="Hapus Ujian">
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

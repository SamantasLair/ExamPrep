'use client';

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, User, Calendar, RefreshCw } from 'lucide-react';
import type { AttemptRow, TestRow, StudentRow } from '@/lib/types';
import type { AttemptListItem } from '@/viewmodels/admin/useAdminAttempts';

export type AttemptWithRelations = AttemptListItem | (AttemptRow & { tests?: TestRow | null; students?: StudentRow | null });

interface AttemptsTabProps {
  attemptList: AttemptListItem[] | AttemptWithRelations[];
  onRefresh: () => void;
}

export function AttemptsTab({ attemptList, onRefresh }: AttemptsTabProps) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Standardized Editorial Header Row */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
            Riwayat Pengerjaan Siswa
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            ({attemptList.length} Sesi Terdata)
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={onRefresh}
            className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Segarkan Data
          </Button>
        </div>
      </div>

      {attemptList.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border border-dashed border-[#E6E4DD] rounded-xl bg-card">
          <FileText className="w-12 h-12 text-muted-foreground/40 mb-3" />
          <h3 className="text-base font-serif font-bold text-foreground">Belum ada peserta ujian</h3>
          <p className="text-xs text-muted-foreground">Riwayat pengerjaan siswa akan otomatis muncul di sini setelah ujian disubmit.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {attemptList.map((att) => (
            <Card key={att.id} className="border border-[#E6E4DD] bg-card rounded-xl shadow-2xs hover:shadow-xs hover:border-[#23533B]/40 transition-all duration-200 overflow-hidden flex flex-col justify-between">
              <CardHeader className="p-3.5 border-b border-[#E6E4DD] bg-[#F8F7F4] pb-2.5">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-sm font-semibold tracking-tight text-foreground line-clamp-2 leading-snug">
                    {att.tests?.title || 'Ujian Dihapus'}
                  </CardTitle>
                  {att.status === 'finished' ? (
                    <Badge variant="outline" className="text-[10px] font-semibold bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20 shrink-0 rounded-md">
                      Selesai
                    </Badge>
                  ) : (
                    <Badge variant="secondary" className="text-[10px] font-semibold shrink-0 rounded-md">
                      Berjalan
                    </Badge>
                  )}
                </div>
              </CardHeader>

              <CardContent className="p-4 flex-1 flex flex-col justify-center items-center py-6 bg-card relative overflow-hidden">
                <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground mb-1">Total Skor</span>
                <span className={`text-5xl font-bold tracking-tighter tabular-nums ${att.score && att.score >= 70 ? 'text-[#1F5138]' : att.score && att.score > 0 ? 'text-destructive' : 'text-foreground'}`}>
                  {att.score ?? '-'}
                </span>
              </CardContent>

              <div className="p-3 border-t border-[#E6E4DD] bg-[#F8F7F4] flex flex-col gap-1 text-xs text-muted-foreground font-medium">
                <div className="flex items-center gap-1.5 truncate">
                  <User className="w-3.5 h-3.5 text-[#1F5138] shrink-0" />
                  <span className="truncate">Peserta: <strong className="font-semibold text-foreground">{att.student_id || 'Anonim'}</strong></span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#1F5138] shrink-0" />
                  <span>Selesai: <strong className="font-semibold text-foreground">{att.finished_at ? new Date(att.finished_at).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '-'}</strong></span>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

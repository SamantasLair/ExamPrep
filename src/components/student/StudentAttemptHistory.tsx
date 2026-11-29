'use client';

import React from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import type { EnrichedAttempt } from '@/viewmodels/useStudentDashboardVM';

interface StudentAttemptHistoryProps {
  attempts: EnrichedAttempt[];
}

export function StudentAttemptHistory({ attempts }: StudentAttemptHistoryProps) {
  const router = useRouter();

  return (
    <Card className="rounded-xl border border-[#E6E4DD] bg-white flex flex-col h-full lg:max-h-[465px] overflow-hidden shadow-2xs">
      <CardHeader className="bg-[#F1EFEA] border-b border-[#E6E4DD] p-3.5 sm:p-4 flex flex-row items-center justify-between shrink-0">
        <CardTitle className="font-serif text-sm font-bold text-zinc-900">
          Riwayat Ujian
        </CardTitle>
        <Badge variant="outline" className="text-[11px] font-mono font-medium border-[#E6E4DD] bg-white text-zinc-700 rounded-md">
          {attempts.length} Selesai
        </Badge>
      </CardHeader>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 space-y-2.5">
        {attempts.map((att) => {
          const isPassing = att.score >= (att.tests?.passing_grade || 70);
          return (
            <div
              key={att.id}
              className="p-3.5 rounded-lg border border-[#E6E4DD] bg-white hover:border-[#23533B]/40 hover:bg-[#F1EFEA]/30 transition-all flex items-center justify-between gap-3"
            >
              <div className="min-w-0 flex-1">
                <h3 className="font-serif font-bold text-xs text-zinc-900 truncate">{att.tests?.title || 'Unknown'}</h3>
                <p className="text-[11px] font-sans text-zinc-500 mt-0.5">
                  {att.finished_at ? new Date(att.finished_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                </p>
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-md ${isPassing ? 'bg-[#E6F2EC] text-[#1F5138]' : 'bg-red-50 text-red-700'}`}>
                    KKM {att.tests?.passing_grade || 70}
                  </span>
                  {Number((att as unknown as Record<string, unknown>).violation_count) > 0 ? (
                    <span className="text-[10px] font-mono font-semibold bg-red-50 text-red-700 px-1.5 py-0.5 rounded-md">
                      {String((att as unknown as Record<string, unknown>).violation_count)} Pelanggaran
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono font-semibold bg-[#E6F2EC] text-[#1F5138] px-1.5 py-0.5 rounded-md">
                      Integritas Aman
                    </span>
                  )}
                  {Boolean((att as unknown as Record<string, unknown>).offline_sync_at) && (
                    <span className="text-[10px] font-mono font-semibold bg-[#FFF3E6] text-[#B45309] px-1.5 py-0.5 rounded-md">
                      Offline Sync
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2 shrink-0">
                <span className={`text-lg font-mono font-bold tabular-nums ${isPassing ? 'text-[#1F5138]' : 'text-red-700'}`}>
                  {att.score}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => router.push(`/exam/${att.test_id}/review?attemptId=${att.id}`)}
                  className="h-7 px-2.5 text-[11px] font-semibold rounded-lg border-[#E6E4DD] text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA] cursor-pointer"
                >
                  Review
                </Button>
              </div>
            </div>
          );
        })}

        {attempts.length === 0 && (
          <div className="p-8 text-center text-xs text-zinc-500 font-sans">
            Belum ada riwayat ujian yang tercatat.
          </div>
        )}
      </div>
    </Card>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import { Play, RotateCcw, BookOpen, Clock } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ExamPackageItem } from './types';

interface StudentExamCardProps {
  exam: ExamPackageItem;
  onResetSession?: (examId: string) => void;
}

export function StudentExamCard({ exam, onResetSession }: StudentExamCardProps) {
  const isNotStarted = exam.state === 'not_started';
  const isInProgress = exam.state === 'in_progress';
  const progressVal = exam.progressPercent ?? (isNotStarted ? 0 : 40);

  return (
    <div className="bg-white border border-[#E6E4DD] rounded-xl p-5 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-[#23533B]/40 transition-all duration-200">
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <span className={cn("text-[11px] font-medium px-2.5 py-0.5 rounded-md", exam.badgeType === 'scheduled' ? "bg-[#E6F2EC] text-[#1F5138] border border-[#23533B]/20 font-semibold" : "bg-[#F1EFEA] text-zinc-700")}>
            {exam.badgeLabel}
          </span>
          <div className="flex items-center gap-1.5 font-mono text-xs text-zinc-500 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-zinc-400" />
            <span>{exam.durationMinutes}m • {exam.totalQuestions} Soal</span>
          </div>
        </div>

        <div>
          <h2 className="font-serif text-lg font-bold text-zinc-900 leading-snug line-clamp-2">{exam.title}</h2>
          <p className="text-xs text-zinc-600 mt-1.5 line-clamp-2 leading-relaxed">{exam.description}</p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {exam.tags.map((tag) => (
            <span key={tag} className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-700">{tag}</span>
          ))}
        </div>
      </div>

      <div className="space-y-3.5 pt-4 mt-4 border-t border-[#F1EFEA]">
        <div className="space-y-1.5">
          <div className="w-full bg-[#E6E4DD] h-1.5 rounded-full overflow-hidden">
            <div className="h-full bg-[#23533B] rounded-full transition-all duration-300" style={{ width: `${progressVal}%` }} />
          </div>

          <div className="flex items-center justify-between text-xs pt-0.5">
            {isNotStarted ? (
              <>
                <span className="font-mono text-zinc-500">Status: Belum Dikerjakan (0/{exam.totalQuestions} Soal)</span>
                <span className="font-mono text-zinc-700 font-semibold">KKM: {exam.kkm}</span>
              </>
            ) : isInProgress ? (
              <>
                <span className="font-mono text-zinc-700 font-medium">Sesi Tersimpan: {exam.answeredCount ?? 30}/{exam.totalQuestions} Soal • {progressVal}%</span>
                <span className="bg-[#E6F2EC] text-[#1F5138] px-2 py-0.5 rounded-md font-mono text-[11px] font-semibold">Sisa: {exam.remainingMinutes ?? 62}m • Target KKM: {exam.kkm}</span>
              </>
            ) : (
              <span className="font-mono text-zinc-500">Ujian Telah Selesai</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {isNotStarted ? (
            <>
              <Link href={`/exam/${exam.id}`} className="flex-1">
                <button type="button" className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#23533B] hover:bg-[#1B402D] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Mulai Ujian</span>
                </button>
              </Link>
              <Link href={`/course`}>
                <button type="button" className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-lg border border-[#E6E4DD] bg-white hover:bg-[#F1EFEA] text-zinc-700 text-xs font-medium transition-colors cursor-pointer">
                  <BookOpen className="w-3.5 h-3.5 text-zinc-500" />
                  <span>Detail Silabus</span>
                </button>
              </Link>
            </>
          ) : isInProgress ? (
            <>
              <Link href={`/exam/${exam.id}`} className="flex-1">
                <button type="button" className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg bg-[#23533B] hover:bg-[#1B402D] text-white text-xs font-semibold transition-colors cursor-pointer shadow-xs">
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Lanjutkan Ujian</span>
                </button>
              </Link>
              <button type="button" onClick={() => onResetSession?.(exam.id)} className="flex items-center gap-1.5 py-2.5 px-3.5 rounded-lg border border-[#E6E4DD] bg-white hover:bg-rose-50 text-zinc-600 hover:text-rose-600 text-xs font-medium transition-colors cursor-pointer">
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset Sesi</span>
              </button>
            </>
          ) : (
            <Link href={`/exam/${exam.id}/review`} className="flex-1">
              <button type="button" className="w-full flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-lg border border-[#E6E4DD] bg-white hover:bg-[#F1EFEA] text-zinc-700 text-xs font-medium transition-colors cursor-pointer">
                <span>Lihat Pembahasan</span>
              </button>
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

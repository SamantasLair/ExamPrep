'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronRight, ArrowLeft } from 'lucide-react';
import { StudentCommandPalette } from './header/StudentCommandPalette';
import { StudentNotificationPopover } from './header/StudentNotificationPopover';
import { StudentProfileMenu } from './header/StudentProfileMenu';

interface StudentTopHeaderProps {
  studentName?: string;
  studentId?: string;
  activeSectionLabel?: string;
  subSectionLabel?: string;
  backHref?: string;
  onLogout?: () => void;
}

export function StudentTopHeader({
  studentName = 'Sem (SEM)',
  studentId = 'SEM-001',
  activeSectionLabel = 'Simulasi & Tryout',
  subSectionLabel,
  backHref,
  onLogout,
}: StudentTopHeaderProps) {
  return (
    <header className="h-14 border-b border-[#E6E4DD] bg-white px-6 flex items-center justify-between shrink-0 sticky top-0 z-20 font-sans">
      <div className="flex items-center gap-2 text-xs min-w-0">
        {backHref && (
          <Link href={backHref} aria-label="Kembali" className="p-1 -ml-1 text-zinc-500 hover:text-zinc-900 hover:bg-[#F1EFEA] rounded-lg transition-colors mr-0.5 shrink-0">
            <ArrowLeft className="w-4 h-4" />
          </Link>
        )}
        <span className="text-zinc-500 font-medium shrink-0">Portal Siswa</span>
        <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
        <span className={subSectionLabel ? 'text-zinc-500 font-medium shrink-0' : 'text-zinc-900 font-semibold truncate'}>
          {activeSectionLabel}
        </span>
        {subSectionLabel && (
          <>
            <ChevronRight className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
            <span className="text-zinc-900 font-semibold truncate max-w-[180px] sm:max-w-xs md:max-w-md">{subSectionLabel}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <StudentCommandPalette studentId={studentId} />
        <StudentNotificationPopover studentId={studentId} />
        <div className="pl-1.5 border-l border-[#E6E4DD]">
          <StudentProfileMenu studentName={studentName} studentId={studentId} onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
}
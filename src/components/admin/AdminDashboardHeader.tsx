'use client';

import React from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Printer, Compass } from 'lucide-react';
import { logoutAdminAction } from '@/app/actions';
import type { AdminTab } from '@/viewmodels/useAdminDashboardVM';

interface AdminDashboardHeaderProps {
  activeTab: AdminTab;
  saving: boolean;
  showSettings?: boolean;
  onPrintClick: () => void;
  onToggleSettings?: () => void;
  onSaveExam: () => void;
}

export function AdminDashboardHeader({
  activeTab,
  saving,
  onPrintClick,
  onSaveExam,
}: AdminDashboardHeaderProps) {
  return (
    <header className="h-14 border-b border-[#E6E4DD] bg-[#F8F7F4]/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-10 flex-none print:hidden">
      <div className="w-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="font-serif font-bold text-lg tracking-tight text-foreground">ExaPrep</span>
            <span className="w-1.5 h-1.5 rounded-full bg-[#1F5138]" aria-hidden="true" />
          </div>
          <div className="h-3.5 w-px bg-[#E6E4DD]" aria-hidden="true" />
          <span className="text-xs text-muted-foreground font-medium hidden sm:inline">
            Konsol Kurikulum &amp; Evaluasi
          </span>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'editor' && (
            <>
              <Button size="sm" variant="secondary" onClick={onPrintClick} className="rounded-lg font-medium shadow-2xs text-xs h-8">
                <Printer className="w-3.5 h-3.5 mr-1.5" />
                Print Ujian
              </Button>
              <Button size="sm" onClick={onSaveExam} disabled={saving} className="rounded-lg font-medium bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs text-xs h-8">
                {saving ? 'Menyimpan...' : 'Simpan Ujian'}
              </Button>
            </>
          )}
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1F5138] hover:bg-[#E6F2EC] rounded-lg transition-colors border border-transparent hover:border-[#23533B]/20"
            title="Buka Portal Siswa (Tampilan Siswa)"
          >
            <Compass className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Buka Portal Siswa</span>
          </Link>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              await logoutAdminAction();
              window.location.href = '/';
            }}
            className="rounded-lg text-xs font-medium text-muted-foreground hover:text-foreground"
          >
            Keluar
          </Button>
        </div>
      </div>
    </header>
  );
}

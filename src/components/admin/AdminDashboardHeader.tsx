'use client';

import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Printer } from 'lucide-react';
import type { AdminTab } from '@/viewmodels/useAdminDashboardVM';

interface AdminDashboardHeaderProps {
  activeTab: AdminTab;
  saving: boolean;
  showSettings: boolean;
  onPrintClick: () => void;
  onToggleSettings: () => void;
  onSaveExam: () => void;
}

export function AdminDashboardHeader({
  activeTab,
  saving,
  showSettings,
  onPrintClick,
  onToggleSettings,
  onSaveExam,
}: AdminDashboardHeaderProps) {
  return (
    <header className="h-14 border-b border-border/80 bg-card/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between sticky top-0 z-10 flex-none print:hidden">
      <div className="w-full flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-lg font-semibold tracking-tight text-foreground">ExaPrep Admin</h1>
          <Badge variant="outline" className="rounded-lg border-border/60 font-medium">Dashboard</Badge>
        </div>
        <div className="flex items-center gap-2">
          {activeTab === 'editor' && (
            <>
              <Button size="sm" variant="secondary" onClick={onPrintClick} className="rounded-xl font-semibold shadow-xs">
                <Printer className="w-4 h-4 mr-2" />
                Print Ujian
              </Button>
              <Button size="sm" variant="outline" onClick={onToggleSettings} className="rounded-xl font-semibold border-border/60">
                {showSettings ? 'Tutup Pengaturan' : 'Pengaturan'}
              </Button>
              <Button size="sm" onClick={onSaveExam} disabled={saving} className="rounded-xl font-semibold shadow-xs">
                {saving ? 'Menyimpan...' : 'Simpan Ujian'}
              </Button>
            </>
          )}
          <Button size="sm" variant="ghost" onClick={() => { window.location.href = '/'; }} className="rounded-xl font-semibold">
            Keluar
          </Button>
        </div>
      </div>
    </header>
  );
}

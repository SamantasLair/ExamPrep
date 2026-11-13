'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { CheckCircle2, Columns, FileText, Settings2, User, Type, Database, AlertTriangle, BookOpen } from 'lucide-react';
import type { AdminTab } from '@/viewmodels/useAdminDashboardVM';

interface AdminDashboardSidebarProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  editId: string | null;
}

const NAV_ITEMS: { tab: AdminTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { tab: 'tests', label: 'Daftar Ujian', icon: FileText },
  { tab: 'courses', label: 'Modul Kursus', icon: BookOpen },
  { tab: 'bank', label: 'Bank Soal', icon: Database },
  { tab: 'attempts', label: 'Hasil Peserta', icon: CheckCircle2 },
  { tab: 'students', label: 'Data Siswa', icon: User },
  { tab: 'editor', label: 'Editor Ujian', icon: Settings2 },
  { tab: 'analytics', label: 'Analisis Butir Soal', icon: Columns },
  { tab: 'prompt', label: 'Prompt Generator', icon: Type },
];

export function AdminDashboardSidebar({
  activeTab,
  setActiveTab,
  editId,
}: AdminDashboardSidebarProps) {
  return (
    <aside className="w-16 md:w-64 border-r border-border/60 bg-card flex flex-col shrink-0 transition-all duration-300 relative z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
      <div className="p-4 border-b border-border/60 hidden md:block">
        <h2 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Menu Navigasi</h2>
      </div>
      <nav className="p-3 space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.tab;
          const label = item.tab === 'editor' ? (editId ? 'Edit Ujian' : 'Editor Baru') : item.label;
          return (
            <Button
              key={item.tab}
              variant={isActive ? 'default' : 'ghost'}
              onClick={() => setActiveTab(item.tab)}
              className={cn(
                "w-full justify-start overflow-hidden transition-all active:scale-[0.98] rounded-xl font-medium",
                isActive && "bg-primary text-primary-foreground shadow-xs hover:bg-primary/90"
              )}
            >
              <Icon className="w-4 h-4 md:mr-2 shrink-0" />
              <span className="hidden md:inline truncate">{label}</span>
            </Button>
          );
        })}
        <div className="mt-8 border-t border-destructive/20 pt-4">
          <Button
            variant={activeTab === 'danger' ? 'destructive' : 'ghost'}
            onClick={() => setActiveTab('danger')}
            className={cn(
              "w-full justify-start overflow-hidden transition-all active:scale-[0.98] rounded-xl font-semibold",
              activeTab === 'danger' ? 'bg-destructive text-destructive-foreground shadow-xs' : 'text-destructive hover:bg-destructive/10'
            )}
          >
            <AlertTriangle className="w-4 h-4 md:mr-2 shrink-0" />
            <span className="hidden md:inline truncate">Danger Zone</span>
          </Button>
        </div>
      </nav>
    </aside>
  );
}

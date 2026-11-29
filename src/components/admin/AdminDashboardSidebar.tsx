'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  FileText,
  BookOpen,
  Database,
  Settings2,
  Type,
  CheckCircle2,
  Columns,
  User,
  AlertTriangle,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import type { AdminTab } from '@/viewmodels/useAdminDashboardVM';

interface AdminDashboardSidebarProps {
  activeTab: AdminTab;
  setActiveTab: (tab: AdminTab) => void;
  editId: string | null;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface NavItem {
  tab: AdminTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const CONTENT_NAV_ITEMS: NavItem[] = [
  { tab: 'tests', label: 'Daftar Ujian', icon: FileText },
  { tab: 'courses', label: 'Modul Kursus', icon: BookOpen },
  { tab: 'bank', label: 'Bank Soal', icon: Database },
  { tab: 'editor', label: 'Editor Ujian', icon: Settings2 },
  { tab: 'prompt', label: 'Prompt Generator', icon: Type },
];

const ANALYTICS_NAV_ITEMS: NavItem[] = [
  { tab: 'attempts', label: 'Hasil Peserta', icon: CheckCircle2 },
  { tab: 'analytics', label: 'Analisis Butir Soal', icon: Columns },
  { tab: 'students', label: 'Data Siswa', icon: User },
];

export function AdminDashboardSidebar({
  activeTab,
  setActiveTab,
  editId,
  isCollapsed = false,
  onToggleCollapse,
}: AdminDashboardSidebarProps) {
  const renderNavButton = (item: NavItem) => {
    const Icon = item.icon;
    const isActive = activeTab === item.tab;
    const label = item.tab === 'editor' ? (editId ? 'Studio Ujian (Aktif)' : 'Studio Ujian') : item.label;

    return (
      <Button
        key={item.tab}
        variant="ghost"
        onClick={() => setActiveTab(item.tab)}
        title={isCollapsed ? label : undefined}
        className={cn(
          'w-full transition-colors rounded-lg font-medium text-xs h-9',
          isCollapsed ? 'justify-center px-0' : 'justify-start px-3',
          isActive
            ? 'bg-[#E6F2EC] text-[#1F5138] font-semibold hover:bg-[#E6F2EC] hover:text-[#1F5138] shadow-2xs'
            : 'text-zinc-600 hover:bg-[#F1EFEA] hover:text-zinc-900'
        )}
      >
        <Icon className={cn('w-4 h-4 shrink-0', !isCollapsed && 'mr-2.5', isActive ? 'text-[#1F5138]' : 'text-zinc-500')} />
        {!isCollapsed && <span className="truncate">{label}</span>}
      </Button>
    );
  };

  return (
    <aside
      className={cn(
        'border-r border-[#E6E4DD] bg-[#FBFBF9] flex flex-col shrink-0 transition-all duration-200 relative z-20',
        isCollapsed ? 'w-14' : 'w-56'
      )}
    >
      <div className={cn('flex items-center p-2 border-b border-[#E6E4DD]/70', isCollapsed ? 'justify-center' : 'justify-between px-3')}>
        {!isCollapsed && <span className="text-[11px] font-mono font-semibold text-muted-foreground uppercase">Menu Admin</span>}
        {onToggleCollapse && (
          <Button
            variant="ghost"
            size="xs"
            onClick={onToggleCollapse}
            title={isCollapsed ? 'Buka Sidebar' : 'Tutup Sidebar'}
            className="h-7 w-7 p-0 rounded-md text-zinc-500 hover:text-zinc-900 hover:bg-[#F1EFEA]"
          >
            {isCollapsed ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
          </Button>
        )}
      </div>

      <nav className="p-2 space-y-4 flex-1 overflow-y-auto custom-scrollbar">
        <div>
          {!isCollapsed && <h3 className="text-[10px] font-mono font-bold tracking-wider text-muted-foreground/80 uppercase px-2 pb-1.5">Kurikulum &amp; Konten</h3>}
          <div className="space-y-1">{CONTENT_NAV_ITEMS.map(renderNavButton)}</div>
        </div>

        <div>
          {!isCollapsed && <h3 className="text-[10px] font-mono font-bold tracking-wider text-muted-foreground/80 uppercase px-2 pb-1.5">Evaluasi &amp; Analitik</h3>}
          <div className="space-y-1">{ANALYTICS_NAV_ITEMS.map(renderNavButton)}</div>
        </div>

        <div className="pt-3 border-t border-[#E6E4DD]/70">
          <Button
            variant="ghost"
            onClick={() => setActiveTab('danger')}
            title="Zona Pembersihan & Reset Data"
            className={cn(
              'w-full transition-colors rounded-lg font-medium text-xs h-9',
              isCollapsed ? 'justify-center px-0' : 'justify-start px-3',
              activeTab === 'danger'
                ? 'bg-destructive text-destructive-foreground font-semibold shadow-2xs hover:bg-destructive'
                : 'text-zinc-500 hover:text-destructive hover:bg-destructive/10'
            )}
          >
            <AlertTriangle className={cn('w-4 h-4 shrink-0', !isCollapsed && 'mr-2.5')} />
            {!isCollapsed && <span className="truncate">Danger Zone</span>}
          </Button>
        </div>
      </nav>
    </aside>
  );
}

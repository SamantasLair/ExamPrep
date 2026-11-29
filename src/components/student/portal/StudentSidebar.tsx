'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LayoutGrid, Clock, BookOpen, TrendingUp, Calendar, Sliders } from 'lucide-react';
import { cn } from '@/lib/utils';
import { StudentStudyCompass } from './goal/StudentStudyCompass';

interface StudentSidebarProps {
  studentId?: string;
  activeNav?: string;
  onSelectNav?: (navId: string) => void;
  className?: string;
}

export function StudentSidebar({
  studentId = 'SEM',
  activeNav,
  onSelectNav,
  className,
}: StudentSidebarProps) {
  const pathname = usePathname() || '';

  const resolvedActiveNav = pathname.startsWith('/course')
    ? 'bank-soal'
    : pathname.startsWith('/student')
    ? 'analisis'
    : (activeNav ?? 'simulasi');

  const navItems = [
    { id: 'beranda', label: 'Beranda', icon: LayoutGrid, href: '/?section=beranda' },
    { id: 'simulasi', label: 'Simulasi & Tryout', icon: Clock, href: '/?section=simulasi' },
    { id: 'bank-soal', label: 'Katalog & Bank Soal', icon: BookOpen, href: '/course' },
    { id: 'analisis', label: 'Analisis Rapor', icon: TrendingUp, href: `/student/${studentId}` },
    { id: 'jadwal', label: 'Jadwal & Agenda', icon: Calendar, href: '/?section=jadwal' },
  ];

  return (
    <aside className={cn("w-64 shrink-0 bg-[#FBFBF9] border-r border-[#E6E4DD] flex flex-col justify-between h-full select-none", className)}>
      <div className="p-5 space-y-6">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="font-serif text-2xl font-bold tracking-tight text-zinc-900">ExaPrep</span>
            <span className="w-2 h-2 rounded-full bg-[#23533B] -mt-2" />
          </div>
          <p className="text-[11px] font-sans text-zinc-500 tracking-wide mt-0.5">Portal Siswa</p>
        </div>

        <StudentStudyCompass />

        <div className="space-y-1">
          <p className="text-[10px] font-bold uppercase tracking-wider text-zinc-400 px-3 mb-2">
            Menu Utama
          </p>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = resolvedActiveNav === item.id;
              const isExternal = item.id === 'bank-soal' || item.id === 'analisis';
              const targetHref = item.href;
              const itemClass = cn(
                "w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs transition-colors text-left font-sans cursor-pointer",
                isActive
                  ? "bg-[#E6F2EC] text-[#1F5138] font-bold"
                  : "text-zinc-600 hover:text-zinc-900 hover:bg-[#F1EFEA]/80 font-medium"
              );

              if (isExternal || pathname !== '/' || !onSelectNav) {
                return (
                  <Link
                    key={item.id}
                    href={targetHref}
                    onClick={() => onSelectNav?.(item.id)}
                    className={itemClass}
                  >
                    <Icon className={cn("w-4 h-4", isActive ? "text-[#1F5138]" : "text-zinc-500")} />
                    <span>{item.label}</span>
                  </Link>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectNav(item.id)}
                  className={itemClass}
                >
                  <Icon className={cn("w-4 h-4", isActive ? "text-[#1F5138]" : "text-zinc-500")} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>

      <div className="p-4 border-t border-[#E6E4DD] space-y-3">
        <Link
          href="/adminDoor"
          className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-zinc-600 hover:text-zinc-900 hover:bg-[#F1EFEA] transition-colors"
        >
          <Sliders className="w-4 h-4 text-zinc-500" />
          <span className="font-medium">Pengaturan Akun</span>
        </Link>
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#F1EFEA]/60 text-[11px] text-zinc-600">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Sesi Aktif: Pagi</span>
          </div>
          <span className="font-mono font-semibold text-zinc-700">02:45</span>
        </div>
      </div>
    </aside>
  );
}
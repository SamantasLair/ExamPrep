'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { ChevronDown, Award, BookOpen, Sliders, LogOut } from 'lucide-react';

interface StudentProfileMenuProps {
  studentName?: string;
  studentId?: string;
  onLogout?: () => void;
}

export function StudentProfileMenu({
  studentName = 'Sem (SEM)',
  studentId = 'SEM-001',
  onLogout,
}: StudentProfileMenuProps) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) setIsOpen(false);
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const handleNavigate = (href: string) => {
    setIsOpen(false);
    router.push(href);
  };

  const handleLogoutClick = () => {
    setIsOpen(false);
    if (onLogout) {
      onLogout();
    } else {
      try {
        localStorage.removeItem('exaprep_student');
      } catch {
        // ignore
      }
      router.push('/');
    }
  };

  const initial = studentName.replace(/[^a-zA-Z]/g, '').charAt(0).toUpperCase() || 'S';

  return (
    <div ref={menuRef} className="relative font-sans">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 p-1 pl-1.5 pr-2 rounded-lg hover:bg-[#F1EFEA] transition-colors cursor-pointer text-left border border-transparent hover:border-[#E6E4DD]"
      >
        <div className="w-8 h-8 rounded-full bg-[#E6F2EC] text-[#1F5138] font-bold text-xs flex items-center justify-center shrink-0 border border-[#23533B]/20">
          {initial}
        </div>
        <div className="hidden sm:block text-left">
          <p className="text-xs font-bold text-zinc-900 leading-tight">{studentName}</p>
        </div>
        <ChevronDown className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-60 rounded-xl border border-[#E6E4DD] bg-white shadow-xl p-1.5 z-40 animate-in fade-in zoom-in-95 duration-100">
          <div className="px-2.5 py-2 border-b border-[#E6E4DD] mb-1 bg-[#FBFBF9] rounded-lg">
            <div className="flex items-center justify-between gap-1">
              <p className="text-xs font-bold text-zinc-900 truncate">{studentName}</p>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-600 font-medium shrink-0">
                {studentId}
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 mt-0.5">Target: Kedokteran UI</p>
          </div>

          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => handleNavigate(`/student/${studentId.split('-')[0] || 'SEM'}`)}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA] rounded-lg transition-colors cursor-pointer text-left font-medium"
            >
              <Award className="w-3.5 h-3.5 text-zinc-400" />
              <span>Portofolio & Rapor</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/course')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA] rounded-lg transition-colors cursor-pointer text-left font-medium"
            >
              <BookOpen className="w-3.5 h-3.5 text-zinc-400" />
              <span>Katalog & Bank Soal</span>
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('/adminDoor')}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-zinc-700 hover:text-zinc-900 hover:bg-[#F1EFEA] rounded-lg transition-colors cursor-pointer text-left font-medium"
            >
              <Sliders className="w-3.5 h-3.5 text-zinc-400" />
              <span>Pengaturan & Studio Admin</span>
            </button>
          </div>

          <div className="border-t border-[#E6E4DD] my-1 pt-1">
            <button
              type="button"
              onClick={handleLogoutClick}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer text-left font-medium"
            >
              <LogOut className="w-3.5 h-3.5 text-rose-500" />
              <span>Keluar Sesi</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
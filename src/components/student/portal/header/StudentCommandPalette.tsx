'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/navigation';
import { Search, BookOpen, Clock, LayoutGrid, TrendingUp, Calendar, Sliders, ArrowRight, X } from 'lucide-react';
import { useIsClient } from '@/hooks/useIsClient';
import { getLiveCourses } from '@/lib/coursesMockData';
import { FALLBACK_EXAMS } from '../types';

interface PaletteItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'Kursus' | 'Simulasi' | 'Navigasi';
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

export function StudentCommandPalette({ studentId = 'SEM' }: { studentId?: string }) {
  const router = useRouter();
  const mounted = useIsClient();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => {
          if (!prev) { setQuery(''); setSelectedIndex(0); }
          return !prev;
        });
      } else if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const navItems: PaletteItem[] = [
      { id: 'nav-beranda', title: 'Beranda Ikhtisar', subtitle: 'Halaman ringkasan pembelajaran', category: 'Navigasi', href: '/?section=beranda', icon: LayoutGrid },
      { id: 'nav-simulasi', title: 'Simulasi & Tryout', subtitle: 'Paket ujian terdaftar dan terjadwal', category: 'Navigasi', href: '/?section=simulasi', icon: Clock },
      { id: 'nav-katalog', title: 'Katalog & Bank Soal', subtitle: 'Eksplorasi silabus dan modul materi', category: 'Navigasi', href: '/course', icon: BookOpen },
      { id: 'nav-analisis', title: 'Analisis Rapor', subtitle: 'Grafik IRT dan riwayat evaluasi', category: 'Navigasi', href: `/student/${studentId}`, icon: TrendingUp },
      { id: 'nav-jadwal', title: 'Jadwal & Agenda', subtitle: 'Agenda tryout dan batas modul', category: 'Navigasi', href: '/?section=jadwal', icon: Calendar },
      { id: 'nav-admin', title: 'Pengaturan & Admin Studio', subtitle: 'Konfigurasi bank soal dan profil', category: 'Navigasi', href: '/adminDoor', icon: Sliders },
    ];
    const courseItems: PaletteItem[] = getLiveCourses().map((c) => ({
      id: `course-${c.id}`, title: c.title, subtitle: `${c.level} • ${c.estimated_hours} Jam belajar`, category: 'Kursus', href: `/course/${c.id}`, icon: BookOpen,
    }));
    const examItems: PaletteItem[] = FALLBACK_EXAMS.map((e) => ({
      id: `exam-${e.id}`, title: e.title, subtitle: `${e.durationMinutes}m • ${e.totalQuestions} Soal • KKM ${e.kkm}`, category: 'Simulasi', href: `/exam/${e.id}`, icon: Clock,
    }));
    return [...navItems, ...courseItems, ...examItems];
  }, [studentId]);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return allItems.slice(0, 12);
    const q = query.toLowerCase();
    return allItems.filter(
      (item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q) || item.category.toLowerCase().includes(q)
    ).slice(0, 15);
  }, [allItems, query]);

  const handleSelect = (item: PaletteItem) => {
    setIsOpen(false);
    router.push(item.href);
  };

  const handleInputKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setSelectedIndex((prev) => (prev + 1) % (filteredItems.length || 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % (filteredItems.length || 1)); }
    else if (e.key === 'Enter' && filteredItems[selectedIndex]) { e.preventDefault(); handleSelect(filteredItems[selectedIndex]); }
  };

  const openPalette = () => { setQuery(''); setSelectedIndex(0); setIsOpen(true); };

  return (
    <>
      <button
        type="button"
        onClick={openPalette}
        className="relative hidden md:flex items-center w-64 pl-8 pr-12 py-1.5 text-xs bg-[#F8F7F4] border border-[#E6E4DD] rounded-lg text-zinc-400 hover:text-zinc-600 hover:border-[#23533B]/40 transition-colors cursor-pointer text-left font-sans"
      >
        <Search className="w-3.5 h-3.5 text-zinc-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <span className="truncate">Cari modul atau materi...</span>
        <kbd className="absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 text-[10px] font-mono bg-white border border-[#E6E4DD] rounded text-zinc-400 shadow-2xs">⌘K</kbd>
      </button>

      {mounted && isOpen && createPortal(
        <div
          role="dialog"
          aria-modal="true"
          onClick={() => setIsOpen(false)}
          className="fixed inset-0 z-50 bg-zinc-900/30 backdrop-blur-[2px] flex items-start justify-center pt-16 sm:pt-24 p-4 font-sans"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-xl border border-[#E6E4DD] shadow-2xl overflow-hidden flex flex-col max-h-[460px] animate-in fade-in zoom-in-95 duration-150"
          >
            <div className="flex items-center px-3.5 border-b border-[#E6E4DD] bg-[#FBFBF9]">
              <Search className="w-4 h-4 text-zinc-400 shrink-0 mr-2.5" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setSelectedIndex(0); }}
                onKeyDown={handleInputKeyDown}
                placeholder="Ketik topik, kursus, simulasi, atau halaman..."
                className="w-full py-3 text-xs bg-transparent border-0 focus:outline-hidden text-zinc-900 placeholder:text-zinc-400 font-sans"
              />
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1 text-zinc-400 hover:text-zinc-700 rounded-md transition-colors cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="p-2 overflow-y-auto custom-scrollbar flex-1 space-y-0.5">
              {filteredItems.length > 0 ? (
                filteredItems.map((item, index) => {
                  const Icon = item.icon;
                  const isSelected = index === selectedIndex;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setSelectedIndex(index)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer text-left ${
                        isSelected ? 'bg-[#E6F2EC] text-[#1F5138]' : 'text-zinc-700 hover:bg-[#F1EFEA]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className={`w-3.5 h-3.5 shrink-0 ${isSelected ? 'text-[#1F5138]' : 'text-zinc-400'}`} />
                        <div className="min-w-0">
                          <p className="font-semibold text-zinc-900 truncate">{item.title}</p>
                          <p className="text-[11px] text-zinc-500 truncate">{item.subtitle}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0 ml-2">
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-[#F1EFEA] text-zinc-600 font-medium">{item.category}</span>
                        {isSelected && <ArrowRight className="w-3 h-3 text-[#1F5138]" />}
                      </div>
                    </button>
                  );
                })
              ) : (
                <div className="py-10 text-center text-xs text-zinc-500">
                  Tidak ditemukan hasil untuk &quot;{query}&quot;.
                </div>
              )}
            </div>

            <div className="px-3.5 py-2 border-t border-[#E6E4DD] bg-[#FBFBF9] flex items-center justify-between text-[11px] text-zinc-500">
              <span className="flex items-center gap-1 font-mono text-[10px]">
                <kbd className="px-1 py-0.5 border border-[#E6E4DD] bg-white rounded">↑↓</kbd> Navigasi
                <kbd className="ml-1 px-1 py-0.5 border border-[#E6E4DD] bg-white rounded">↵</kbd> Buka
              </span>
              <span className="font-mono text-[10px]">ESC untuk tutup</span>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
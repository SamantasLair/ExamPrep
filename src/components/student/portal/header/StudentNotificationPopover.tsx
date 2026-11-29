'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { Bell, CheckCheck, Clock, Sparkles, Calendar } from 'lucide-react';

interface NotificationItem {
  id: string;
  title: string;
  description: string;
  time: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NOTIFICATIONS: NotificationItem[] = [
  { id: 'notif-1', title: 'Sesi Ujian Tersimpan', description: 'Simulasi UTBK 2026 tersimpan otomatis di perangkat.', time: '10m lalu', href: '/exam/simulasi-utbk-2026', icon: Clock },
  { id: 'notif-2', title: 'Jadwal Tryout Terdekat', description: 'Tryout Akbar TPS dijadwalkan Minggu ini pukul 08:00.', time: '2 jam lalu', href: '/?section=jadwal', icon: Calendar },
  { id: 'notif-3', title: 'Rekomendasi Adaptif IRT', description: 'Modul Penalaran Matematika direkomendasikan sistem.', time: '1 hari lalu', href: '/student/SEM', icon: Sparkles },
];

const EMPTY_READ_IDS: string[] = [];
let cachedRaw = '[]';
let cachedParsed: string[] = EMPTY_READ_IDS;

function getReadSnapshot(): string[] {
  if (typeof window === 'undefined') return EMPTY_READ_IDS;
  try {
    const raw = localStorage.getItem('exaprep_notifications_read') || '[]';
    if (raw !== cachedRaw) {
      cachedRaw = raw;
      cachedParsed = JSON.parse(raw);
    }
    return cachedParsed;
  } catch {
    return EMPTY_READ_IDS;
  }
}

const listeners = new Set<() => void>();
function notify() { listeners.forEach((l) => l()); }
function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
}

export function StudentNotificationPopover({ studentId = 'SEM' }: { studentId?: string }) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const readIds = useSyncExternalStore(subscribe, getReadSnapshot, () => EMPTY_READ_IDS);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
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

  const markAllRead = () => {
    const allIds = NOTIFICATIONS.map((n) => n.id);
    try {
      localStorage.setItem('exaprep_notifications_read', JSON.stringify(allIds));
      notify();
    } catch {
      // ignore
    }
  };

  const handleSelect = (notif: NotificationItem) => {
    if (!readIds.includes(notif.id)) {
      const next = [...readIds, notif.id];
      try {
        localStorage.setItem('exaprep_notifications_read', JSON.stringify(next));
        notify();
      } catch {
        // ignore
      }
    }
    setIsOpen(false);
    router.push(notif.id === 'notif-3' ? `/student/${studentId}` : notif.href);
  };

  const unreadCount = NOTIFICATIONS.filter((n) => !readIds.includes(n.id)).length;

  return (
    <div ref={panelRef} className="relative">
      <button
        type="button"
        aria-label="Pusat Notifikasi"
        onClick={() => setIsOpen((prev) => !prev)}
        className="relative p-2 text-zinc-500 hover:text-zinc-900 hover:bg-[#F1EFEA] rounded-lg transition-colors cursor-pointer"
      >
        <Bell className="w-4 h-4" />
        {unreadCount > 0 && <span className="w-2 h-2 rounded-full bg-rose-500 absolute top-1.5 right-1.5" />}
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 rounded-xl border border-[#E6E4DD] bg-white shadow-xl z-40 overflow-hidden font-sans animate-in fade-in zoom-in-95 duration-100">
          <div className="px-3.5 py-2.5 border-b border-[#E6E4DD] bg-[#FBFBF9] flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-zinc-900">Notifikasi</span>
              {unreadCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-md bg-rose-100 text-rose-700 text-[10px] font-mono font-bold">{unreadCount} baru</span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={markAllRead}
                className="flex items-center gap-1 text-[11px] text-[#1F5138] hover:underline cursor-pointer font-medium"
              >
                <CheckCheck className="w-3 h-3" />
                Tandai dibaca
              </button>
            )}
          </div>

          <div className="p-1.5 divide-y divide-[#F1EFEA] max-h-72 overflow-y-auto custom-scrollbar">
            {NOTIFICATIONS.map((item) => {
              const Icon = item.icon;
              const isRead = readIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`w-full p-2.5 text-left rounded-lg transition-colors cursor-pointer flex items-start gap-2.5 ${
                    isRead ? 'hover:bg-[#F8F7F4] opacity-75' : 'bg-[#FBFBF9] hover:bg-[#F1EFEA]'
                  }`}
                >
                  <div className={`p-1.5 rounded-lg shrink-0 ${isRead ? 'bg-[#F1EFEA] text-zinc-500' : 'bg-[#E6F2EC] text-[#1F5138]'}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-1">
                      <p className={`text-xs truncate ${isRead ? 'font-medium text-zinc-700' : 'font-bold text-zinc-900'}`}>{item.title}</p>
                      <span className="text-[10px] text-zinc-400 font-mono shrink-0">{item.time}</span>
                    </div>
                    <p className="text-[11px] text-zinc-500 line-clamp-2 mt-0.5 leading-relaxed">{item.description}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
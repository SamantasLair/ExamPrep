'use client';

import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import {
  Clock, Eye, EyeOff, LayoutGrid, Command, Sparkles, Check,
  Wifi, WifiOff, RefreshCw, Flag, Type, FileEdit, HelpCircle,
  Minimize2, Maximize2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BatchSyncStatus } from '@/lib/batchSyncManager';

export interface ExamCommandBarProps {
  testTitle: string;
  totalQuestions: number;
  displayMode: '1' | '5' | 'all';
  currentSingleIdx: number;
  currentBatchPage: number;
  onModeChange: (mode: '1' | '5' | 'all') => void;
  onOpenPalette: () => void;
  onOpenCommandPalette: () => void;
  onOpenHelp: () => void;
  onOpenScratchpad: () => void;
  scratchpadOpen: boolean;
  timeLeft: number;
  showTimer: boolean;
  onToggleTimer: () => void;
  isTimeLow: boolean;
  formatTime: (seconds: number) => string;
  answeredCount: number;
  progressPct: number;
  pacingData: {
    status: 'ahead' | 'optimal' | 'behind';
    label: string;
    badgeClass: string;
    remainingSecPerQ: number;
  };
  lastSavedPulse: boolean;
  syncStatus: BatchSyncStatus;
  flaggedCount: number;
  onCycleTextSize: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  onSubmitClick: () => void;
}

export function ExamCommandBar({
  testTitle,
  totalQuestions,
  displayMode,
  currentSingleIdx,
  currentBatchPage,
  onModeChange,
  onOpenPalette,
  onOpenCommandPalette,
  onOpenHelp,
  onOpenScratchpad,
  scratchpadOpen,
  timeLeft,
  showTimer,
  onToggleTimer,
  isTimeLow,
  formatTime,
  answeredCount,
  progressPct,
  pacingData,
  lastSavedPulse,
  syncStatus,
  flaggedCount,
  onCycleTextSize,
  isFullscreen,
  onToggleFullscreen,
  onSubmitClick,
}: ExamCommandBarProps) {
  return (
    <header className="h-14 border-b border-border/60 bg-card/95 backdrop-blur-md px-3 sm:px-6 flex items-center justify-between gap-3 shrink-0 z-20 shadow-2xs">
      {/* Left Section: Exam Title & Question Index */}
      <div className="flex items-center gap-2.5 min-w-0">
        <Button
          variant="outline"
          size="sm"
          onClick={onOpenPalette}
          className="h-8 px-2.5 rounded-xl text-xs font-semibold border-border/70 text-foreground hover:bg-muted gap-1.5 shrink-0"
          title="Buka daftar 50 nomor soal"
        >
          <LayoutGrid className="w-4 h-4 text-primary" />
          <span className="hidden sm:inline">Daftar Soal</span>
        </Button>

        <div className="h-4 w-px bg-border/60 hidden sm:block" />

        {/* Quick HUD Command Palette Trigger */}
        <Button
          variant="ghost"
          size="sm"
          onClick={onOpenCommandPalette}
          className="h-8 px-2.5 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground hover:bg-muted gap-1.5 shrink-0 hidden sm:flex border border-transparent hover:border-border/60"
          title="Aksi Cepat & Navigasi HUD (Tekan 'K' atau Ctrl+K)"
        >
          <Command className="w-3.5 h-3.5 text-primary" />
          <span className="hidden md:inline text-[11px]">Aksi</span>
          <kbd className="text-[10px] font-mono bg-muted/80 px-1 py-0.2 rounded border border-border/60 text-muted-foreground">K</kbd>
        </Button>

        <div className="flex items-center gap-2 min-w-0 flex-1 sm:flex-initial">
          <h1 className="text-xs sm:text-sm font-semibold tracking-tight truncate max-w-[120px] sm:max-w-[180px] md:max-w-xs text-foreground">
            {testTitle}
          </h1>
          <span className="text-[11px] px-2 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold shrink-0 hidden lg:inline">
            {totalQuestions} Soal
          </span>
          {displayMode === '1' ? (
            <span className="text-[11px] font-medium text-muted-foreground hidden lg:inline shrink-0 tabular-nums">
              • Soal #{currentSingleIdx + 1} dari {totalQuestions}
            </span>
          ) : displayMode === '5' ? (
            <span className="text-[11px] font-medium text-muted-foreground hidden xl:inline shrink-0 tabular-nums">
              • Halaman {currentBatchPage} (Soal {(currentBatchPage - 1) * 5 + 1}–{Math.min(currentBatchPage * 5, totalQuestions)})
            </span>
          ) : (
            <span className="text-[11px] font-medium text-muted-foreground hidden lg:inline shrink-0 tabular-nums">
              • Semua {totalQuestions} Soal
            </span>
          )}
        </div>
      </div>

      {/* Center Section: Calm Timer with Anti-Anxiety Toggle + Pre-attentive Pacing Indicator */}
      <div className="flex items-center gap-2 bg-muted/40 border border-border/60 rounded-xl px-3 py-1 shrink-0">
        <Clock className={cn("w-4 h-4 shrink-0", isTimeLow ? "text-destructive animate-pulse" : "text-muted-foreground")} />
        {showTimer ? (
          <span className={cn("text-xs sm:text-sm font-semibold tabular-nums tracking-tight", isTimeLow ? "text-destructive animate-pulse" : "text-foreground")}>
            {formatTime(timeLeft)}
          </span>
        ) : (
          <span className="text-xs font-medium text-muted-foreground tracking-tight">
            Waktu Berjalan
          </span>
        )}
        <button
          onClick={onToggleTimer}
          className="text-muted-foreground hover:text-foreground transition-colors p-0.5 ml-0.5 rounded"
          title={showTimer ? "Sembunyikan sisa waktu" : "Tampilkan sisa waktu"}
        >
          {showTimer ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
        </button>

        {/* Pre-Attentive Visual Progress Bar */}
        <div className="w-12 sm:w-16 hidden md:block ml-1">
          <Progress value={progressPct} className="h-1.5" />
        </div>

        <span className="text-xs font-medium text-muted-foreground hidden sm:inline tabular-nums">
          {answeredCount}/{totalQuestions}
        </span>

        {/* Adaptive Pacing Cadence Indicator */}
        <div
          className={cn(
            "text-[10px] px-2 py-0.5 rounded-md font-semibold border hidden sm:flex items-center gap-1 tabular-nums transition-colors",
            pacingData.badgeClass
          )}
          title={`Irama Pengerjaan: Sisa ~${pacingData.remainingSecPerQ} detik per sisa butir soal`}
        >
          <Sparkles className="w-2.5 h-2.5 shrink-0" />
          <span>{pacingData.label}</span>
        </div>

        {/* Autosave Status Pulse Indicator */}
        {lastSavedPulse && (
          <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1 animate-autosave-pulse shrink-0">
            <Check className="w-3 h-3 stroke-[3]" />
            <span className="hidden lg:inline">Tersimpan Otomatis</span>
          </span>
        )}

        {/* Dexie IndexedDB Batch Sync & Network Status Badge */}
        <div
          className={cn(
            "text-[10px] px-2 py-0.5 rounded-md font-semibold border hidden sm:flex items-center gap-1 tabular-nums transition-all",
            !syncStatus.isOnline
              ? "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/30"
              : syncStatus.isSyncing
                ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-500/30"
                : syncStatus.pendingQueueCount > 0
                  ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/30"
                  : "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
          )}
          title={
            !syncStatus.isOnline
              ? `Mode Offline: Tersimpan di IndexedDB (${syncStatus.pendingQueueCount} antrean)`
              : syncStatus.isSyncing
                ? 'Sedang menyinkronkan antrean ke server...'
                : syncStatus.pendingQueueCount > 0
                  ? `Menunggu batch sync (${syncStatus.pendingQueueCount} antrean)`
                  : 'Tersinkronisasi Penuh'
          }
        >
          {!syncStatus.isOnline ? (
            <>
              <WifiOff className="w-2.5 h-2.5 shrink-0" />
              <span>Offline ({syncStatus.pendingQueueCount})</span>
            </>
          ) : syncStatus.isSyncing ? (
            <>
              <RefreshCw className="w-2.5 h-2.5 shrink-0 animate-spin" />
              <span>Sync...</span>
            </>
          ) : syncStatus.pendingQueueCount > 0 ? (
            <>
              <RefreshCw className="w-2.5 h-2.5 shrink-0" />
              <span>Antre ({syncStatus.pendingQueueCount})</span>
            </>
          ) : (
            <>
              <Wifi className="w-2.5 h-2.5 shrink-0" />
              <span className="hidden md:inline">Online</span>
            </>
          )}
        </div>

        {flaggedCount > 0 && (
          <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-amber-500/10 text-amber-700 dark:text-amber-300 font-semibold flex items-center gap-1 border border-amber-500/20 tabular-nums">
            <Flag className="w-2.5 h-2.5 fill-amber-500 text-amber-500" />
            {flaggedCount}
          </span>
        )}
      </div>

      {/* Right Section: Mode Pill, Text Scaler, Scratchpad, Fullscreen, Submit */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {/* Display Mode Selector */}
        <div className="hidden md:flex items-center bg-muted/40 border border-border/60 rounded-lg p-0.5 text-xs">
          <button
            onClick={() => onModeChange('1')}
            className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-all", displayMode === '1' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            title="1 Soal per layar (Fokus Penuh)"
          >
            1 Soal
          </button>
          <button
            onClick={() => onModeChange('5')}
            className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-all", displayMode === '5' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            title="5 Soal per halaman"
          >
            5 Soal
          </button>
          <button
            onClick={() => onModeChange('all')}
            className={cn("px-2.5 py-1 rounded-md text-xs font-medium transition-all", displayMode === 'all' ? "bg-card text-foreground shadow-2xs font-semibold" : "text-muted-foreground hover:text-foreground")}
            title="Semua Soal"
          >
            Semua
          </button>
        </div>

        {/* Text Font Scaler */}
        <Button
          size="sm"
          variant="ghost"
          onClick={onCycleTextSize}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg"
          title="Ubah ukuran teks (Normal / Sedang / Besar)"
        >
          <Type className="w-4 h-4" />
        </Button>

        {/* Floating Scratchpad Trigger */}
        <Button
          size="sm"
          variant="ghost"
          onClick={onOpenScratchpad}
          className={cn(
            "h-8 px-2 rounded-lg text-xs font-semibold gap-1.5 transition-colors",
            scratchpadOpen ? "bg-primary/10 text-primary border border-primary/20" : "text-muted-foreground hover:text-foreground"
          )}
          title="Buka Lembar Coretan & Hitungan PiP (Tekan 'S' atau 'C')"
        >
          <FileEdit className="w-4 h-4" />
          <span className="hidden xl:inline text-[11px]">Coretan</span>
        </Button>

        {/* Keyboard Shortcuts Helper Trigger */}
        <Button
          size="sm"
          variant="ghost"
          onClick={onOpenHelp}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg hidden sm:flex"
          title="Pintasan Keyboard & Panduan Cepat (Tekan '?')"
        >
          <HelpCircle className="w-4 h-4" />
        </Button>

        {/* Fullscreen Toggle */}
        <Button
          size="sm"
          variant="ghost"
          onClick={onToggleFullscreen}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground rounded-lg hidden sm:flex"
          title={isFullscreen ? 'Keluar Layar Penuh' : 'Layar Penuh'}
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </Button>

        {/* Confident Submit Button */}
        <Button
          size="sm"
          onClick={onSubmitClick}
          className="h-8 px-3.5 text-xs font-semibold rounded-lg bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xs transition-all"
        >
          Kumpulkan
        </Button>
      </div>
    </header>
  );
}

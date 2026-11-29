'use client';

import React, { useState, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { StudentSidebar } from './StudentSidebar';
import { StudentTopHeader } from './StudentTopHeader';
import { StudentTelemetryStrip } from './StudentTelemetryStrip';
import { StudentCategoryFilter } from './StudentCategoryFilter';
import { StudentExamCard } from './StudentExamCard';
import { StudentAdaptiveBanner } from './StudentAdaptiveBanner';
import { type StudentPortalTab, type ExamPackageItem } from './types';

interface StudentPortalDashboardProps {
  studentName?: string;
  studentId?: string;
  initialExams?: ExamPackageItem[];
  loading?: boolean;
  averageScore?: number;
  hasAttempts?: boolean;
  scoreTrendText?: string;
  onResetSession?: (examId: string) => void;
  onLogout?: () => void;
}

export function StudentPortalDashboard({
  studentName = 'Sem (SEM)',
  studentId = 'SEM-001',
  initialExams,
  loading = false,
  averageScore = 0,
  hasAttempts = false,
  scoreTrendText = 'Belum ada riwayat nilai',
  onResetSession,
  onLogout,
}: StudentPortalDashboardProps) {
  const searchParams = useSearchParams();
  const sectionParam = searchParams.get('section');

  const [localNav, setLocalNav] = useState<string | null>(null);
  const [localTab, setLocalTab] = useState<StudentPortalTab | null>(null);
  const [prevParam, setPrevParam] = useState(sectionParam);

  if (prevParam !== sectionParam) {
    setPrevParam(sectionParam);
    setLocalNav(null);
    setLocalTab(null);
  }

  const activeNav = localNav ?? (
    (sectionParam === 'beranda' || sectionParam === 'simulasi' || sectionParam === 'jadwal')
      ? sectionParam
      : 'simulasi'
  );

  const activeTab = localTab ?? (
    activeNav === 'jadwal' ? 'upcoming' : 'all'
  );

  const handleSelectNav = (navId: string) => {
    setLocalNav(navId);
    setLocalTab(navId === 'jadwal' ? 'upcoming' : 'all');
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [resetExamIds, setResetExamIds] = useState<Record<string, boolean>>({});

  const rawExams = useMemo(() => initialExams ?? [], [initialExams]);
  const exams = useMemo(() => rawExams.map((item) =>
    resetExamIds[item.id] ? { ...item, state: 'not_started' as const, progressPercent: 0, answeredCount: 0 } : item
  ), [rawExams, resetExamIds]);

  const handleResetSession = (examId: string) => {
    onResetSession?.(examId);
    setResetExamIds((prev) => ({ ...prev, [examId]: true }));
  };

  const filteredExams = useMemo(() => {
    let list = exams;
    if (activeTab === 'daily') list = [];
    else if (activeTab === 'practice') list = exams.filter((e) => e.badgeType === 'public');
    else if (activeTab === 'upcoming') list = exams.filter((e) => e.badgeType === 'scheduled');
    else if (activeTab === 'completed') list = exams.filter((e) => e.state === 'completed');

    if (!searchQuery.trim()) return list;
    const q = searchQuery.toLowerCase();
    return list.filter((e) =>
      e.title.toLowerCase().includes(q) || e.description.toLowerCase().includes(q) || e.tags.some((t) => t.toLowerCase().includes(q))
    );
  }, [exams, activeTab, searchQuery]);

  const activeCount = exams.filter((e) => e.state === 'in_progress').length;
  const practiceCount = exams.filter((e) => e.badgeType === 'public').length;
  const scheduledCount = exams.filter((e) => e.badgeType === 'scheduled').length;
  const completedCount = exams.filter((e) => e.state === 'completed').length;
  const progressPercent = exams.length > 0 ? Math.round((completedCount / exams.length) * 100) : 0;

  const counts: Record<StudentPortalTab, number> = {
    all: exams.length, daily: 0, practice: practiceCount, upcoming: scheduledCount, completed: completedCount,
  };

  const activeSectionLabel = activeNav === 'beranda' ? 'Beranda Ikhtisar' : activeNav === 'jadwal' ? 'Jadwal & Agenda' : 'Simulasi & Tryout';

  return (
    <div className="flex h-screen w-full bg-[#F8F7F4] text-zinc-900 font-sans overflow-hidden">
      <StudentSidebar
        studentId={studentId}
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        className="hidden lg:flex"
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <StudentTopHeader
          studentName={studentName}
          studentId={studentId}
          activeSectionLabel={activeSectionLabel}
          onLogout={onLogout}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6 md:px-8 md:py-8 space-y-6 custom-scrollbar">
          <StudentTelemetryStrip
            activeCount={activeCount}
            practiceCount={practiceCount}
            completedCount={completedCount}
            progressPercent={progressPercent}
            completedPackagesText={`${completedCount} dari ${exams.length} paket latihan telah diselesaikan`}
            averageScore={averageScore}
            scoreTrendText={scoreTrendText}
            hasAttempts={hasAttempts}
          />

          <StudentCategoryFilter
            activeTab={activeTab}
            onTabChange={(tab) => setLocalTab(tab)}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            counts={counts}
          />

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {loading && rawExams.length === 0 ? (
              <div className="lg:col-span-2 py-12 text-center rounded-xl border border-[#E6E4DD] bg-white p-8">
                <p className="text-xs font-medium text-zinc-500">Memuat paket ujian...</p>
              </div>
            ) : filteredExams.length > 0 ? (
              filteredExams.map((exam) => (
                <StudentExamCard
                  key={exam.id}
                  exam={exam}
                  onResetSession={handleResetSession}
                />
              ))
            ) : (
              <div className="lg:col-span-2 py-12 text-center rounded-xl border border-dashed border-[#E6E4DD] bg-white p-8">
                <p className="text-sm font-medium text-zinc-600">Tidak ada paket ujian pada filter ini.</p>
                <button
                  type="button"
                  onClick={() => { setLocalTab('all'); setSearchQuery(''); }}
                  className="mt-3 text-xs font-semibold text-[#23533B] hover:underline cursor-pointer"
                >
                  Tampilkan Semua Paket
                </button>
              </div>
            )}
          </div>

          <StudentAdaptiveBanner
            studentId={studentId}
            recommendationTopic="Penalaran Matematika sub-bab Aljabar Linier"
          />
        </main>
      </div>
    </div>
  );
}

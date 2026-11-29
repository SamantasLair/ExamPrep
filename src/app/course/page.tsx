'use client';

import { useSyncExternalStore } from 'react';
import { CourseCatalog } from '@/components/course/CourseCatalog';
import { StudentSidebar } from '@/components/student/portal/StudentSidebar';
import { StudentTopHeader } from '@/components/student/portal/StudentTopHeader';
import type { StudentRow } from '@/lib/types';

let cachedRaw: string | null = null;
let cachedStudent: StudentRow | null = null;

function getSavedStudent(): StudentRow | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('exaprep_student');
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    if (!raw) {
      cachedStudent = null;
    } else {
      try {
        cachedStudent = JSON.parse(raw);
      } catch {
        cachedStudent = null;
      }
    }
  }
  return cachedStudent;
}

function subscribe(onStoreChange: () => void) {
  window.addEventListener('storage', onStoreChange);
  return () => window.removeEventListener('storage', onStoreChange);
}

function getServerSnapshot(): StudentRow | null {
  return null;
}

export default function CourseDiscoveryPage() {
  const student = useSyncExternalStore(subscribe, getSavedStudent, getServerSnapshot);

  return (
    <div className="flex h-screen w-full bg-[#F8F7F4] text-zinc-900 font-sans overflow-hidden">
      <StudentSidebar
        studentId={student?.id || 'SEM'}
        activeNav="bank-soal"
        className="hidden lg:flex"
      />

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        {/* Unified 56px Header Anchor: <header className="h-14"> */}
        <StudentTopHeader
          activeSectionLabel="Katalog & Bank Soal"
          studentName={student?.name || 'Sem (SEM)'}
          studentId={student?.id || 'SEM'}
        />

        <main className="flex-1 overflow-y-auto px-6 py-6 md:px-8 md:py-8 space-y-6 custom-scrollbar">
          <div className="space-y-1">
            <h1 className="font-serif text-2xl font-bold tracking-tight text-zinc-900">
              Katalog & Bank Soal Terintegrasi
            </h1>
            <p className="text-xs text-zinc-600 mt-1">
              Eksplorasi modul sains, matematika murni, dan penalaran analitis dengan silabus bertingkat.
            </p>
          </div>

          <CourseCatalog studentId={student?.id || null} />
        </main>
      </div>
    </div>
  );
}

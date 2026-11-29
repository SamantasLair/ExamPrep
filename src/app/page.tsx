'use client';

import React, { Suspense } from 'react';
import { useStudentPortalVM } from '@/viewmodels/useStudentPortalVM';
import { StudentPortalDashboard } from '@/components/student/portal/StudentPortalDashboard';
import { WelcomeAnimation } from '@/components/ui/WelcomeAnimation';

export default function HomePage() {
  const {
    student,
    examPackages,
    loading,
    showWelcome,
    averageScore,
    hasAttempts,
    scoreTrendText,
    setShowWelcome,
    handleLogout,
    resetExamSession,
  } = useStudentPortalVM();

  const activeStudent = student || {
    id: 'SEM',
    name: 'Sem (SEM)',
    class_name: 'Kelas 12 IPA',
  };

  return (
    <div className="min-h-screen w-full bg-[#F8F7F4]">
      {/* Unified 56px Header Anchor: <header className="h-14"> */}
      {showWelcome && student && (
        <WelcomeAnimation name={student.name} onComplete={() => setShowWelcome(false)} />
      )}
      <Suspense fallback={<div className="min-h-screen bg-[#F8F7F4]" />}>
        <StudentPortalDashboard
          studentName={activeStudent.name}
          studentId={activeStudent.id}
          initialExams={examPackages}
          loading={loading}
          averageScore={averageScore}
          hasAttempts={hasAttempts}
          scoreTrendText={scoreTrendText}
          onResetSession={resetExamSession}
          onLogout={student ? handleLogout : undefined}
        />
      </Suspense>
    </div>
  );
}

'use client';

import { useRef, useState } from 'react';
import {
  BankSoalTab,
  DangerZoneTab,
  TestsTab,
  AttemptsTab,
  StudentsTab,
  AnalyticsTab,
  CoursesTab,
} from '@/components/admin/tabs';
import { BankSoalPickerModal } from '@/components/admin/modals/BankSoalPickerModal';
import { AdminDashboardHeader } from '@/components/admin/AdminDashboardHeader';
import { AdminDashboardSidebar } from '@/components/admin/AdminDashboardSidebar';
import { AdminPrintContainer } from '@/components/admin/AdminPrintContainer';
import { AdminEditorTabContainer } from '@/components/admin/AdminEditorTabContainer';
import { AdminPromptTabContainer } from '@/components/admin/AdminPromptTabContainer';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { clearAllLocalExamData } from '@/lib/cleanSlate';
import { AnimeBox } from '@/components/ui/AnimeBox';
import { useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';
import { useAnalyticsVM } from '@/viewmodels/useAnalyticsVM';
import type { QuestionRow } from '@/lib/types';

const WIPE_TARGET_MAP: Record<string, 'questions' | 'tests' | 'attempts' | 'students' | 'all'> = {
  WIPE_QUESTIONS: 'questions',
  WIPE_TESTS: 'tests',
  WIPE_ATTEMPTS: 'attempts',
  WIPE_STUDENTS: 'students',
  WIPE_ALL: 'all',
};

function extractErrorMessage(json: unknown, fallback: string): string {
  if (json && typeof json === 'object' && 'error' in json) {
    const err = (json as { error?: unknown }).error;
    if (typeof err === 'string' && err) return err;
    if (
      err &&
      typeof err === 'object' &&
      'message' in err &&
      typeof (err as { message?: unknown }).message === 'string' &&
      (err as { message: string }).message
    ) {
      return (err as { message: string }).message;
    }
  }
  return fallback;
}

export function AdminDashboard() {
  const [isSaving, setIsSaving] = useState(false);
  const [pickerModalOpen, setPickerModalOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const inFlightRef = useRef({ wipe: false, register: false });

  const vm = useAdminDashboardVM();
  const { activeTab, setActiveTab } = vm;

  const copyTestLink = (testId: string) => {
    const url = `${window.location.origin}/exam/${testId}`;
    navigator.clipboard.writeText(url);
    alert(`Tautan Ujian Disalin:\n${url}`);
  };

  const executeWipe = async (action: string) => {
    if (inFlightRef.current.wipe) return;
    inFlightRef.current.wipe = true;
    setIsSaving(true);
    let errorMsg: string | null = null;
    try {
      const target = WIPE_TARGET_MAP[action];
      if (target) {
        const res = await fetch('/api/admin/danger-zone', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ target, confirm: 'DELETE' }),
        });
        const json = await res.json().catch(() => null);
        if (!res.ok || (json && typeof json === 'object' && 'error' in json && json.error)) {
          errorMsg = extractErrorMessage(json, `Gagal mengeksekusi penghapusan (HTTP ${res.status})`);
        }
        if (action === 'WIPE_ALL' && !errorMsg) {
          await clearAllLocalExamData();
        }
      } else if (action === 'WIPE_LOCAL') {
        await clearAllLocalExamData();
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal terhubung ke server.';
    } finally {
      inFlightRef.current.wipe = false;
      setIsSaving(false);
    }
    if (errorMsg) alert(errorMsg);
    else alert('Eksekusi berhasil.');
  };

  const handleSingleRegister = async (id: string, name: string) => {
    if (inFlightRef.current.register) return;
    inFlightRef.current.register = true;
    vm.setGeneratingStu(true);
    let errorMsg: string | null = null;
    try {
      const res = await fetch('/api/admin/students', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, name }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || (json && typeof json === 'object' && 'error' in json && json.error)) {
        errorMsg = extractErrorMessage(json, `Gagal mendaftarkan siswa (HTTP ${res.status})`);
      }
    } catch (err) {
      errorMsg = err instanceof Error ? err.message : 'Gagal terhubung ke server.';
    } finally {
      inFlightRef.current.register = false;
      vm.setGeneratingStu(false);
    }
    if (errorMsg) {
      vm.setStuMsg(errorMsg);
    } else {
      vm.setStuMsg(`Siswa ${name} berhasil didaftarkan.`);
      vm.loadStudents();
    }
  };

  const handleAddFromBankSoal = (selectedQuestions: QuestionRow[]) => {
    let injectedText = '\n\n';
    selectedQuestions.forEach(q => { injectedText += `${q.body}\n\n`; });
    vm.setRawMarkdown((prev: string) => prev + injectedText);
    setPickerModalOpen(false);
  };

  const { analysis, loading: analyticsLoading, error: analyticsError } = useAnalyticsVM(vm.selectedTestId);

  return (
    <AnimeBox preset="page" className="h-screen print:h-auto bg-background text-foreground flex flex-col">
      <AdminDashboardHeader
        activeTab={activeTab}
        saving={vm.saving}
        showSettings={vm.showSettings}
        onPrintClick={() => vm.setShowPrintModal(true)}
        onToggleSettings={() => vm.setShowSettings((v) => !v)}
        onSaveExam={vm.handleSave}
      />

      <AdminPrintContainer vm={vm} />

      <div className="flex-1 flex overflow-hidden print:hidden relative">
        <AdminDashboardSidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          editId={vm.editId}
          isCollapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed((v) => !v)}
        />

        <main className="flex-1 min-w-0 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 pb-16 bg-[#F8F7F4]/50 custom-scrollbar relative z-10">
          <Tabs value={activeTab} onValueChange={(val) => setActiveTab(val as typeof activeTab)} className="h-full flex flex-col">
            <TabsList className="hidden">
              <TabsTrigger value="tests">1</TabsTrigger>
              <TabsTrigger value="attempts">2</TabsTrigger>
              <TabsTrigger value="students">3</TabsTrigger>
              <TabsTrigger value="editor">4</TabsTrigger>
              <TabsTrigger value="prompt">5</TabsTrigger>
              <TabsTrigger value="bank">6</TabsTrigger>
              <TabsTrigger value="danger">7</TabsTrigger>
              <TabsTrigger value="courses">8</TabsTrigger>
            </TabsList>

            <TabsContent value="courses" className="flex-1 h-full"><CoursesTab /></TabsContent>
            <TabsContent value="bank" className="flex-1 h-full"><BankSoalTab /></TabsContent>
            <TabsContent value="danger" className="flex-1 h-full"><DangerZoneTab onExecuteWipe={executeWipe} isSaving={isSaving} /></TabsContent>
            <TabsContent value="tests" className="flex-1">
              <TestsTab
                testList={vm.testList}
                onCreateNew={vm.handleCreateNew}
                onEdit={vm.handleEdit}
                onDelete={vm.handleDelete}
                onAnalytics={vm.handleAnalytics}
                onCopyLink={copyTestLink}
              />
            </TabsContent>
            <TabsContent value="attempts" className="flex-1">
              <AttemptsTab attemptList={vm.attemptList} onRefresh={vm.loadAttempts} />
            </TabsContent>
            <TabsContent value="students" className="flex-1">
              <StudentsTab
                studentList={vm.studentList}
                enrollments={vm.enrollments}
                stuPrefix={vm.stuPrefix}
                setStuPrefix={vm.setStuPrefix}
                stuCount={vm.stuCount}
                setStuCount={vm.setStuCount}
                generatingStu={vm.generatingStu}
                stuMsg={vm.stuMsg}
                onGenerateStudents={vm.handleGenerateStudents}
                onRefresh={vm.loadStudents}
                onSingleRegister={handleSingleRegister}
                onAssignCourse={vm.handleAssignCourse}
                onUnassignCourse={vm.handleUnassignCourse}
              />
            </TabsContent>
            <TabsContent value="analytics" className="flex-1">
              <AnalyticsTab analysis={analysis} loading={analyticsLoading} error={analyticsError} onBackToTests={() => setActiveTab('tests')} />
            </TabsContent>
            <TabsContent value="editor" className="flex-1">
              <AdminEditorTabContainer vm={vm} onOpenBankPicker={() => setPickerModalOpen(true)} />
            </TabsContent>
            <TabsContent value="prompt" className="flex-1">
              <AdminPromptTabContainer vm={vm} />
            </TabsContent>
          </Tabs>
        </main>
      </div>

      {pickerModalOpen && (
        <BankSoalPickerModal onClose={() => setPickerModalOpen(false)} onAddSelected={handleAddFromBankSoal} />
      )}
    </AnimeBox>
  );
}

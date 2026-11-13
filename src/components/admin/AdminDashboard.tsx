'use client';

import { useState } from 'react';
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
import { supabase } from '@/lib/supabase';
import { clearAllLocalExamData } from '@/lib/cleanSlate';
import { AnimeBox } from '@/components/ui/AnimeBox';
import { useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';
import { useAnalyticsVM } from '@/viewmodels/useAnalyticsVM';
import type { QuestionRow } from '@/lib/types';

export function AdminDashboard() {
  const [isSaving, setIsSaving] = useState(false);
  const [pickerModalOpen, setPickerModalOpen] = useState(false);

  const vm = useAdminDashboardVM();
  const { activeTab, setActiveTab } = vm;

  const copyTestLink = (testId: string) => {
    const url = `${window.location.origin}/exam/${testId}`;
    navigator.clipboard.writeText(url);
    alert(`Tautan Ujian Disalin:\n${url}`);
  };

  const executeWipe = async (action: string) => {
    setIsSaving(true);
    let err = null;
    if (action === 'WIPE_QUESTIONS') {
      const { error } = await supabase.from('questions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      err = error;
    } else if (action === 'WIPE_TESTS') {
      const { error } = await supabase.from('tests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      err = error;
    } else if (action === 'WIPE_ATTEMPTS') {
      const { error } = await supabase.from('attempts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      err = error;
    } else if (action === 'WIPE_STUDENTS') {
      const { error } = await supabase.from('students').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      err = error;
    } else if (action === 'WIPE_ALL') {
      await supabase.from('attempts').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('tests').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('questions').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await supabase.from('students').delete().neq('id', '00000000-0000-0000-0000-000000000000');
      await clearAllLocalExamData();
    } else if (action === 'WIPE_LOCAL') {
      await clearAllLocalExamData();
    }
    setIsSaving(false);
    if (err) alert(err.message);
    else alert('Eksekusi berhasil.');
  };

  const handleSingleRegister = async (id: string, name: string) => {
    vm.setGeneratingStu(true);
    const { error } = await supabase.from('students').insert([{ id, name }]);
    vm.setGeneratingStu(false);
    if (error) {
      vm.setStuMsg(error.message);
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
        <AdminDashboardSidebar activeTab={activeTab} setActiveTab={setActiveTab} editId={vm.editId} />

        <main className="flex-1 p-4 md:p-8 overflow-y-auto bg-muted/10 custom-scrollbar relative z-10">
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

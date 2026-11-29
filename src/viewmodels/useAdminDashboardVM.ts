import { useState, useCallback, useEffect } from 'react';
import type { TestRow } from '@/lib/types';
import { useAdminTests } from './admin/useAdminTests';
import { useAdminStudents } from './admin/useAdminStudents';
import { useAdminAttempts } from './admin/useAdminAttempts';
import { useAdminEditor } from './admin/useAdminEditor';
import { useAdminPrint } from './admin/useAdminPrint';
import { useAdminPrompt } from './admin/useAdminPrompt';

export type AdminTab = 'tests' | 'attempts' | 'students' | 'editor' | 'prompt' | 'bank' | 'analytics' | 'danger' | 'courses';

export function useAdminDashboardVM() {
  const [activeTab, setActiveTab] = useState<AdminTab>('tests');

  // Domain Sub-Hooks
  const tests = useAdminTests();
  const students = useAdminStudents();
  const attempts = useAdminAttempts();
  const editor = useAdminEditor();
  const print = useAdminPrint();
  const prompt = useAdminPrompt();

  const { loadTests } = tests;
  const { loadAttempts } = attempts;
  const { loadStudents } = students;

  // Tab change initial data loaders
  useEffect(() => {
    if (activeTab === 'tests') loadTests();
    if (activeTab === 'attempts') loadAttempts();
    if (activeTab === 'students') loadStudents();
  }, [activeTab, loadTests, loadAttempts, loadStudents]);

  // Integrated Handlers
  const handleCreateNew = useCallback(() => {
    editor.resetEditor();
    tests.setSaveMsg('');
    setActiveTab('editor');
  }, [editor, tests]);

  const handleEdit = useCallback((t: TestRow) => {
    editor.loadTestIntoEditor(t);
    tests.setSaveMsg('');
    setActiveTab('editor');
  }, [editor, tests]);

  const handleAnalytics = useCallback((id: string) => {
    tests.setSelectedTestId(id);
    setActiveTab('analytics');
  }, [tests]);

  const handleSave = useCallback(async () => {
    await tests.handleSaveTest(
      editor.editId,
      {
        examTitle: editor.examTitle,
        examDescription: editor.examDescription,
        rawMarkdown: editor.rawMarkdown,
        duration: editor.duration,
        passingGrade: editor.passingGrade,
        startAt: editor.startAt,
        endAt: editor.endAt,
        showAnswer: editor.showAnswer,
        immediateFeedback: editor.immediateFeedback,
        enableProctoring: editor.enableProctoring,
        enableTipPenalty: editor.enableTipPenalty,
        penaltyTheoryConfig: editor.penaltyTheoryConfig,
        penaltyPracticeConfig: editor.penaltyPracticeConfig,
      },
      editor.questions,
      () => setActiveTab('tests')
    );
  }, [tests, editor]);

  return {
    // Tab State
    activeTab,
    setActiveTab,

    // Tests State & Methods
    testList: tests.testList,
    selectedTestId: tests.selectedTestId,
    setSelectedTestId: tests.setSelectedTestId,
    saving: tests.saving,
    saveMsg: tests.saveMsg,
    loadTests: tests.loadTests,
    handleDelete: tests.handleDeleteTest,
    handleSave,
    handleCreateNew,
    handleEdit,
    handleAnalytics,

    // Attempts State & Methods
    attemptList: attempts.attemptList,
    loadAttempts: attempts.loadAttempts,

    // Students State & Methods
    studentList: students.studentList,
    enrollments: students.enrollments,
    stuPrefix: students.stuPrefix,
    setStuPrefix: students.setStuPrefix,
    stuCount: students.stuCount,
    setStuCount: students.setStuCount,
    generatingStu: students.generatingStu,
    setGeneratingStu: students.setGeneratingStu,
    stuMsg: students.stuMsg,
    setStuMsg: students.setStuMsg,
    loadStudents: students.loadStudents,
    loadEnrollments: students.loadEnrollments,
    handleGenerateStudents: students.handleGenerateStudents,
    handleAssignCourse: students.handleAssignCourse,
    handleUnassignCourse: students.handleUnassignCourse,

    // Editor State & Methods
    editId: editor.editId,
    rawMarkdown: editor.rawMarkdown,
    setRawMarkdown: editor.setRawMarkdown,
    examTitle: editor.examTitle,
    setExamTitle: editor.setExamTitle,
    examDescription: editor.examDescription,
    setExamDescription: editor.setExamDescription,
    duration: editor.duration,
    setDuration: editor.setDuration,
    passingGrade: editor.passingGrade,
    setPassingGrade: editor.setPassingGrade,
    startAt: editor.startAt,
    setStartAt: editor.setStartAt,
    endAt: editor.endAt,
    setEndAt: editor.setEndAt,
    isDaily: editor.isDaily,
    setIsDaily: editor.setIsDaily,
    showAnswer: editor.showAnswer,
    setShowAnswer: editor.setShowAnswer,
    immediateFeedback: editor.immediateFeedback,
    setImmediateFeedback: editor.setImmediateFeedback,
    enableProctoring: editor.enableProctoring,
    setEnableProctoring: editor.setEnableProctoring,
    enableTipPenalty: editor.enableTipPenalty,
    setEnableTipPenalty: editor.setEnableTipPenalty,
    penaltyTheoryConfig: editor.penaltyTheoryConfig,
    setPenaltyTheoryConfig: editor.setPenaltyTheoryConfig,
    penaltyPracticeConfig: editor.penaltyPracticeConfig,
    setPenaltyPracticeConfig: editor.setPenaltyPracticeConfig,
    showSettings: editor.showSettings,
    setShowSettings: editor.setShowSettings,
    currentPreviewIdx: editor.currentPreviewIdx,
    setCurrentPreviewIdx: editor.setCurrentPreviewIdx,
    slideDir: editor.slideDir,
    setSlideDir: editor.setSlideDir,
    questions: editor.questions,
    handleDailyToggle: editor.handleDailyToggle,

    // Print State & Config
    showPrintModal: print.showPrintModal,
    setShowPrintModal: print.setShowPrintModal,
    printColumns: print.printColumns,
    setPrintColumns: print.setPrintColumns,
    printFontSize: print.printFontSize,
    setPrintFontSize: print.setPrintFontSize,
    printGraphicScale: print.printGraphicScale,
    setPrintGraphicScale: print.setPrintGraphicScale,
    showPrintDiscussion: print.showPrintDiscussion,
    setShowPrintDiscussion: print.setShowPrintDiscussion,
    printPaperSize: print.printPaperSize,
    setPrintPaperSize: print.setPrintPaperSize,
    customPaperWidth: print.customPaperWidth,
    setCustomPaperWidth: print.setCustomPaperWidth,
    customPaperHeight: print.customPaperHeight,
    setCustomPaperHeight: print.setCustomPaperHeight,
    printShowHeader: print.printShowHeader,
    setPrintShowHeader: print.setPrintShowHeader,
    printCustomTitle: print.printCustomTitle,
    setPrintCustomTitle: print.setPrintCustomTitle,
    printSideBySide: print.printSideBySide,
    setPrintSideBySide: print.setPrintSideBySide,
    printAnswersAtEnd: print.printAnswersAtEnd,
    setPrintAnswersAtEnd: print.setPrintAnswersAtEnd,
    printAnswerStyle: print.printAnswerStyle,
    setPrintAnswerStyle: print.setPrintAnswerStyle,
    printCompactLayout: print.printCompactLayout,
    setPrintCompactLayout: print.setPrintCompactLayout,
    printDocumentStyle: print.printDocumentStyle,

    // Prompt Generator State & Methods
    preset: prompt.preset,
    setPreset: prompt.setPreset,
    promptType: prompt.promptType,
    setPromptType: prompt.setPromptType,
    promptCount: prompt.promptCount,
    setPromptCount: prompt.setPromptCount,
    promptLang: prompt.promptLang,
    setPromptLang: prompt.setPromptLang,
    promptLevel: prompt.promptLevel,
    setPromptLevel: prompt.setPromptLevel,
    promptContext: prompt.promptContext,
    setPromptContext: prompt.setPromptContext,
    promptOther: prompt.promptOther,
    setPromptOther: prompt.setPromptOther,
    copiedPrompt: prompt.copiedPrompt,
    promptLabels: prompt.promptLabels,
    setPromptLabels: prompt.setPromptLabels,
    tipsRange: prompt.tipsRange,
    setTipsRange: prompt.setTipsRange,
    isCustomTips: prompt.isCustomTips,
    setIsCustomTips: prompt.setIsCustomTips,
    generatedPrompt: prompt.generatedPrompt,
    handleCopyPrompt: prompt.handleCopyPrompt,
  };
}

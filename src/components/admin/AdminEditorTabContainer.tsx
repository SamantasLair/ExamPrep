'use client';

import React from 'react';
import { EditorTab } from '@/components/admin/tabs/EditorTab';
import { useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';

type VMType = ReturnType<typeof useAdminDashboardVM>;

interface AdminEditorTabContainerProps {
  vm: VMType;
  onOpenBankPicker: () => void;
}

export function AdminEditorTabContainer({ vm, onOpenBankPicker }: AdminEditorTabContainerProps) {
  return (
    <EditorTab
      editId={vm.editId}
      examTitle={vm.examTitle}
      setExamTitle={vm.setExamTitle}
      examDescription={vm.examDescription}
      setExamDescription={vm.setExamDescription}
      duration={vm.duration}
      setDuration={vm.setDuration}
      passingGrade={vm.passingGrade}
      setPassingGrade={vm.setPassingGrade}
      startAt={vm.startAt}
      setStartAt={vm.setStartAt}
      endAt={vm.endAt}
      setEndAt={vm.setEndAt}
      isDaily={vm.isDaily}
      setIsDaily={vm.setIsDaily}
      handleDailyToggle={vm.handleDailyToggle}
      showAnswer={vm.showAnswer}
      setShowAnswer={vm.setShowAnswer}
      immediateFeedback={vm.immediateFeedback}
      setImmediateFeedback={vm.setImmediateFeedback}
      enableProctoring={vm.enableProctoring}
      setEnableProctoring={vm.setEnableProctoring}
      enableTipPenalty={vm.enableTipPenalty}
      setEnableTipPenalty={vm.setEnableTipPenalty}
      penaltyTheoryConfig={vm.penaltyTheoryConfig}
      setPenaltyTheoryConfig={vm.setPenaltyTheoryConfig}
      penaltyPracticeConfig={vm.penaltyPracticeConfig}
      setPenaltyPracticeConfig={vm.setPenaltyPracticeConfig}
      showSettings={vm.showSettings}
      setShowSettings={vm.setShowSettings}
      rawMarkdown={vm.rawMarkdown}
      setRawMarkdown={vm.setRawMarkdown}
      questions={vm.questions}
      currentPreviewIdx={vm.currentPreviewIdx}
      setCurrentPreviewIdx={vm.setCurrentPreviewIdx}
      slideDir={vm.slideDir}
      setSlideDir={vm.setSlideDir}
      saveMsg={vm.saveMsg}
      onOpenBankPicker={onOpenBankPicker}
    />
  );
}

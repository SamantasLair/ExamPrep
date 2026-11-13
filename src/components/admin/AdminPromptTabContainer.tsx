'use client';

import React from 'react';
import { PromptTab } from '@/components/admin/tabs/PromptTab';
import { useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';

type VMType = ReturnType<typeof useAdminDashboardVM>;

interface AdminPromptTabContainerProps {
  vm: VMType;
}

export function AdminPromptTabContainer({ vm }: AdminPromptTabContainerProps) {
  return (
    <PromptTab
      promptType={vm.promptType}
      setPromptType={vm.setPromptType}
      promptCount={vm.promptCount}
      setPromptCount={vm.setPromptCount}
      promptLang={vm.promptLang}
      setPromptLang={vm.setPromptLang}
      promptLevel={vm.promptLevel}
      setPromptLevel={vm.setPromptLevel}
      promptContext={vm.promptContext}
      setPromptContext={vm.setPromptContext}
      promptOther={vm.promptOther}
      setPromptOther={vm.setPromptOther}
      promptLabels={vm.promptLabels}
      setPromptLabels={vm.setPromptLabels}
      tipsRange={vm.tipsRange}
      setTipsRange={vm.setTipsRange}
      isCustomTips={vm.isCustomTips}
      setIsCustomTips={vm.setIsCustomTips}
      generatedPrompt={vm.generatedPrompt}
      copiedPrompt={vm.copiedPrompt}
      onCopyPrompt={vm.handleCopyPrompt}
    />
  );
}

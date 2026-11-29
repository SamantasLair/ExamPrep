'use client';

import React from 'react';
import { PromptTab } from '@/components/admin/tabs/PromptTab';
import { type AdminTab, useAdminDashboardVM } from '@/viewmodels/useAdminDashboardVM';

type VMType = ReturnType<typeof useAdminDashboardVM>;

interface AdminPromptTabContainerProps {
  vm: VMType;
}

export function AdminPromptTabContainer({ vm }: AdminPromptTabContainerProps) {
  return (
    <PromptTab
      preset={vm.preset}
      setPreset={vm.setPreset}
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
      generatedPrompt={vm.generatedPrompt}
      copiedPrompt={vm.copiedPrompt}
      onCopyPrompt={vm.handleCopyPrompt}
      onNavigateTab={(tab) => vm.setActiveTab(tab as AdminTab)}
    />
  );
}

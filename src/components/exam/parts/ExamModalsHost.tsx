'use client';

import React from 'react';
import type { Question } from '@/lib/types';
import { ExamPaletteModal } from './ExamPaletteModal';
import { ExamSubmitDialog } from './ExamSubmitDialog';
import { ExamScratchpadModal } from './ExamScratchpadModal';
import { ExamCommandPaletteDialog, type CommandActionItem } from './ExamCommandPaletteDialog';
import { ExamHelpDialog } from './ExamHelpDialog';

export type { CommandActionItem };

export interface ExamModalsHostProps {
  paletteOpen: boolean;
  onPaletteOpenChange?: (open: boolean) => void;
  setPaletteOpen?: (open: boolean) => void;
  questions: Question[];
  answers: Record<string | number, string>;
  flaggedMap: Record<string, boolean>;
  currentSingleIdx: number;
  displayMode: '1' | '5' | 'all';
  paletteFilter: 'all' | 'unanswered' | 'flagged' | 'answered';
  setPaletteFilter: (filter: 'all' | 'unanswered' | 'flagged' | 'answered') => void;
  onJumpToQuestion: (qId: string) => void;
  onJumpToFirstUnanswered: () => void;
  answeredCount: number;
  flaggedCount: number;

  showConfirm?: boolean;
  submitDialogOpen?: boolean;
  setShowConfirm?: (open: boolean) => void;
  onSubmitDialogOpenChange?: (open: boolean) => void;
  totalQuestions?: number;
  onSubmit: () => void;
  isSubmitting?: boolean;

  scratchpadOpen: boolean;
  setScratchpadOpen?: (open: boolean) => void;
  onScratchpadOpenChange?: (open: boolean) => void;
  scratchpadMinimized: boolean;
  onToggleMinimizeScratchpad?: () => void;
  setScratchpadMinimized?: (action: boolean | ((prev: boolean) => boolean)) => void;
  scratchpadText: string;
  onChangeScratchpadText?: (text: string) => void;
  handleScratchpadChange?: (text: string) => void;

  commandPaletteOpen: boolean;
  setCommandPaletteOpen?: (open: boolean) => void;
  onCommandPaletteOpenChange?: (open: boolean) => void;
  commandSearch: string;
  setCommandSearch?: (search: string) => void;
  onCommandSearchChange?: (search: string) => void;
  actions?: CommandActionItem[];
  commandActions?: CommandActionItem[];

  helpOpen: boolean;
  setHelpOpen?: (open: boolean) => void;
  onHelpOpenChange?: (open: boolean) => void;
}

export function ExamModalsHost(props: ExamModalsHostProps): React.JSX.Element {
  const {
    paletteOpen,
    onPaletteOpenChange,
    setPaletteOpen,
    questions,
    answers,
    flaggedMap,
    currentSingleIdx,
    displayMode,
    paletteFilter,
    setPaletteFilter,
    onJumpToQuestion,
    onJumpToFirstUnanswered,
    answeredCount,
    flaggedCount,
    showConfirm,
    submitDialogOpen,
    setShowConfirm,
    onSubmitDialogOpenChange,
    totalQuestions,
    onSubmit,
    isSubmitting,
    scratchpadOpen,
    setScratchpadOpen,
    onScratchpadOpenChange,
    scratchpadMinimized,
    onToggleMinimizeScratchpad,
    setScratchpadMinimized,
    scratchpadText,
    onChangeScratchpadText,
    handleScratchpadChange,
    commandPaletteOpen,
    setCommandPaletteOpen,
    onCommandPaletteOpenChange,
    commandSearch,
    setCommandSearch,
    onCommandSearchChange,
    actions,
    commandActions,
    helpOpen,
    setHelpOpen,
    onHelpOpenChange,
  } = props;

  const isPaletteOpen = paletteOpen;
  const handlePaletteChange = onPaletteOpenChange ?? setPaletteOpen ?? (() => {});

  const isSubmitOpen = submitDialogOpen ?? showConfirm ?? false;
  const handleSubmitChange = onSubmitDialogOpenChange ?? setShowConfirm ?? (() => {});

  const isScratchpadActive = scratchpadOpen;
  const handleScratchpadToggle = onScratchpadOpenChange ?? setScratchpadOpen ?? (() => {});
  const handleMinimize = onToggleMinimizeScratchpad ?? (() => {
    setScratchpadMinimized?.(prev => !prev);
  });
  const handleTextChange = onChangeScratchpadText ?? handleScratchpadChange ?? (() => {});

  const isCommandActive = commandPaletteOpen;
  const handleCommandOpenChange = onCommandPaletteOpenChange ?? setCommandPaletteOpen ?? (() => {});
  const handleSearchChange = onCommandSearchChange ?? setCommandSearch ?? (() => {});
  const resolvedActions = actions ?? commandActions ?? [];

  const isHelpActive = helpOpen;
  const handleHelpChange = onHelpOpenChange ?? setHelpOpen ?? (() => {});

  return (
    <>
      <ExamPaletteModal
        open={isPaletteOpen}
        onOpenChange={handlePaletteChange}
        questions={questions}
        answers={answers}
        flaggedMap={flaggedMap}
        currentSingleIdx={currentSingleIdx}
        displayMode={displayMode}
        paletteFilter={paletteFilter}
        setPaletteFilter={setPaletteFilter}
        onJumpToQuestion={onJumpToQuestion}
        onJumpToFirstUnanswered={onJumpToFirstUnanswered}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
      />

      <ExamSubmitDialog
        open={isSubmitOpen}
        onOpenChange={handleSubmitChange}
        totalQuestions={totalQuestions ?? questions.length}
        answeredCount={answeredCount}
        flaggedCount={flaggedCount}
        onSubmit={onSubmit}
        isSubmitting={isSubmitting}
      />

      <ExamScratchpadModal
        open={isScratchpadActive}
        onOpenChange={handleScratchpadToggle}
        minimized={scratchpadMinimized}
        onToggleMinimize={handleMinimize}
        text={scratchpadText}
        onChangeText={handleTextChange}
      />

      <ExamCommandPaletteDialog
        open={isCommandActive}
        onOpenChange={handleCommandOpenChange}
        search={commandSearch}
        onSearchChange={handleSearchChange}
        actions={resolvedActions}
      />

      <ExamHelpDialog
        open={isHelpActive}
        onOpenChange={handleHelpChange}
      />
    </>
  );
}

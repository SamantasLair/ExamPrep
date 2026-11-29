'use client';

import React from 'react';
import type { Question } from '@/lib/types';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Settings2 } from 'lucide-react';
import { EditorialToast } from '@/components/ui/editorial-toast';
import { EditorSettingsPanel } from '@/components/admin/editor/EditorSettingsPanel';
import { EditorToolbar } from '@/components/admin/editor/EditorToolbar';
import { EditorPreviewPanel } from '@/components/admin/editor/EditorPreviewPanel';
import { ImageInsertModal } from '@/components/admin/modals/ImageInsertModal';
import { DiagramBuilderModal } from '@/components/admin/modals/DiagramBuilderModal';

interface EditorTabProps {
  editId: string | null;
  examTitle: string;
  setExamTitle: (val: string) => void;
  examDescription: string;
  setExamDescription: (val: string) => void;
  duration: number;
  setDuration: (val: number) => void;
  passingGrade: number;
  setPassingGrade: (val: number) => void;
  startAt: string;
  setStartAt: (val: string) => void;
  endAt: string;
  setEndAt: (val: string) => void;
  isDaily: boolean;
  setIsDaily: (val: boolean) => void;
  handleDailyToggle: (val: boolean) => void;
  showAnswer: boolean;
  setShowAnswer: (val: boolean) => void;
  immediateFeedback: boolean;
  setImmediateFeedback: (val: boolean) => void;
  enableProctoring?: boolean;
  setEnableProctoring?: (val: boolean) => void;
  enableTipPenalty: boolean;
  setEnableTipPenalty: (val: boolean) => void;
  penaltyTheoryConfig: string;
  setPenaltyTheoryConfig: (val: string) => void;
  penaltyPracticeConfig: string;
  setPenaltyPracticeConfig: (val: string) => void;
  showSettings: boolean;
  setShowSettings: React.Dispatch<React.SetStateAction<boolean>>;
  rawMarkdown: string;
  setRawMarkdown: React.Dispatch<React.SetStateAction<string>>;
  questions: Question[];
  currentPreviewIdx: number;
  setCurrentPreviewIdx: React.Dispatch<React.SetStateAction<number>>;
  slideDir: 'left' | 'right';
  setSlideDir: (dir: 'left' | 'right') => void;
  saveMsg: string | null;
  onOpenBankPicker: () => void;
}

export function EditorTab({
  editId, examTitle, setExamTitle, examDescription, setExamDescription,
  duration, setDuration, passingGrade, setPassingGrade, startAt, setStartAt,
  endAt, setEndAt, isDaily, handleDailyToggle, showAnswer, setShowAnswer,
  immediateFeedback, setImmediateFeedback, enableProctoring = true, setEnableProctoring,
  enableTipPenalty, setEnableTipPenalty,
  penaltyTheoryConfig, setPenaltyTheoryConfig, penaltyPracticeConfig, setPenaltyPracticeConfig,
  showSettings, setShowSettings, rawMarkdown, setRawMarkdown, questions,
  currentPreviewIdx, setCurrentPreviewIdx, slideDir, setSlideDir, saveMsg, onOpenBankPicker,
}: EditorTabProps) {
  const [imageModalOpen, setImageModalOpen] = React.useState(false);
  const [diagramModalOpen, setDiagramModalOpen] = React.useState(false);
  const lineCount = rawMarkdown.split('\n').length;

  const handleInsertMarkdown = (snippet: string) => {
    setRawMarkdown((prev) => {
      if (!prev) return snippet.trim();
      const needsDoubleNewline = !prev.endsWith('\n\n') && !snippet.startsWith(' ');
      const needsSingleNewline = prev.endsWith('\n') && !prev.endsWith('\n\n');
      const spacer = snippet.startsWith(' ') ? '' : needsDoubleNewline ? (needsSingleNewline ? '\n' : '\n\n') : '';
      return prev + spacer + snippet;
    });
  };

  return (
    <div className="flex-1 space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <EditorialToast
        message={saveMsg}
        onClear={() => {}}
      />

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
            {editId ? 'Edit Konfigurasi Ujian' : 'Editor Ujian Baru'}
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            ({questions.length} Butir Soal Terurai)
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowSettings((prev) => !prev)}
            className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-foreground"
          >
            <Settings2 className="w-3.5 h-3.5 text-[#23533B]" />
            {showSettings ? 'Tutup Pengaturan' : 'Pengaturan Ujian'}
          </Button>
        </div>
      </div>

      {showSettings && (
        <EditorSettingsPanel
          examTitle={examTitle}
          setExamTitle={setExamTitle}
          examDescription={examDescription}
          setExamDescription={setExamDescription}
          duration={duration}
          setDuration={setDuration}
          passingGrade={passingGrade}
          setPassingGrade={setPassingGrade}
          startAt={startAt}
          setStartAt={setStartAt}
          endAt={endAt}
          setEndAt={setEndAt}
          isDaily={isDaily}
          handleDailyToggle={handleDailyToggle}
          showAnswer={showAnswer}
          setShowAnswer={setShowAnswer}
          immediateFeedback={immediateFeedback}
          setImmediateFeedback={setImmediateFeedback}
          enableProctoring={enableProctoring}
          setEnableProctoring={setEnableProctoring || (() => {})}
          enableTipPenalty={enableTipPenalty}
          setEnableTipPenalty={setEnableTipPenalty}
          penaltyTheoryConfig={penaltyTheoryConfig}
          setPenaltyTheoryConfig={setPenaltyTheoryConfig}
          penaltyPracticeConfig={penaltyPracticeConfig}
          setPenaltyPracticeConfig={setPenaltyPracticeConfig}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[500px] lg:h-[600px] xl:h-[700px]">
        {/* Editor Code Input Card */}
        <Card className="flex flex-col shadow-sm h-[500px] lg:h-full border-border/60 rounded-2xl overflow-hidden hover:border-primary/30 transition-colors">
          <CardHeader className="py-2.5 px-4 border-b flex-none bg-muted/10">
            <EditorToolbar
              onOpenBankPicker={onOpenBankPicker}
              onOpenImageModal={() => setImageModalOpen(true)}
              onOpenDiagramBuilder={() => setDiagramModalOpen(true)}
              onInsertMarkdown={handleInsertMarkdown}
              lineCount={lineCount}
            />
          </CardHeader>
          <CardContent className="flex-1 p-0 overflow-hidden relative">
            <Textarea
              value={rawMarkdown}
              onChange={(e) => setRawMarkdown(e.target.value)}
              className="absolute inset-0 h-full font-mono text-sm resize-none border-0 focus-visible:ring-0 rounded-none p-4 md:p-5 bg-background/50 leading-relaxed"
              placeholder="Ketik atau tempel Markdown soal di sini..."
            />
          </CardContent>
        </Card>

        {/* Live Preview Card */}
        <EditorPreviewPanel
          questions={questions}
          currentPreviewIdx={currentPreviewIdx}
          setCurrentPreviewIdx={setCurrentPreviewIdx}
          slideDir={slideDir}
          setSlideDir={setSlideDir}
        />
      </div>

      <ImageInsertModal
        open={imageModalOpen}
        onClose={() => setImageModalOpen(false)}
        onInsert={(snippet: string) => handleInsertMarkdown(snippet)}
      />

      <DiagramBuilderModal
        open={diagramModalOpen}
        onClose={() => setDiagramModalOpen(false)}
        onInsert={(dsl: string) => handleInsertMarkdown(dsl)}
      />
    </div>
  );
}

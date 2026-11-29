'use client';

import React from 'react';
import type { PromptPreset } from '@/viewmodels/admin/promptStudioTemplates';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';
import { PromptPresetSelector } from './prompt/PromptPresetSelector';
import { PromptConfigForm } from './prompt/PromptConfigForm';
import { Button } from '@/components/ui/button';
import { EditorialToast } from '@/components/ui/editorial-toast';
import { Copy, Check, Upload, BookOpen, Sparkles } from 'lucide-react';

interface PromptTabProps {
  preset?: PromptPreset;
  setPreset?: (val: PromptPreset) => void;
  promptType: string;
  setPromptType: (val: string) => void;
  promptCount: string;
  setPromptCount: (val: string) => void;
  promptLang: string;
  setPromptLang: (val: string) => void;
  promptLevel: string;
  setPromptLevel: (val: string) => void;
  promptContext: string;
  setPromptContext: (val: string) => void;
  promptOther: string;
  setPromptOther: (val: string) => void;
  promptLabels: LabelTaxonomy;
  setPromptLabels: React.Dispatch<React.SetStateAction<LabelTaxonomy>>;
  generatedPrompt: string;
  copiedPrompt: boolean;
  onCopyPrompt: () => void;
  onNavigateTab?: (tab: string) => void;
}

export function PromptTab({
  preset = 'questions',
  setPreset,
  promptType,
  setPromptType,
  promptCount,
  setPromptCount,
  promptLang,
  setPromptLang,
  promptLevel,
  setPromptLevel,
  promptContext,
  setPromptContext,
  promptOther,
  setPromptOther,
  promptLabels,
  setPromptLabels,
  generatedPrompt,
  copiedPrompt,
  onCopyPrompt,
  onNavigateTab,
}: PromptTabProps) {
  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-3 duration-300 pb-20 text-left">
      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#E6E4DD]">
        <div className="flex items-center">
          <h1 className="text-xl font-serif font-bold tracking-tight text-foreground whitespace-nowrap">
            LLM Co-Creation Prompt Studio
          </h1>
          <span className="font-mono text-xs text-muted-foreground ml-2">
            (Gemini &bull; NotebookLM &bull; Agy)
          </span>
        </div>

        <div className="flex items-center gap-2">
          {onNavigateTab && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onNavigateTab('bank')}
                className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-foreground"
              >
                <Upload className="w-3.5 h-3.5 text-[#23533B]" /> Impor Batch
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onNavigateTab('courses')}
                className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-foreground"
              >
                <BookOpen className="w-3.5 h-3.5 text-[#23533B]" /> Modul Kursus
              </Button>
            </>
          )}
          <Button
            size="sm"
            onClick={onCopyPrompt}
            className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs font-medium"
          >
            {copiedPrompt ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copiedPrompt ? 'Tersalin!' : 'Salin Prompt'}
          </Button>
        </div>
      </div>

      {/* Editorial Toast Feedback */}
      <EditorialToast
        message={copiedPrompt ? 'Prompt berhasil disalin ke clipboard! Siap ditempel ke Gemini / NotebookLM.' : null}
        onClear={() => {}}
      />

      {/* 2-Column Studio Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left Column: Preset Selector + Config Form */}
        <div className="lg:col-span-5 p-4 rounded-xl border border-[#E6E4DD] bg-card shadow-2xs space-y-4">
          <PromptPresetSelector
            currentPreset={preset}
            onSelectPreset={(p) => setPreset && setPreset(p)}
          />
          <PromptConfigForm
            preset={preset}
            promptType={promptType}
            setPromptType={setPromptType}
            promptCount={promptCount}
            setPromptCount={setPromptCount}
            promptLang={promptLang}
            setPromptLang={setPromptLang}
            promptLevel={promptLevel}
            setPromptLevel={setPromptLevel}
            promptContext={promptContext}
            setPromptContext={setPromptContext}
            promptOther={promptOther}
            setPromptOther={setPromptOther}
            promptLabels={promptLabels}
            setPromptLabels={setPromptLabels}
          />
        </div>

        {/* Right Column: Live Generated Prompt Output */}
        <div className="lg:col-span-7 flex flex-col rounded-xl border border-[#E6E4DD] bg-card shadow-2xs overflow-hidden h-[680px]">
          <div className="p-3 border-b border-[#E6E4DD] bg-[#F8F7F4] flex items-center justify-between">
            <span className="font-serif text-xs font-bold text-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#23533B]" /> Live Prompt Artifact
            </span>
            <span className="font-mono text-[11px] text-muted-foreground">Otomatis Ter-generate</span>
          </div>

          <pre className="flex-1 p-4 overflow-y-auto font-mono text-xs leading-relaxed text-foreground bg-background whitespace-pre-wrap select-all custom-scrollbar">
            {generatedPrompt}
          </pre>
        </div>
      </div>
    </div>
  );
}

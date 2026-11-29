import React from 'react';
import type { PromptPreset } from '@/viewmodels/admin/promptStudioTemplates';
import { ListChecks, FileText, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PromptPresetSelectorProps {
  currentPreset: PromptPreset;
  onSelectPreset: (preset: PromptPreset) => void;
}

export function PromptPresetSelector({
  currentPreset,
  onSelectPreset,
}: PromptPresetSelectorProps) {
  const presets: { id: PromptPreset; title: string; subtitle: string; icon: React.ComponentType<{ className?: string }> }[] = [
    {
      id: 'questions',
      title: 'Soal Ujian & Kuis',
      subtitle: 'Markdown DSL (PILGAN, MULTI, ESSAY) + TIPS & Pembahasan',
      icon: ListChecks,
    },
    {
      id: 'stimulus',
      title: 'Wacana Berantai / Stimulus',
      subtitle: 'Reading Passage (NotebookLM / Gemini) + Soal Analitis',
      icon: FileText,
    },
    {
      id: 'course',
      title: 'Blueprint Silabus Kursus',
      subtitle: 'JSON Schema terstandar untuk impor 1-klik di CourseBlueprint',
      icon: Sparkles,
    },
  ];

  return (
    <div className="space-y-2">
      <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
        Pilih Preset Template AI
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {presets.map((p) => {
          const Icon = p.icon;
          const isSelected = currentPreset === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPreset(p.id)}
              className={cn(
                'flex flex-col text-left p-3 rounded-xl border transition-all duration-200 select-none cursor-pointer',
                isSelected
                  ? 'border-[#23533B] bg-[#23533B]/5 shadow-xs ring-1 ring-[#23533B]/20'
                  : 'border-[#E6E4DD] bg-card hover:bg-[#F8F7F4] hover:border-border'
              )}
            >
              <div className="flex items-center gap-2 mb-1">
                <div
                  className={cn(
                    'w-6 h-6 rounded-lg flex items-center justify-center shrink-0 text-xs',
                    isSelected
                      ? 'bg-[#23533B] text-white'
                      : 'bg-muted text-muted-foreground'
                  )}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-xs text-foreground truncate">
                  {p.title}
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground line-clamp-2 leading-tight">
                {p.subtitle}
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

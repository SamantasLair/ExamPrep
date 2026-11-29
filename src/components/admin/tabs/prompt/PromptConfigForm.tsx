import React from 'react';
import type { PromptPreset } from '@/viewmodels/admin/promptStudioTemplates';
import type { LabelTaxonomy } from '@/components/exam/LabelSelector';
import { LabelSelector } from '@/components/exam/LabelSelector';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface PromptConfigFormProps {
  preset: PromptPreset;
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
}

export function PromptConfigForm({
  preset,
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
}: PromptConfigFormProps) {
  return (
    <div className="space-y-4 pt-1">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {preset === 'questions' && (
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Tipe Soal</Label>
            <select
              value={promptType}
              onChange={(e) => setPromptType(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-[#E6E4DD] bg-background text-xs font-medium text-foreground outline-none focus:ring-1 focus:ring-[#23533B]"
            >
              <option value="Pilihan Ganda (PILGAN)">Pilihan Ganda (PILGAN)</option>
              <option value="Pilihan Ganda Kompleks (MULTI)">Pilihan Ganda Kompleks (MULTI)</option>
              <option value="Esai Terbuka (ESSAY)">Esai Terbuka (ESSAY)</option>
            </select>
          </div>
        )}

        {preset === 'questions' && (
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold text-muted-foreground">Jumlah Butir</Label>
            <Input
              type="number"
              value={promptCount}
              onChange={(e) => setPromptCount(e.target.value)}
              className="h-8 rounded-lg border-[#E6E4DD] text-xs font-mono"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">Jenjang Target</Label>
          <select
            value={promptLevel}
            onChange={(e) => setPromptLevel(e.target.value)}
            className="w-full h-8 px-2.5 rounded-lg border border-[#E6E4DD] bg-background text-xs font-medium text-foreground outline-none focus:ring-1 focus:ring-[#23533B]"
          >
            <option value="SMA">SMA</option>
            <option value="UTBK / SNBT">UTBK / SNBT</option>
            <option value="KULIAH">KULIAH</option>
            <option value="OLIMPIADE">OLIMPIADE</option>
          </select>
        </div>

        <div className="space-y-1.5">
          <Label className="text-xs font-semibold text-muted-foreground">Bahasa Pengantar</Label>
          <select
            value={promptLang}
            onChange={(e) => setPromptLang(e.target.value)}
            className="w-full h-8 px-2.5 rounded-lg border border-[#E6E4DD] bg-background text-xs font-medium text-foreground outline-none focus:ring-1 focus:ring-[#23533B]"
          >
            <option value="Indonesia">Bahasa Indonesia</option>
            <option value="English">Bahasa Inggris (English)</option>
            <option value="Bilingual">Bilingual (Indo - Eng)</option>
          </select>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold text-muted-foreground">
          {preset === 'course' ? 'Topik / Judul Kursus' : preset === 'stimulus' ? 'Tema Wacana / Teks' : 'Topik / Konteks Materi'}
        </Label>
        <Input
          value={promptContext}
          onChange={(e) => setPromptContext(e.target.value)}
          placeholder="Misal: Termodinamika Fluida, Literasi Kritis AI, Geometri 3D..."
          className="h-8 rounded-lg border-[#E6E4DD] text-xs"
        />
      </div>

      <div className="space-y-1.5">
        <Label className="text-xs font-semibold text-muted-foreground">Catatan Tambahan / Fokus Spesifik</Label>
        <Textarea
          value={promptOther}
          onChange={(e) => setPromptOther(e.target.value)}
          placeholder="Instruksi khusus, batasan rumus, gaya bahasa, atau studi kasus..."
          className="h-16 resize-none rounded-lg border-[#E6E4DD] text-xs"
        />
      </div>

      <div className="space-y-1.5 border-t border-[#E6E4DD] pt-3">
        <Label className="text-xs font-semibold text-muted-foreground">Label Taksonomi Tambahan</Label>
        <div className="max-h-36 overflow-y-auto custom-scrollbar p-1 border border-[#E6E4DD] rounded-lg bg-background">
          <LabelSelector selectedLabels={promptLabels} onChange={setPromptLabels} />
        </div>
      </div>
    </div>
  );
}

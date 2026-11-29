'use client';

import React, { useState } from 'react';
import { parseCourseMarkdown } from '@/lib/courseParser';
import { ContentBlockList } from '@/components/exam/ContentBlockRenderer';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Edit3, Eye, Plus, Columns2 } from 'lucide-react';
import { UnitQuestionList } from './UnitQuestionList';

interface UnitNodeEditorProps {
  activeNode: { type: string; id: string };
  formData: Record<string, unknown>;
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  onOpenBankPicker?: () => void;
}

export function UnitNodeEditor({ activeNode, formData, setFormData, onOpenBankPicker }: UnitNodeEditorProps) {
  const [viewMode, setViewMode] = useState<'split' | 'editor' | 'preview'>('split');

  const insertSnippet = (snippet: string) => {
    setFormData(prev => ({ ...prev, content: String(prev.content || '') + snippet }));
  };

  if (activeNode.type === 'material') {
    const parsedBlocks = parseCourseMarkdown(String(formData.content || ''));
    return (
      <div className="h-[calc(100dvh-230px)] min-h-[460px] flex flex-col gap-2.5 pb-2 min-w-0 w-full">
        <div className="flex items-center gap-3 shrink-0 min-w-0 w-full">
          <div className="flex-1 flex items-center gap-2 min-w-0">
            <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">Judul *</label>
            <Input
              value={String(formData.title || '')}
              onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Judul materi pembelajaran..."
              className="h-8 text-xs rounded-lg border-[#E6E4DD]"
            />
          </div>
          <div className="flex items-center gap-2 w-44 shrink-0">
            <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">Estimasi</label>
            <Input
              type="number"
              min={1}
              value={Number(formData.estimated_read_minutes ?? 5)}
              onChange={e => setFormData(prev => ({ ...prev, estimated_read_minutes: Number(e.target.value) }))}
              className="h-8 text-xs rounded-lg border-[#E6E4DD]"
            />
            <span className="text-[11px] text-muted-foreground">Mnt</span>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 shrink-0 px-2 py-1 bg-[#F8F7F4] rounded-lg border border-[#E6E4DD] min-w-0 w-full">
          <div className="inline-flex items-center p-0.5 bg-background rounded-md border border-[#E6E4DD] text-xs">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-sm text-[11px] font-medium transition-colors ${viewMode === 'split' ? 'bg-[#23533B] text-white' : 'text-muted-foreground hover:text-foreground'}`}
              title="Tampilan berdampingan"
            >
              <Columns2 className="size-3" /> Split
            </button>
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-sm text-[11px] font-medium transition-colors ${viewMode === 'editor' ? 'bg-[#23533B] text-white' : 'text-muted-foreground hover:text-foreground'}`}
              title="Fokus editor penuh"
            >
              <Edit3 className="size-3" /> Editor
            </button>
            <button
              type="button"
              onClick={() => setViewMode('preview')}
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-sm text-[11px] font-medium transition-colors ${viewMode === 'preview' ? 'bg-[#23533B] text-white' : 'text-muted-foreground hover:text-foreground'}`}
              title="Fokus pratinjau penuh"
            >
              <Eye className="size-3" /> Preview
            </button>
          </div>

          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
            <button type="button" onClick={() => insertSnippet('\n\n---page: Judul Halaman---\n\n')} className="inline-flex items-center h-6 px-2 text-[11px] font-mono whitespace-nowrap rounded-md border border-[#E6E4DD] bg-background hover:bg-[#E6F2EC] text-[#1F5138] transition-colors" title="Sisipkan pemisah halaman">+ Halaman</button>
            <button type="button" onClick={() => insertSnippet('\n\n:::tip\n**Catatan Kunci:**\nIsi poin penting di sini.\n:::\n\n')} className="inline-flex items-center h-6 px-2 text-[11px] font-mono whitespace-nowrap rounded-md border border-[#E6E4DD] bg-background hover:bg-[#E6F2EC] text-[#1F5138] transition-colors" title="Sisipkan kotak catatan">+ Callout Tip</button>
            <button type="button" onClick={() => insertSnippet('\n\n$$\nf(x) = \\int_{a}^{b} g(t) \\, dt\n$$\n\n')} className="inline-flex items-center h-6 px-2 text-[11px] font-mono whitespace-nowrap rounded-md border border-[#E6E4DD] bg-background hover:bg-[#E6F2EC] text-[#1F5138] transition-colors" title="Sisipkan rumus KaTeX">+ Rumus $$</button>
            <button type="button" onClick={() => insertSnippet('\n\n:::columns\n:::col\nKolom Kiri (Konsep)\n:::\n:::col\nKolom Kanan (Visual/Contoh)\n:::\n:::\n\n')} className="inline-flex items-center h-6 px-2 text-[11px] font-mono whitespace-nowrap rounded-md border border-[#E6E4DD] bg-background hover:bg-[#E6F2EC] text-[#1F5138] transition-colors" title="Sisipkan 2 kolom">+ Split 2 Kolom</button>
          </div>
        </div>

        <div className={`flex-1 min-h-0 min-w-0 w-full ${viewMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-3' : 'flex flex-col'}`}>
          {(viewMode === 'split' || viewMode === 'editor') && (
            <div className="flex flex-col h-full rounded-xl border border-[#E6E4DD] overflow-hidden bg-background">
              <div className="px-3 py-1.5 border-b border-[#E6E4DD] text-xs font-semibold text-foreground flex items-center gap-1.5 bg-[#F8F7F4]">
                <Edit3 className="size-3 text-[#1F5138]" /> Markdown Source
              </div>
              <textarea
                value={String(formData.content || '')}
                onChange={e => setFormData(prev => ({ ...prev, content: e.target.value }))}
                placeholder="Tulis materi (KaTeX $...$, diagram, callout, <!-- step -->)..."
                className="flex-1 w-full p-4 pb-10 font-mono text-xs resize-none bg-transparent outline-none custom-scrollbar"
              />
            </div>
          )}
          {(viewMode === 'split' || viewMode === 'preview') && (
            <div className="flex flex-col h-full rounded-xl border border-[#E6E4DD] overflow-hidden bg-background">
              <div className="px-3 py-1.5 border-b border-[#E6E4DD] text-xs font-semibold text-foreground flex items-center gap-1.5 bg-[#F8F7F4]">
                <Eye className="size-3 text-[#1F5138]" /> KaTeX Live Preview
              </div>
              <div className="flex-1 p-4 pb-10 overflow-y-auto custom-scrollbar space-y-3">
                {parsedBlocks.length === 0 ? (
                  <span className="text-xs text-muted-foreground italic">Belum ada konten.</span>
                ) : (
                  <ContentBlockList blocks={parsedBlocks} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Judul {activeNode.type === 'quiz' ? 'Kuis' : 'Latihan'} *</label>
          <Input value={String(formData.title || '')} onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))} className="h-8 text-xs rounded-lg border-[#E6E4DD]" />
        </div>
        {activeNode.type === 'quiz' && (
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Passing Grade (%)</label>
            <Input type="number" min={0} max={100} value={Number(formData.passing_score ?? 70)} onChange={e => setFormData(prev => ({ ...prev, passing_score: Number(e.target.value) }))} className="h-8 text-xs rounded-lg border-[#E6E4DD]" />
          </div>
        )}
      </div>

      <div className="rounded-xl border border-[#E6E4DD] p-4 space-y-3 bg-[#F8F7F4]">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-semibold text-foreground">Daftar Pertanyaan ({Array.isArray(formData.question_ids) ? formData.question_ids.length : 0})</h4>
            <p className="text-[11px] text-muted-foreground">Pilih atau tautkan soal dari bank soal terpusat.</p>
          </div>
          {onOpenBankPicker && (
            <Button size="sm" variant="outline" onClick={onOpenBankPicker} className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-background">
              <Plus className="size-3.5" /> Pilih Soal dari Bank Soal
            </Button>
          )}
        </div>
        <UnitQuestionList
          questionIds={Array.isArray(formData.question_ids) ? (formData.question_ids as string[]) : []}
          onReorder={(newIds) => setFormData(prev => ({ ...prev, question_ids: newIds }))}
          onRemove={(qid) => setFormData(prev => ({
            ...prev,
            question_ids: (Array.isArray(prev.question_ids) ? (prev.question_ids as string[]) : []).filter((x: string) => x !== qid),
          }))}
        />
      </div>
    </div>
  );
}

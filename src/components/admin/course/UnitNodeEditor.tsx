'use client';

import React from 'react';
import { parseCourseMarkdown } from '@/lib/courseParser';
import { ContentBlockRenderer } from '@/components/exam/ContentBlockRenderer';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Edit3, Eye, Plus, AlertCircle } from 'lucide-react';

interface UnitNodeEditorProps {
  activeNode: { type: string; id: string };
  formData: Record<string, unknown>;
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
  onOpenBankPicker?: () => void;
}

export function UnitNodeEditor({ activeNode, formData, setFormData, onOpenBankPicker }: UnitNodeEditorProps) {
  if (activeNode.type === 'material') {
    const parsedBlocks = parseCourseMarkdown(String(formData.content || ''));
    return (
      <div className="h-[calc(100vh-280px)] min-h-[400px] flex flex-col gap-3">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 shrink-0">
          <div className="md:col-span-2 space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Judul Materi *</label>
            <Input value={String(formData.title || '')} onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))} />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Estimasi Baca (Menit)</label>
            <Input
              type="number"
              min={1}
              value={Number(formData.estimated_read_minutes ?? 5)}
              onChange={e => setFormData(prev => ({ ...prev, estimated_read_minutes: Number(e.target.value) }))}
            />
          </div>
        </div>
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-3 min-h-0">
          <div className="flex flex-col h-full rounded-lg border border-border/60 overflow-hidden bg-background">
            <div className="px-3 py-1.5 border-b border-border/40 text-xs font-medium text-muted-foreground flex items-center gap-1.5 bg-muted/20">
              <Edit3 className="size-3" /> Markdown Source
            </div>
            <textarea
              value={String(formData.content || '')}
              onChange={e => setFormData(prev => ({ ...prev, content: e.target.value }))}
              placeholder="Tulis materi (KaTeX $...$, diagram, callout)..."
              className="flex-1 w-full p-3 font-mono text-xs resize-none bg-transparent outline-none custom-scrollbar"
            />
          </div>
          <div className="flex flex-col h-full rounded-lg border border-border/60 overflow-hidden bg-background">
            <div className="px-3 py-1.5 border-b border-border/40 text-xs font-medium text-muted-foreground flex items-center gap-1.5 bg-muted/20">
              <Eye className="size-3" /> KaTeX Live Preview
            </div>
            <div className="flex-1 p-3 overflow-y-auto custom-scrollbar space-y-3">
              {parsedBlocks.length === 0 ? (
                <span className="text-xs text-muted-foreground italic">Belum ada konten.</span>
              ) : (
                parsedBlocks.map((b, i) => <ContentBlockRenderer key={i} block={b} />)
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Exercise or Quiz
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">
            Judul {activeNode.type === 'quiz' ? 'Kuis' : 'Latihan'} *
          </label>
          <Input value={String(formData.title || '')} onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))} />
        </div>
        {activeNode.type === 'quiz' && (
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Passing Grade (%)</label>
            <Input
              type="number"
              min={0}
              max={100}
              value={Number(formData.passing_score ?? 70)}
              onChange={e => setFormData(prev => ({ ...prev, passing_score: Number(e.target.value) }))}
            />
          </div>
        )}
      </div>

      <div className="rounded-lg border border-border/60 p-4 space-y-3 bg-muted/10">
        <div className="flex items-center justify-between">
          <div>
            <h4 className="text-xs font-semibold text-foreground">
              Daftar Pertanyaan ({Array.isArray(formData.question_ids) ? formData.question_ids.length : 0})
            </h4>
            <p className="text-[11px] text-muted-foreground">Pilih atau tautkan soal dari bank soal terpusat.</p>
          </div>
          {onOpenBankPicker && (
            <Button size="sm" variant="outline" onClick={onOpenBankPicker} className="h-8 gap-1.5 text-xs">
              <Plus className="size-3.5" /> Pilih Soal dari Bank Soal
            </Button>
          )}
        </div>
        {(!Array.isArray(formData.question_ids) || formData.question_ids.length === 0) ? (
          <div className="flex items-center gap-2 p-3 text-xs text-amber-600 dark:text-amber-400 bg-amber-500/10 rounded-md border border-amber-500/20">
            <AlertCircle className="size-4 shrink-0" />
            <span>Belum ada butir soal terpilih. Klik tombol di atas untuk memilih dari Bank Soal.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            {(formData.question_ids as string[]).map((qid: string, idx: number) => (
              <div key={qid} className="flex items-center justify-between p-2 rounded-md bg-background border border-border/60 text-xs">
                <span className="font-mono text-[11px] text-muted-foreground truncate mr-2">#{idx + 1} {qid}</span>
                <Button
                  size="xs"
                  variant="ghost"
                  onClick={() => setFormData(prev => ({
                    ...prev,
                    question_ids: (Array.isArray(prev.question_ids) ? (prev.question_ids as string[]) : []).filter((x: string) => x !== qid)
                  }))}
                  className="text-destructive hover:bg-destructive/10 h-6 px-1.5"
                >
                  Hapus
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

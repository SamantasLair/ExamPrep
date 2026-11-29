'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LabelSelector, type LabelTaxonomy } from '@/components/exam/LabelSelector';
import { ImageInsertModal } from '@/components/admin/modals/ImageInsertModal';
import { DiagramBuilderModal } from '@/components/admin/modals/DiagramBuilderModal';
import { QuestionInputDTO, questionToDTO } from '@/lib/questionSerializer';
import { parseQuestionFromRow } from './bankSoalUtils';
import type { QuestionRow, Question } from '@/lib/types';
import { X, Image as ImageIcon, Shapes, Plus, Trash2, HelpCircle } from 'lucide-react';

export interface BankSoalQuestionModalProps {
  open: boolean;
  onClose: () => void;
  onSave: (dto: QuestionInputDTO) => Promise<boolean>;
  initialData?: QuestionRow | null;
}

const DEFAULT_OPTIONS = [
  { key: 'A', text: '' },
  { key: 'B', text: '' },
  { key: 'C', text: '' },
  { key: 'D', text: '' },
];

export function BankSoalQuestionModal({ open, onClose, onSave, initialData }: BankSoalQuestionModalProps) {
  const [type, setType] = useState<Question['type']>('MCQ');
  const [stem, setStem] = useState('');
  const [options, setOptions] = useState<{ key: string; text: string }[]>(DEFAULT_OPTIONS);
  const [correctAnswer, setCorrectAnswer] = useState('A');
  const [discussion, setDiscussion] = useState('');
  const [labels, setLabels] = useState<LabelTaxonomy>({ difficulty: [], ageRange: [], subject: [] });
  const [saving, setSaving] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [diagramModalOpen, setDiagramModalOpen] = useState(false);
  const mounted = useIsClient();

  const [prevTrack, setPrevTrack] = useState<{ open: boolean; initialData?: QuestionRow | null }>({ open, initialData });

  if (prevTrack.open !== open || prevTrack.initialData !== initialData) {
    setPrevTrack({ open, initialData });
    if (open) {
      if (initialData) {
        const qAst = parseQuestionFromRow(initialData);
        const dto = questionToDTO(qAst, initialData.labels);
        setType(dto.type);
        setStem(dto.stem || '');
        setOptions(dto.options && dto.options.length > 0 ? dto.options : DEFAULT_OPTIONS);
        setCorrectAnswer(dto.correctAnswer || (dto.type === 'MCQ' ? 'A' : ''));
        setDiscussion(dto.discussion || '');
        setLabels({ difficulty: dto.labels?.difficulty || [], ageRange: dto.labels?.ageRange || [], subject: dto.labels?.subject || [] });
      } else {
        setType('MCQ');
        setStem('');
        setOptions(DEFAULT_OPTIONS);
        setCorrectAnswer('A');
        setDiscussion('');
        setLabels({ difficulty: [], ageRange: [], subject: [] });
      }
    }
  }

  if (!open || !mounted || typeof document === 'undefined') return null;

  const handleInsertSnippet = (snippet: string) => setStem(prev => prev ? `${prev}\n\n${snippet}` : snippet);

  const handleAddOption = () => {
    if (options.length >= 5) return;
    setOptions(prev => [...prev, { key: String.fromCharCode(65 + prev.length), text: '' }]);
  };

  const handleRemoveOption = (idx: number) => {
    if (options.length <= 2) return;
    const next = options.filter((_, i) => i !== idx).map((opt, i) => ({ ...opt, key: String.fromCharCode(65 + i) }));
    setOptions(next);
    if (!next.some(o => o.key === correctAnswer)) setCorrectAnswer(next[0].key);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stem.trim()) return;
    setSaving(true);
    const dto: QuestionInputDTO = {
      type,
      stem: stem.trim(),
      options: type === 'MCQ' ? options.filter(o => o.text.trim().length > 0) : undefined,
      correctAnswer: correctAnswer.trim(),
      discussion: discussion.trim() || undefined,
      labels,
    };
    const success = await onSave(dto);
    setSaving(false);
    if (success) onClose();
  };

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div className="bg-card border border-border/70 shadow-2xl rounded-2xl w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden text-left animate-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border/60 bg-muted/20">
          <div className="flex items-center gap-2">
            <HelpCircle className="w-5 h-5 text-primary" />
            <h3 className="font-semibold text-base text-foreground">{initialData ? 'Sunting Butir Soal' : 'Tambah Butir Soal Baru'}</h3>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Tutup modal" className="rounded-lg h-7 w-7"><X className="w-4 h-4" /></Button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
          <div className="flex items-center gap-2">
            <Label className="text-xs font-semibold text-muted-foreground">Tipe Soal:</Label>
            <div className="flex items-center gap-1 bg-muted/40 p-1 rounded-lg border border-border/60">
              {(['MCQ', 'ESSAY'] as const).map(t => (
                <button
                  key={t}
                  type="button"
                  onClick={() => { setType(t); if (t === 'MCQ' && !['A','B','C','D','E'].includes(correctAnswer)) setCorrectAnswer('A'); }}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-all ${type === t ? 'bg-primary text-primary-foreground shadow-xs' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  {t === 'MCQ' ? 'Pilihan Ganda (MCQ)' : 'Esai / Jawaban Terbuka'}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-semibold">Teks / Stimulus Soal (Markdown & KaTeX)</Label>
              <div className="flex items-center gap-1.5">
                <Button type="button" variant="outline" size="xs" onClick={() => setImageModalOpen(true)} className="h-6 text-[11px] gap-1 rounded-md"><ImageIcon className="w-3 h-3 text-indigo-500" /> Gambar</Button>
                <Button type="button" variant="outline" size="xs" onClick={() => setDiagramModalOpen(true)} className="h-6 text-[11px] gap-1 rounded-md"><Shapes className="w-3 h-3 text-emerald-500" /> Diagram</Button>
              </div>
            </div>
            <Textarea value={stem} onChange={e => setStem(e.target.value)} placeholder="Tulis stimulus dan pertanyaan di sini. Gunakan $..$ untuk matematika..." rows={4} required className="font-mono text-xs resize-none" />
          </div>

          {type === 'MCQ' ? (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Pilihan Jawaban (Tandai kunci jawaban)</Label>
                {options.length < 5 && (
                  <Button type="button" variant="ghost" size="xs" onClick={handleAddOption} className="h-6 text-[11px] gap-1 text-primary"><Plus className="w-3 h-3" /> Tambah Pilihan</Button>
                )}
              </div>
              <div className="space-y-2">
                {options.map((opt, idx) => (
                  <div key={opt.key} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCorrectAnswer(opt.key)}
                      title={`Pilih ${opt.key} sebagai kunci`}
                      className={`w-7 h-7 rounded-md font-bold text-xs flex items-center justify-center border transition-all ${correctAnswer === opt.key ? 'bg-primary text-primary-foreground border-primary shadow-xs ring-2 ring-primary/30' : 'bg-muted/40 text-muted-foreground border-border/70 hover:bg-muted'}`}
                    >
                      {opt.key}
                    </button>
                    <Input value={opt.text} onChange={e => { const val = e.target.value; setOptions(prev => prev.map((o, i) => i === idx ? { ...o, text: val } : o)); }} placeholder={`Opsi ${opt.key}...`} className="h-8 text-xs flex-1 font-mono" />
                    {options.length > 2 && (
                      <Button type="button" variant="ghost" size="icon" onClick={() => handleRemoveOption(idx)} aria-label={`Hapus opsi ${opt.key}`} className="h-7 w-7 text-muted-foreground hover:text-destructive"><Trash2 className="w-3.5 h-3.5" /></Button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">Kunci Jawaban Esai / Referensi Jawaban</Label>
              <Input value={correctAnswer} onChange={e => setCorrectAnswer(e.target.value)} placeholder="Jawaban esai atau kata kunci utama..." className="h-8 text-xs font-mono" />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Pembahasan / Solusi (Opsional)</Label>
            <Textarea value={discussion} onChange={e => setDiscussion(e.target.value)} placeholder="Penjelasan langkah penyelesaian..." rows={2} className="font-mono text-xs resize-none" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Taksonomi Label</Label>
            <LabelSelector selectedLabels={labels} onChange={setLabels} />
          </div>

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-border/60">
            <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={saving} className="rounded-xl text-xs h-8">Batal</Button>
            <Button type="submit" size="sm" disabled={saving || !stem.trim()} className="rounded-xl text-xs h-8 px-4 font-semibold">{saving ? 'Menyimpan...' : 'Simpan Butir Soal'}</Button>
          </div>
        </form>
      </div>

      <ImageInsertModal open={imageModalOpen} onClose={() => setImageModalOpen(false)} onInsert={handleInsertSnippet} />
      <DiagramBuilderModal open={diagramModalOpen} onClose={() => setDiagramModalOpen(false)} onInsert={handleInsertSnippet} />
    </div>,
    document.body
  );
}

'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { Sparkles, Copy, Check, Upload, X, AlertCircle } from 'lucide-react';
import type { Course } from '@/lib/types';

interface CourseBlueprintModalProps {
  isOpen: boolean;
  onClose: () => void;
  course: Course;
  onApplyBlueprint: (importedData: Partial<Course>) => void;
}

export function CourseBlueprintModal({
  isOpen,
  onClose,
  course,
  onApplyBlueprint,
}: CourseBlueprintModalProps) {
  const isClient = useIsClient();
  const [copied, setCopied] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isClient || !isOpen) return null;

  const masterPrompt = `Bertindaklah sebagai Senior Curriculum Designer & Pedagogical Specialist untuk ExaPrep.
Buatkan struktur silabus lengkap dalam format JSON murni untuk kursus:
- Judul: "${course.title}"
- Jenjang: ${course.level}
- Target: Kurikulum mendalam, terstruktur secara hierarkis (Kategori -> Bab -> Sub-bab -> Materi/Latihan/Kuis).

Keluarkan HANYA blok JSON murni dengan skema berikut tanpa teks pembuka/penutup tambahan:
{
  "title": "${course.title}",
  "description": "${course.description || 'Deskripsi kurikulum'}",
  "categories": [
    {
      "id": "cat-1",
      "course_id": "${course.id}",
      "title": "Nama Kategori (misal: Aljabar Dasar)",
      "description": "Deskripsi cakupan kategori",
      "order_index": 0,
      "chapters": [
        {
          "id": "chap-1",
          "category_id": "cat-1",
          "title": "Bab 1: Persamaan Linier",
          "description": "Penjelasan inti bab",
          "order_index": 0,
          "subchapters": [
            {
              "id": "sub-1",
              "chapter_id": "chap-1",
              "title": "1.1 Bentuk Umum & Metode Eliminasi",
              "description": "Sub-bab teori & latihan",
              "order_index": 0,
              "materials": [
                {
                  "id": "mat-1",
                  "subchapter_id": "sub-1",
                  "title": "Teori: Konsep Eliminasi",
                  "content": "## Pengantar\\n\\nRumus: $ax + by = c$\\n\\n<!-- step -->\\n\\n### Langkah Penyelesaian\\n1. Samakan koefisien\\n2. Kurangkan kedua persamaan.",
                  "order_index": 0,
                  "estimated_read_minutes": 5
                }
              ],
              "exercises": [],
              "quizzes": []
            }
          ]
        }
      ]
    }
  ]
}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(masterPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Gagal menyalin ke clipboard.');
    }
  };

  const handleApply = () => {
    setErrorMsg(null);
    if (!jsonInput.trim()) {
      setErrorMsg('Masukkan teks JSON silabus terlebih dahulu.');
      return;
    }
    try {
      const cleaned = jsonInput
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/```$/i, '')
        .trim();
      const parsed = JSON.parse(cleaned);
      if (!parsed || typeof parsed !== 'object') {
        throw new Error('Format JSON tidak valid.');
      }
      onApplyBlueprint(parsed);
      onClose();
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'JSON tidak valid. Periksa sintaks penulisan.');
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-card rounded-xl border border-[#E6E4DD] shadow-lg flex flex-col max-h-[90vh] overflow-hidden my-auto">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#E6E4DD] bg-[#F8F7F4]">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-[#E6F2EC] text-[#1F5138] border border-[#23533B]/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-serif font-bold text-foreground">Impor Blueprint AI & Silabus</h3>
              <p className="text-[11px] text-muted-foreground">Hasilkan dan impor hierarki silabus kursus dari LLM.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-[#E6E4DD]/40 transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto">
          <div className="p-3.5 rounded-xl bg-[#F8F7F4] border border-[#E6E4DD] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">1. Salin Master Prompt Generator</span>
              <Button size="xs" variant="outline" onClick={handleCopy} className="gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-background">
                {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                {copied ? 'Tersalin' : 'Salin Prompt'}
              </Button>
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Gunakan prompt ini di Claude, Gemini, atau GPT untuk menghasilkan blueprint kurikulum siap pakai dengan format kategori, bab, dan sub-bab terstruktur.
            </p>
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">2. Tempelkan Hasil JSON Blueprint</label>
            <textarea
              value={jsonInput}
              onChange={(e) => setJsonInput(e.target.value)}
              placeholder="Paste JSON output dari AI di sini (baik dengan atau tanpa backticks ```json)..."
              rows={8}
              className="w-full rounded-lg border border-[#E6E4DD] bg-background p-3 font-mono text-xs text-foreground placeholder:text-muted-foreground focus:ring-1 focus:ring-primary focus:border-primary outline-none transition-all"
            />
          </div>

          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 px-5 py-3 border-t border-[#E6E4DD] bg-[#F8F7F4]">
          <Button size="sm" variant="outline" onClick={onClose} className="rounded-lg text-xs border-[#E6E4DD]">
            Batal
          </Button>
          <Button size="sm" onClick={handleApply} className="gap-1.5 rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white text-xs shadow-2xs">
            <Upload className="w-3.5 h-3.5" />
            Terapkan ke Kursus
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

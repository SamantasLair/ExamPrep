'use client';

import React, { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { parseMarkdown } from '@/lib/parser';
import { prepareImportRows } from '@/viewmodels/admin/bankSoalOperations';
import { saveCachedQuestions } from '@/lib/db';
import type { QuestionRow } from '@/lib/types';
import { Copy, Check, Sparkles, Database, AlertCircle } from 'lucide-react';

interface PickerQuickImportTabProps {
  contextTitle?: string;
  onAddSelected: (questions: QuestionRow[]) => void;
  onClose: () => void;
}

export function PickerQuickImportTab({
  contextTitle,
  onAddSelected,
  onClose,
}: PickerQuickImportTabProps) {
  const [rawText, setRawText] = useState('');
  const [copied, setCopied] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const parsed = useMemo(() => {
    if (!rawText.trim()) return [];
    try {
      return parseMarkdown(rawText.trim());
    } catch {
      return [];
    }
  }, [rawText]);

  const handleCopyPrompt = async () => {
    const topic = contextTitle ? `tentang "${contextTitle}"` : 'sesuai silabus kursus';
    const masterPrompt = `Buatlah 5 butir soal pilihan ganda berstandar akademik tinggi ${topic}.
Format output WAJIB persis seperti berikut tanpa teks pembuka atau penutup tambahan:

# Q1 (PILGAN)
[Tulis narasi pertanyaan di sini, sertakan rumus KaTeX $...$ jika relevan]

[[A]] [Pilihan A]
[[B]] [Pilihan B]
[[C]] [Pilihan C]
[[D]] [Pilihan D]
[[E]] [Pilihan E]

ANSWER: A
DISCUSSION:
[Penjelasan konsep dan solusi langkah demi langkah]`;

    try {
      await navigator.clipboard.writeText(masterPrompt);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setStatusMsg('Gagal menyalin prompt ke clipboard.');
    }
  };

  const handleSaveAndInject = async () => {
    if (parsed.length === 0 || isSubmitting) return;
    setIsSubmitting(true);
    setStatusMsg(null);

    try {
      const rows = prepareImportRows(parsed);
      let data: QuestionRow[] | null = null;
      let failed = false;

      try {
        const res = await fetch('/api/admin/questions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: rows }),
        });
        const json = (await res.json().catch(() => null)) as {
          data?: QuestionRow[] | null;
          error?: string | null;
        } | null;

        if (!res.ok || !json || json.error || !json.data) {
          failed = true;
        } else {
          data = json.data;
        }
      } catch {
        failed = true;
      }

      if (failed) {
        const fallbackRows: QuestionRow[] = rows.map((r, i) => ({
          id: `local-q-${Date.now()}-${i}`,
          created_at: new Date().toISOString(),
          body: r.body,
          type: r.type,
          labels: r.labels,
          stimulus_id: null,
          chain_index: i + 1,
        }));
        await saveCachedQuestions(fallbackRows);
        onAddSelected(fallbackRows);
        onClose();
        return;
      }

      if (data && data.length > 0) {
        await saveCachedQuestions(data);
        onAddSelected(data);
        onClose();
      }
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Terjadi kesalahan saat menyimpan soal.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col p-4 gap-3 overflow-hidden bg-[#F8F7F4]/40 min-h-0">
      <div className="flex items-center justify-between gap-3 shrink-0 bg-background p-3 rounded-xl border border-[#E6E4DD]">
        <div>
          <h4 className="text-xs font-semibold text-foreground flex items-center gap-1.5">
            <Sparkles className="size-3.5 text-[#1F5138]" /> Generator &amp; Impor Cepat Butir Soal
          </h4>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Salin prompt AI, paste hasil format Markdown di bawah, lalu langsung suntikkan ke kurikulum.
          </p>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={handleCopyPrompt}
          className="h-8 gap-1.5 text-xs rounded-lg border-[#E6E4DD] hover:bg-[#F1EFEA] text-[#1F5138] shrink-0"
        >
          {copied ? <Check className="size-3.5 text-emerald-600" /> : <Copy className="size-3.5" />}
          {copied ? 'Prompt Tersalin!' : 'Salin Master Prompt AI'}
        </Button>
      </div>

      <div className="flex-1 flex flex-col min-h-0 rounded-xl border border-[#E6E4DD] bg-background overflow-hidden">
        <div className="px-3 py-1.5 border-b border-[#E6E4DD] bg-[#F8F7F4] flex items-center justify-between text-xs font-medium text-muted-foreground">
          <span>Markdown Source (Format ExaPrep)</span>
          <span className={`font-mono text-[11px] px-2 py-0.5 rounded-md border ${
            parsed.length > 0 ? 'bg-[#E6F2EC] text-[#1F5138] border-[#23533B]/20' : 'bg-muted/30 border-[#E6E4DD]'
          }`}>
            {parsed.length} butir soal terdeteksi
          </span>
        </div>
        <textarea
          value={rawText}
          onChange={(e) => setRawText(e.target.value)}
          placeholder={`# Q1 (PILGAN)\nTulis narasi pertanyaan...\n\n[[A]] Pilihan 1\n[[B]] Pilihan 2\n[[C]] Pilihan 3\n[[D]] Pilihan 4\n[[E]] Pilihan 5\n\nANSWER: A\nDISCUSSION:\nPenjelasan pembahasan...`}
          className="flex-1 w-full p-3 font-mono text-xs resize-none bg-transparent outline-none custom-scrollbar"
        />
      </div>

      {statusMsg && (
        <div className="p-2.5 text-xs text-destructive bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-1.5">
          <AlertCircle className="size-3.5 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      <div className="shrink-0 flex items-center justify-between pt-2 border-t border-[#E6E4DD]">
        <span className="text-[11px] text-muted-foreground">
          Soal baru akan otomatis tersimpan ke tabel pustaka pusat dan IndexedDB lokal.
        </span>
        <Button
          type="button"
          disabled={parsed.length === 0 || isSubmitting}
          onClick={handleSaveAndInject}
          className="h-8.5 px-5 font-semibold text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs gap-1.5"
        >
          <Database className="size-3.5" />
          {isSubmitting ? 'Menyimpan & Menyuntikkan...' : `Simpan ke Bank Soal & Pasang (${parsed.length} Soal)`}
        </Button>
      </div>
    </div>
  );
}

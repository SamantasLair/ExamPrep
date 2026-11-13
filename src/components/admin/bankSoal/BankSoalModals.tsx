import React from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { LabelSelector, type LabelTaxonomy } from '@/components/exam/LabelSelector';
import { Filter, ShoppingCart, LayoutGrid, X } from 'lucide-react';
import type { Question } from '@/lib/types';

interface FilterModalProps {
  open: boolean;
  onClose: () => void;
  filterDate: string;
  onFilterDateChange: (date: string) => void;
  filterLabels: LabelTaxonomy;
  onFilterLabelsChange: (labels: LabelTaxonomy) => void;
}

export function BankSoalFilterModal({
  open,
  onClose,
  filterDate,
  onFilterDateChange,
  filterLabels,
  onFilterLabelsChange,
}: FilterModalProps) {
  const mounted = useIsClient();

  if (!open || !mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-border/70 shadow-xl rounded-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 text-left">
        <div className="flex items-center justify-between p-4 border-b border-border/60 bg-muted/20">
          <h3 className="font-semibold text-foreground flex items-center gap-2">
            <Filter className="w-4 h-4 text-primary" /> Atur Filter Taksonomi
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-lg h-7 w-7">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-4 bg-background max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
          <div className="space-y-2 border-b border-border/60 pb-4">
            <Label className="font-semibold text-xs">Filter Berdasarkan Tanggal Pembuatan</Label>
            <div className="flex gap-2">
              <Input
                type="date"
                value={filterDate}
                onChange={(e) => onFilterDateChange(e.target.value)}
                className="w-full bg-muted/20 rounded-xl border-border/60 text-xs"
              />
              {filterDate && (
                <Button variant="outline" size="icon" onClick={() => onFilterDateChange('')} className="rounded-xl border-border/60 h-9 w-9">
                  <X className="w-4 h-4 text-destructive" />
                </Button>
              )}
            </div>
          </div>
          <LabelSelector selectedLabels={filterLabels} onChange={onFilterLabelsChange} />
        </div>
        <div className="p-3.5 border-t border-border/60 bg-muted/10 flex justify-end">
          <Button onClick={onClose} className="font-semibold px-5 rounded-xl shadow-xs text-xs h-8">
            Terapkan Filter
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

interface BulkModalProps {
  open: boolean;
  onClose: () => void;
  selectedCount: number;
  loading: boolean;
  onExecute: (labels: LabelTaxonomy) => void;
}

export function BankSoalBulkModal({
  open,
  onClose,
  selectedCount,
  loading,
  onExecute,
}: BulkModalProps) {
  const mounted = useIsClient();

  const [bulkLabels, setBulkLabels] = React.useState<LabelTaxonomy>({
    difficulty: [],
    ageRange: [],
    subject: [],
  });

  if (!open || !mounted || typeof document === 'undefined') return null;

  const hasSelectedLabels =
    bulkLabels.difficulty.length > 0 || bulkLabels.subject.length > 0 || bulkLabels.ageRange.length > 0;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-primary/30 shadow-xl rounded-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200 text-left">
        <div className="flex items-center justify-between p-4 border-b border-border/60 bg-primary/5">
          <h3 className="font-semibold flex items-center gap-2 text-primary text-sm">
            <ShoppingCart className="w-4 h-4" /> Injeksi Label Massal
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-lg h-7 w-7">
            <X className="w-4 h-4" />
          </Button>
        </div>
        <div className="p-4 bg-background max-h-[60vh] overflow-y-auto custom-scrollbar">
          <p className="text-xs font-medium mb-3 text-muted-foreground text-center">
            Pilih label taksonomi yang ingin disuntikkan ke{' '}
            <strong className="text-primary">{selectedCount} butir soal</strong> terpilih.
          </p>
          <LabelSelector selectedLabels={bulkLabels} onChange={setBulkLabels} />
        </div>
        <div className="p-3.5 border-t border-border/60 bg-muted/10 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose} className="rounded-xl font-semibold text-xs h-8">
            Batal
          </Button>
          <Button
            className="font-semibold px-5 shadow-xs rounded-xl text-xs h-8"
            disabled={loading || !hasSelectedLabels}
            onClick={() => {
              onExecute(bulkLabels);
              onClose();
            }}
          >
            {loading ? 'Menyimpan...' : 'Eksekusi Injeksi'}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

interface ImportModalProps {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  importText: string;
  onImportTextChange: (t: string) => void;
  parsedImport: Question[];
  activeImportIdx: number | null;
  onSelectImportIdx: (i: number) => void;
  onParseImport: () => void;
  onCommitImport: () => void;
  onUpdateImportLabel: (idx: number, labels: LabelTaxonomy) => void;
}

export function BankSoalImportModal({
  open,
  onClose,
  loading,
  importText,
  onImportTextChange,
  parsedImport,
  activeImportIdx,
  onSelectImportIdx,
  onParseImport,
  onCommitImport,
  onUpdateImportLabel,
}: ImportModalProps) {
  const mounted = useIsClient();

  const [activeImportLabels, setActiveImportLabels] = React.useState<LabelTaxonomy>({
    difficulty: [],
    ageRange: [],
    subject: [],
  });

  if (!open || !mounted || typeof document === 'undefined') return null;

  return createPortal(
    <div className="fixed inset-0 z-[100] bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-card border border-border/70 shadow-xl rounded-xl w-full max-w-6xl h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-200 text-left">
        <div className="flex items-center justify-between p-4 border-b border-border/60 bg-muted/20">
          <div>
            <h3 className="font-semibold text-base flex items-center gap-2 text-foreground">
              <LayoutGrid className="w-5 h-5 text-primary" /> Verifikator Pra-Simpan M2M Markdown
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Paste format markdown bank soal dengan standar `# Q1...`, `[[A]]...`, `ANSWER:...`.
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-lg h-8 w-8">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="flex-1 flex overflow-hidden">
          {/* Panel 1: Input Markdown */}
          <div className="w-1/3 flex flex-col border-r border-border/60 bg-muted/5">
            <Textarea
              value={importText}
              onChange={(e) => onImportTextChange(e.target.value)}
              placeholder="Paste markdown soal di sini. Pastikan format mengandung # Q1..."
              className="flex-1 resize-none border-0 focus-visible:ring-0 rounded-none p-4 font-mono text-xs custom-scrollbar"
            />
            <div className="p-3 border-t border-border/60 bg-background">
              <Button className="w-full font-semibold shadow-xs rounded-xl text-xs h-9" onClick={onParseImport}>
                Ekstrak & Validasi Teks
              </Button>
            </div>
          </div>

          {/* Panel 2: Grid Navigasi Soal */}
          <div className="w-1/3 flex flex-col border-r border-border/60 bg-background">
            <div className="p-3 border-b border-border/60 flex items-center justify-between bg-muted/20">
              <span className="text-xs font-semibold text-foreground">Navigasi ({parsedImport.length} Soal)</span>
              {parsedImport.length > 0 && (
                <Badge variant="default" className="bg-emerald-600 rounded-lg text-[10px]">
                  Siap
                </Badge>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar">
              {parsedImport.length === 0 ? (
                <div className="text-center text-muted-foreground text-xs mt-10">Belum ada data terekstrak.</div>
              ) : (
                <div className="grid grid-cols-5 gap-1.5">
                  {parsedImport.map((q, i) => {
                    const hasLabels = q.labels && q.labels.length > 0;
                    const isActive = activeImportIdx === i;
                    return (
                      <button
                        key={i}
                        onClick={() => onSelectImportIdx(i)}
                        className={`aspect-square rounded-xl flex items-center justify-center font-semibold text-xs border transition-all ${
                          isActive
                            ? 'ring-2 ring-primary ring-offset-1 border-primary bg-primary/10 font-bold'
                            : hasLabels
                            ? 'border-emerald-500/50 text-emerald-600 bg-emerald-50/50 dark:bg-emerald-950/20'
                            : 'border-destructive/50 text-destructive bg-destructive/10'
                        }`}
                      >
                        {i + 1}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
            {parsedImport.length > 0 && (
              <div className="p-3 border-t border-border/60 bg-muted/10">
                <Button
                  className="w-full font-semibold bg-emerald-600 hover:bg-emerald-700 shadow-xs text-white rounded-xl text-xs h-9"
                  onClick={onCommitImport}
                  disabled={loading}
                >
                  {loading ? 'Menyimpan...' : `Commit ${parsedImport.length} Soal ke DB`}
                </Button>
              </div>
            )}
          </div>

          {/* Panel 3: Detail & Label Injector */}
          <div className="w-1/3 flex flex-col bg-muted/5">
            {activeImportIdx !== null && parsedImport[activeImportIdx] ? (
              <>
                <div className="p-3 border-b border-border/60 bg-muted/20 font-semibold text-xs text-foreground">
                  Detail Soal #{activeImportIdx + 1}
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar">
                  <div className="text-xs bg-background p-3 rounded-xl border border-border/60 font-mono line-clamp-6 text-muted-foreground">
                    {JSON.stringify(parsedImport[activeImportIdx].body)}
                  </div>
                  <div className="space-y-2 border-t border-border/60 pt-3">
                    <Label className="text-xs font-semibold text-primary">Injeksi Label Manual</Label>
                    <div className="bg-background rounded-xl border border-border/60 p-2 max-h-40 overflow-y-auto custom-scrollbar">
                      <LabelSelector selectedLabels={activeImportLabels} onChange={setActiveImportLabels} />
                    </div>
                    <Button
                      size="sm"
                      className="w-full font-semibold mt-2 rounded-xl shadow-xs text-xs h-8"
                      onClick={() => onUpdateImportLabel(activeImportIdx, activeImportLabels)}
                    >
                      Simpan Label ke Soal #{activeImportIdx + 1}
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-muted-foreground text-xs p-6 text-center">
                Pilih nomor kotak soal di navigasi untuk melihat detail dan mengatur label.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}

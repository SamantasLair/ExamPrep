import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { LabelSelector, type LabelTaxonomy } from '@/components/exam/LabelSelector';
import { ShoppingCart, X } from 'lucide-react';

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

  const [bulkLabels, setBulkLabels] = useState<LabelTaxonomy>({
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

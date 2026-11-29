import React from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LabelSelector, type LabelTaxonomy } from '@/components/exam/LabelSelector';
import { Filter, X } from 'lucide-react';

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

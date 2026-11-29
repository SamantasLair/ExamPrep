'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { LabelSelector, type LabelTaxonomy } from '@/components/exam/LabelSelector';
import { Filter, X } from 'lucide-react';

interface PickerFilterModalProps {
  isOpen: boolean;
  onClose: () => void;
  filterDate: string;
  setFilterDate: (val: string) => void;
  filterLabels: LabelTaxonomy;
  setFilterLabels: React.Dispatch<React.SetStateAction<LabelTaxonomy>>;
}

export function PickerFilterModal({
  isOpen,
  onClose,
  filterDate,
  setFilterDate,
  filterLabels,
  setFilterLabels,
}: PickerFilterModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-background/80 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-card border border-[#E6E4DD] shadow-2xl rounded-xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between p-4 border-b border-[#E6E4DD] bg-[#F8F7F4]">
          <h3 className="font-semibold text-sm flex items-center gap-2 text-foreground">
            <Filter className="w-4 h-4 text-[#1F5138]" /> Atur Filter Bank Soal
          </h3>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-7 w-7 rounded-md">
            <X className="w-4 h-4" />
          </Button>
        </div>

        <div className="p-4 bg-background max-h-[60vh] overflow-y-auto custom-scrollbar space-y-4">
          <div className="space-y-2 border-b border-[#E6E4DD] pb-4">
            <Label className="font-semibold text-xs text-foreground">Filter Tanggal Pembuatan</Label>
            <div className="flex gap-2">
              <Input
                type="date"
                value={filterDate}
                onChange={(e) => setFilterDate(e.target.value)}
                className="w-full bg-[#F8F7F4] text-xs h-8 rounded-lg border-[#E6E4DD]"
              />
              {filterDate && (
                <Button variant="outline" size="icon" onClick={() => setFilterDate('')} className="h-8 w-8 rounded-lg border-[#E6E4DD]">
                  <X className="w-3.5 h-3.5 text-destructive" />
                </Button>
              )}
            </div>
          </div>
          <LabelSelector selectedLabels={filterLabels} onChange={setFilterLabels} />
        </div>

        <div className="p-3 border-t border-[#E6E4DD] bg-[#F8F7F4] flex justify-end">
          <Button onClick={onClose} className="text-xs h-8 font-semibold px-6 rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white">
            Terapkan Filter
          </Button>
        </div>
      </div>
    </div>
  );
}

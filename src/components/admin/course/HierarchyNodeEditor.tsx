'use client';

import React from 'react';
import { Input } from '@/components/ui/input';

interface HierarchyNodeEditorProps {
  type: 'category' | 'chapter' | 'subchapter';
  formData: Record<string, unknown>;
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
}

export function HierarchyNodeEditor({ type, formData, setFormData }: HierarchyNodeEditorProps) {
  const typeLabel = type === 'category' ? 'Kategori' : type === 'chapter' ? 'Chapter' : 'SubChapter';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="md:col-span-2 space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Judul {typeLabel} *</label>
          <Input
            value={String(formData.title || '')}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder={`Masukkan judul ${typeLabel.toLowerCase()} (min. 3 karakter)...`}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Urutan (Order Index)</label>
          <Input
            type="number"
            min={1}
            value={Number(formData.order_index ?? 1)}
            onChange={e => setFormData(prev => ({ ...prev, order_index: Math.max(1, Number(e.target.value)) }))}
          />
        </div>
      </div>

      <div className="space-y-1">
        <label className="text-xs font-medium text-muted-foreground">Deskripsi {typeLabel}</label>
        <textarea
          value={String(formData.description || '')}
          onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
          rows={3}
          placeholder={`Deskripsi opsional untuk ${typeLabel.toLowerCase()} ini...`}
          className="w-full rounded-md border border-input bg-transparent p-3 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none"
        />
      </div>
    </div>
  );
}

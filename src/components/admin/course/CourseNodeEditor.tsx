'use client';

import React from 'react';
import type { CourseLevel, CourseLearningSettings } from '@/lib/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Wand2 } from 'lucide-react';

const COURSE_LEVELS: CourseLevel[] = ['SD', 'SMP', 'SMA', 'UTBK', 'OLIMPIADE', 'UMUM'];

interface CourseNodeEditorProps {
  formData: Record<string, unknown>;
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
}

function slugify(text: string): string {
  return text.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/[\s_-]+/g, '-').replace(/^-+|-+$/g, '');
}

export function CourseNodeEditor({ formData, setFormData }: CourseNodeEditorProps) {
  const updateSettings = <K extends keyof CourseLearningSettings>(key: K, value: CourseLearningSettings[K]) => {
    setFormData(prev => ({
      ...prev,
      settings: { ...((prev.settings as Record<string, unknown>) || {}), [key]: value },
    }));
  };

  const handleGenerateSlug = () => {
    const title = String(formData.title || '');
    if (title) setFormData(prev => ({ ...prev, slug: slugify(title) }));
  };

  const settings: CourseLearningSettings = (formData.settings as CourseLearningSettings) || {
    retryPolicy: 'latest_attempt',
    gatingPolicy: 'advisory',
    passingGrade: 70,
    readDwellSeconds: 30,
    minScrollDepthPct: 80,
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Judul Kursus *</label>
          <Input value={String(formData.title || '')} onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))} placeholder="Minimal 3 karakter" className="rounded-lg border-[#E6E4DD]" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-medium text-muted-foreground">Slug URL</label>
            <Button type="button" size="xs" variant="ghost" onClick={handleGenerateSlug} className="h-5 px-1.5 text-[11px] text-[#1F5138] hover:bg-[#E6F2EC] rounded-md gap-1">
              <Wand2 className="w-3 h-3" /> Auto
            </Button>
          </div>
          <Input value={String(formData.slug || '')} onChange={e => setFormData(prev => ({ ...prev, slug: e.target.value }))} placeholder="misal: matematika-dasar-sma" className="rounded-lg border-[#E6E4DD]" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Jenjang</label>
          <select value={String(formData.level || 'SMA')} onChange={e => setFormData(prev => ({ ...prev, level: e.target.value as CourseLevel }))} className="h-9 w-full rounded-lg border border-[#E6E4DD] bg-background px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none">
            {COURSE_LEVELS.map(lvl => <option key={lvl} value={lvl}>{lvl}</option>)}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Estimasi Jam</label>
          <Input type="number" min={0} value={Number(formData.estimated_hours ?? 0)} onChange={e => setFormData(prev => ({ ...prev, estimated_hours: Math.max(0, Number(e.target.value)) }))} className="rounded-lg border-[#E6E4DD]" />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Tags (pisahkan koma)</label>
          <Input value={String(formData.tags || '')} onChange={e => setFormData(prev => ({ ...prev, tags: e.target.value }))} placeholder="matematika, 3d, vektor" className="rounded-lg border-[#E6E4DD]" />
        </div>
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Deskripsi</label>
          <textarea value={String(formData.description || '')} onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))} rows={3} className="w-full rounded-lg border border-[#E6E4DD] bg-background p-3 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none" />
        </div>
      </div>

      <div className="rounded-xl border border-[#E6E4DD] p-4 space-y-4 bg-[#F8F7F4]">
        <div>
          <h4 className="text-xs font-semibold text-foreground">Kebijakan Pembelajaran &amp; Progres</h4>
          <p className="text-[11px] text-muted-foreground">Konfigurasi kebijakan retry, gating kurikulum, kelulusan, dan audit dwell time.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Kebijakan Retry</label>
            <select value={settings.retryPolicy || 'latest_attempt'} onChange={e => updateSettings('retryPolicy', e.target.value as CourseLearningSettings['retryPolicy'])} className="h-9 w-full rounded-lg border border-[#E6E4DD] bg-background px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none">
              <option value="latest_attempt">Latest Attempt</option>
              <option value="best_attempt">Best Attempt</option>
              <option value="average">Average</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Kebijakan Gating</label>
            <select value={settings.gatingPolicy || 'advisory'} onChange={e => updateSettings('gatingPolicy', e.target.value as CourseLearningSettings['gatingPolicy'])} className="h-9 w-full rounded-lg border border-[#E6E4DD] bg-background px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none">
              <option value="strict_linear">Strict Linear (Terkunci Bertahap)</option>
              <option value="open">Open (Bebas Akses)</option>
              <option value="advisory">Advisory (Peringatan Lunak)</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Nilai Kelulusan (0-100)</label>
            <Input type="number" min={0} max={100} value={settings.passingGrade ?? 70} onChange={e => updateSettings('passingGrade', Math.min(100, Math.max(0, Number(e.target.value))))} className="rounded-lg border-[#E6E4DD]" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Read Dwell Seconds</label>
            <Input type="number" min={0} value={settings.readDwellSeconds ?? 30} onChange={e => updateSettings('readDwellSeconds', Math.max(0, Number(e.target.value)))} className="rounded-lg border-[#E6E4DD]" />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Min Scroll Depth (%)</label>
            <Input type="number" min={0} max={100} value={settings.minScrollDepthPct ?? 80} onChange={e => updateSettings('minScrollDepthPct', Math.min(100, Math.max(0, Number(e.target.value))))} className="rounded-lg border-[#E6E4DD]" />
          </div>
        </div>
      </div>
    </div>
  );
}

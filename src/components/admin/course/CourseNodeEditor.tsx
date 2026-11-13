'use client';

import React from 'react';
import type { CourseLevel, CourseLearningSettings } from '@/lib/types';
import { Input } from '@/components/ui/input';

const COURSE_LEVELS: CourseLevel[] = ['SD', 'SMP', 'SMA', 'UTBK', 'OLIMPIADE', 'UMUM'];

interface CourseNodeEditorProps {
  formData: Record<string, unknown>;
  setFormData: React.Dispatch<React.SetStateAction<Record<string, unknown>>>;
}

export function CourseNodeEditor({ formData, setFormData }: CourseNodeEditorProps) {
  const updateSettings = <K extends keyof CourseLearningSettings>(key: K, value: CourseLearningSettings[K]) => {
    setFormData(prev => ({
      ...prev,
      settings: {
        ...((prev.settings as Record<string, unknown>) || {}),
        [key]: value
      }
    }));
  };

  const settings: CourseLearningSettings = (formData.settings as CourseLearningSettings) || {
    retryPolicy: 'latest_attempt',
    gatingPolicy: 'advisory',
    passingGrade: 70,
    readDwellSeconds: 30,
    minScrollDepthPct: 80
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Judul Kursus *</label>
          <Input
            value={String(formData.title || '')}
            onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
            placeholder="Minimal 3 karakter"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Slug</label>
          <Input
            value={String(formData.slug || '')}
            onChange={e => setFormData(prev => ({ ...prev, slug: e.target.value }))}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Jenjang</label>
          <select
            value={String(formData.level || 'SMA')}
            onChange={e => setFormData(prev => ({ ...prev, level: e.target.value as CourseLevel }))}
            className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none"
          >
            {COURSE_LEVELS.map(lvl => (
              <option key={lvl} value={lvl} className="bg-popover text-popover-foreground">{lvl}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Estimasi Jam</label>
          <Input
            type="number"
            min={0}
            value={Number(formData.estimated_hours ?? 0)}
            onChange={e => setFormData(prev => ({ ...prev, estimated_hours: Math.max(0, Number(e.target.value)) }))}
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-muted-foreground">Tags (pisahkan koma)</label>
          <Input
            value={String(formData.tags || '')}
            onChange={e => setFormData(prev => ({ ...prev, tags: e.target.value }))}
            placeholder="matematika, 3d, vektor"
          />
        </div>
        <div className="space-y-1 md:col-span-2">
          <label className="text-xs font-medium text-muted-foreground">Deskripsi</label>
          <textarea
            value={String(formData.description || '')}
            onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
            rows={3}
            className="w-full rounded-md border border-input bg-transparent p-3 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none"
          />
        </div>
      </div>

      {/* Course Learning Settings Section */}
      <div className="rounded-lg border border-border/60 p-4 space-y-4 bg-muted/10">
        <div>
          <h4 className="text-xs font-semibold text-foreground">Pengaturan Pembelajaran (CourseLearningSettings)</h4>
          <p className="text-[11px] text-muted-foreground">Konfigurasi kebijakan retry, gating kurikulum, kelulusan, dan audit dwell time.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Retry Policy</label>
            <select
              value={settings.retryPolicy || 'latest_attempt'}
              onChange={e => updateSettings('retryPolicy', e.target.value as CourseLearningSettings['retryPolicy'])}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="latest_attempt" className="bg-popover text-popover-foreground">Latest Attempt</option>
              <option value="best_attempt" className="bg-popover text-popover-foreground">Best Attempt</option>
              <option value="average" className="bg-popover text-popover-foreground">Average</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Gating Policy</label>
            <select
              value={settings.gatingPolicy || 'advisory'}
              onChange={e => updateSettings('gatingPolicy', e.target.value as CourseLearningSettings['gatingPolicy'])}
              className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs focus:ring-1 focus:ring-primary outline-none"
            >
              <option value="strict_linear" className="bg-popover text-popover-foreground">Strict Linear</option>
              <option value="open" className="bg-popover text-popover-foreground">Open</option>
              <option value="advisory" className="bg-popover text-popover-foreground">Advisory</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Passing Grade (0-100)</label>
            <Input
              type="number"
              min={0}
              max={100}
              value={settings.passingGrade ?? 70}
              onChange={e => updateSettings('passingGrade', Math.min(100, Math.max(0, Number(e.target.value))))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Read Dwell Seconds</label>
            <Input
              type="number"
              min={0}
              value={settings.readDwellSeconds ?? 30}
              onChange={e => updateSettings('readDwellSeconds', Math.max(0, Number(e.target.value)))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">Min Scroll Depth (%)</label>
            <Input
              type="number"
              min={0}
              max={100}
              value={settings.minScrollDepthPct ?? 80}
              onChange={e => updateSettings('minScrollDepthPct', Math.min(100, Math.max(0, Number(e.target.value))))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

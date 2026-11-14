'use client';

import React, { useState } from 'react';
import type { Course } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Save, Edit3, FileText, CheckCircle2, AlertCircle } from 'lucide-react';
import { CourseNodeEditor } from './CourseNodeEditor';
import { HierarchyNodeEditor } from './HierarchyNodeEditor';
import { UnitNodeEditor } from './UnitNodeEditor';

interface ActiveNode {
  type: string;
  id: string;
}

interface CourseActiveUnitStageProps {
  course: Course;
  activeNode: ActiveNode | null;
  onSaveNode: (type: string, id: string, data: Record<string, unknown>) => void;
  onOpenBankPicker?: () => void;
}

function resolveUnitData(course: Course, activeNode: ActiveNode | null): Record<string, unknown> | null {
  if (!activeNode) return null;
  if (activeNode.type === 'course') {
    return {
      title: course.title,
      slug: course.slug,
      description: course.description,
      level: course.level,
      estimated_hours: course.estimated_hours,
      tags: course.tags?.join(', ') || '',
      settings: course.settings || {
        retryPolicy: 'latest_attempt',
        gatingPolicy: 'advisory',
        passingGrade: 70,
        readDwellSeconds: 30,
        minScrollDepthPct: 80
      }
    };
  }
  for (const cat of course.categories || []) {
    if (activeNode.type === 'category' && cat.id === activeNode.id) {
      return { title: cat.title, description: cat.description || '', order_index: cat.order_index ?? 1 };
    }
    for (const chap of cat.chapters || []) {
      if (activeNode.type === 'chapter' && chap.id === activeNode.id) {
        return { title: chap.title, description: chap.description || '', order_index: chap.order_index ?? 1 };
      }
      for (const sub of chap.subchapters || []) {
        if (activeNode.type === 'subchapter' && sub.id === activeNode.id) {
          return { title: sub.title, description: sub.description || '', order_index: sub.order_index ?? 1 };
        }
        if (activeNode.type === 'material') {
          const m = sub.materials?.find(x => x.id === activeNode.id);
          if (m) return { ...m };
        }
        if (activeNode.type === 'exercise') {
          const ex = sub.exercises?.find(x => x.id === activeNode.id);
          if (ex) return { ...ex };
        }
        if (activeNode.type === 'quiz') {
          const q = sub.quizzes?.find(x => x.id === activeNode.id);
          if (q) return { ...q };
        }
      }
    }
  }
  return {};
}

export function CourseActiveUnitStage({ course, activeNode, onSaveNode, onOpenBankPicker }: CourseActiveUnitStageProps) {
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [prevKey, setPrevKey] = useState<string | null>(null);
  const currentKey = activeNode ? `${activeNode.type}:${activeNode.id}:${course.id}` : null;

  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    const data = resolveUnitData(course, activeNode);
    setFormData(data || {});
    setSavedSuccess(false);
    setValidationError(null);
  }

  if (!activeNode) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-card rounded-xl border border-dashed border-border/60">
        <div className="p-3 bg-muted rounded-full mb-3 text-muted-foreground"><FileText className="size-6" /></div>
        <h3 className="font-semibold text-foreground text-sm">Pilih Unit Kurikulum</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">Klik judul kursus, kategori, chapter, materi, atau kuis di pohon kurikulum untuk mulai menyunting.</p>
      </div>
    );
  }

  const handleSave = () => {
    const title = typeof formData.title === 'string' ? formData.title.trim() : '';
    if (title.length < 3) {
      setValidationError('Judul wajib diisi minimal 3 karakter.');
      return;
    }

    const payload: Record<string, unknown> = { ...formData, title };

    if (activeNode.type === 'course') {
      if (typeof payload.tags === 'string') {
        payload.tags = payload.tags.split(',').map(t => t.trim()).filter(t => t.length > 0);
      } else if (!Array.isArray(payload.tags)) {
        payload.tags = [];
      }
      if (payload.estimated_hours !== undefined) {
        payload.estimated_hours = Math.max(0, Number(payload.estimated_hours) || 0);
      }
      if (payload.settings) {
        const currentSettings = (typeof payload.settings === 'object' && payload.settings !== null ? payload.settings : {}) as Record<string, unknown>;
        payload.settings = {
          retryPolicy: currentSettings.retryPolicy || 'latest_attempt',
          gatingPolicy: currentSettings.gatingPolicy || 'advisory',
          passingGrade: Math.min(100, Math.max(0, Number(currentSettings.passingGrade) || 0)),
          readDwellSeconds: Math.max(0, Number(currentSettings.readDwellSeconds) || 0),
          minScrollDepthPct: Math.min(100, Math.max(0, Number(currentSettings.minScrollDepthPct) || 0))
        };
      }
    }

    if (['category', 'chapter', 'subchapter'].includes(activeNode.type)) {
      payload.order_index = Math.max(1, Number(payload.order_index) || 1);
    }
    if (activeNode.type === 'material' && payload.estimated_read_minutes !== undefined) {
      payload.estimated_read_minutes = Math.max(1, Number(payload.estimated_read_minutes) || 1);
    }
    if (activeNode.type === 'quiz' && payload.passing_score !== undefined) {
      payload.passing_score = Math.min(100, Math.max(0, Number(payload.passing_score) || 0));
    }

    setValidationError(null);
    onSaveNode(activeNode.type, activeNode.id, payload);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const isHierarchy = ['category', 'chapter', 'subchapter'].includes(activeNode.type);
  const isUnit = ['material', 'exercise', 'quiz'].includes(activeNode.type);

  return (
    <div className="h-full flex flex-col bg-card rounded-xl border border-border/60 overflow-hidden">
      <div className="h-12 px-4 border-b border-border/60 flex items-center justify-between shrink-0 bg-muted/20">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Edit3 className="size-3.5 text-primary" /><span>Editor {activeNode.type}</span>
        </div>
        <div className="flex items-center gap-2">
          {validationError && (
            <span className="text-xs text-destructive flex items-center gap-1">
              <AlertCircle className="size-3.5" /> {validationError}
            </span>
          )}
          {savedSuccess && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <CheckCircle2 className="size-3.5" /> Tersimpan
            </span>
          )}
          <Button size="sm" onClick={handleSave} className="h-8 gap-1.5 text-xs"><Save className="size-3.5" /> Simpan</Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {activeNode.type === 'course' && <CourseNodeEditor formData={formData} setFormData={setFormData} />}

        {isHierarchy && (
          <HierarchyNodeEditor
            type={activeNode.type as 'category' | 'chapter' | 'subchapter'}
            formData={formData}
            setFormData={setFormData}
          />
        )}

        {isUnit && (
          <UnitNodeEditor
            activeNode={activeNode}
            formData={formData}
            setFormData={setFormData}
            onOpenBankPicker={onOpenBankPicker}
          />
        )}
      </div>
    </div>
  );
}

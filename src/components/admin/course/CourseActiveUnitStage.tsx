'use client';

import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import type { Course } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Save, Edit3, FileText, CheckCircle2, AlertCircle, PanelLeftOpen, PanelLeftClose, Maximize2, Minimize2 } from 'lucide-react';
import { CourseNodeEditor } from './CourseNodeEditor';
import { HierarchyNodeEditor } from './HierarchyNodeEditor';
import { UnitNodeEditor } from './UnitNodeEditor';

interface ActiveNode { type: string; id: string; }

interface CourseActiveUnitStageProps {
  course: Course;
  activeNode: ActiveNode | null;
  onSaveNode: (type: string, id: string, data: Record<string, unknown>) => void;
  onOpenBankPicker?: () => void;
  treeCollapsed?: boolean;
  onToggleTree?: () => void;
}

const NODE_LABELS: Record<string, string> = {
  course: 'Konfigurasi & Identitas Kursus', category: 'Editor Kategori Kurikulum',
  chapter: 'Editor Bab Pembelajaran', subchapter: 'Editor Sub-bab & Target Capaian',
  material: 'Studio Materi Teori (Markdown & KaTeX)', exercise: 'Studio Latihan Aktif & Bank Soal', quiz: 'Studio Kuis Evaluasi Sub-bab',
};

function resolveUnitData(course: Course, activeNode: ActiveNode | null): Record<string, unknown> | null {
  if (!activeNode) return null;
  if (activeNode.type === 'course') {
    return {
      title: course.title, slug: course.slug, description: course.description, level: course.level,
      estimated_hours: course.estimated_hours, tags: course.tags?.join(', ') || '',
      settings: course.settings || { retryPolicy: 'latest_attempt', gatingPolicy: 'advisory', passingGrade: 70, readDwellSeconds: 30, minScrollDepthPct: 80 },
    };
  }
  for (const cat of course.categories || []) {
    if (activeNode.type === 'category' && cat.id === activeNode.id) return { title: cat.title, description: cat.description || '', order_index: cat.order_index ?? 1 };
    for (const chap of cat.chapters || []) {
      if (activeNode.type === 'chapter' && chap.id === activeNode.id) return { title: chap.title, description: chap.description || '', order_index: chap.order_index ?? 1 };
      for (const sub of chap.subchapters || []) {
        if (activeNode.type === 'subchapter' && sub.id === activeNode.id) return { title: sub.title, description: sub.description || '', order_index: sub.order_index ?? 1 };
        if (activeNode.type === 'material') { const m = sub.materials?.find(x => x.id === activeNode.id); if (m) return { ...m }; }
        if (activeNode.type === 'exercise') { const ex = sub.exercises?.find(x => x.id === activeNode.id); if (ex) return { ...ex }; }
        if (activeNode.type === 'quiz') { const q = sub.quizzes?.find(x => x.id === activeNode.id); if (q) return { ...q }; }
      }
    }
  }
  return {};
}

export function CourseActiveUnitStage({
  course, activeNode, onSaveNode, onOpenBankPicker, treeCollapsed, onToggleTree,
}: CourseActiveUnitStageProps) {
  const isClient = useIsClient();
  const [formData, setFormData] = useState<Record<string, unknown>>({});
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isZenMode, setIsZenMode] = useState(false);

  useEffect(() => {
    if (!isZenMode) return;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') setIsZenMode(false); };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isZenMode]);

  const [prevKey, setPrevKey] = useState<string | null>(null);
  const unitData = resolveUnitData(course, activeNode);
  const qids = Array.isArray(unitData?.question_ids) ? (unitData.question_ids as string[]) : [];
  const qidsKey = qids.join(',');
  const currentKey = activeNode ? `${activeNode.type}:${activeNode.id}:${course.id}:${qidsKey}` : null;

  if (currentKey !== prevKey) {
    setPrevKey(currentKey);
    const isSameNode = prevKey && currentKey && prevKey.startsWith(`${activeNode?.type}:${activeNode?.id}:`);
    const freshData = unitData || {};
    if (isSameNode) {
      setFormData(prev => ({
        ...prev,
        ...freshData,
        title: typeof prev.title === 'string' && prev.title ? prev.title : freshData.title,
        question_ids: freshData.question_ids || [],
      }));
    } else {
      setFormData(freshData);
    }
    setSavedSuccess(false);
    setValidationError(null);
  }

  if (!activeNode) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-card rounded-xl border border-dashed border-[#E6E4DD]">
        <div className="p-3 bg-[#E6F2EC] text-[#1F5138] rounded-xl mb-3"><FileText className="size-6" /></div>
        <h3 className="font-semibold text-foreground text-sm">Pilih Unit Kurikulum</h3>
        <p className="text-xs text-muted-foreground mt-1 max-w-xs">Klik judul kursus, kategori, chapter, materi, atau kuis di pohon kurikulum untuk mulai menyunting.</p>
      </div>
    );
  }

  const handleSave = () => {
    const title = typeof formData.title === 'string' ? formData.title.trim() : '';
    if (title.length < 3) return setValidationError('Judul wajib diisi minimal 3 karakter.');

    const payload: Record<string, unknown> = { ...formData, title };
    if (activeNode.type === 'course') {
      payload.tags = typeof payload.tags === 'string' ? payload.tags.split(',').map(t => t.trim()).filter(Boolean) : Array.isArray(payload.tags) ? payload.tags : [];
      if (payload.estimated_hours !== undefined) payload.estimated_hours = Math.max(0, Number(payload.estimated_hours) || 0);
      if (payload.settings) {
        const cs = (typeof payload.settings === 'object' && payload.settings !== null ? payload.settings : {}) as Record<string, unknown>;
        payload.settings = {
          retryPolicy: cs.retryPolicy || 'latest_attempt', gatingPolicy: cs.gatingPolicy || 'advisory',
          passingGrade: Math.min(100, Math.max(0, Number(cs.passingGrade) || 0)), readDwellSeconds: Math.max(0, Number(cs.readDwellSeconds) || 0), minScrollDepthPct: Math.min(100, Math.max(0, Number(cs.minScrollDepthPct) || 0)),
        };
      }
    }
    if (['category', 'chapter', 'subchapter'].includes(activeNode.type)) payload.order_index = Math.max(1, Number(payload.order_index) || 1);
    if (activeNode.type === 'material' && payload.estimated_read_minutes !== undefined) payload.estimated_read_minutes = Math.max(1, Number(payload.estimated_read_minutes) || 1);
    if (activeNode.type === 'quiz' && payload.passing_score !== undefined) payload.passing_score = Math.min(100, Math.max(0, Number(payload.passing_score) || 0));

    setValidationError(null);
    onSaveNode(activeNode.type, activeNode.id, payload);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const isHierarchy = ['category', 'chapter', 'subchapter'].includes(activeNode.type);
  const isUnit = ['material', 'exercise', 'quiz'].includes(activeNode.type);

  const stageContent = (
    <div className={isZenMode
      ? "fixed inset-3 z-[100] flex flex-col bg-card rounded-xl border border-[#E6E4DD] shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
      : "h-full flex flex-col bg-card rounded-xl border border-[#E6E4DD] shadow-2xs overflow-hidden"}
    >
      <div className="h-12 px-4 sm:px-5 border-b border-[#E6E4DD] flex items-center justify-between shrink-0 bg-[#F8F7F4]">
        <div className="flex items-center gap-2">
          {onToggleTree && !isZenMode && (
            <Button type="button" size="xs" variant="ghost" onClick={onToggleTree} className="h-7 px-2 gap-1.5 text-xs text-muted-foreground hover:text-foreground" title={treeCollapsed ? "Buka Silabus" : "Sembunyikan Silabus"}>
              {treeCollapsed ? <PanelLeftOpen className="size-3.5" /> : <PanelLeftClose className="size-3.5" />}
              <span className="hidden sm:inline">Silabus</span>
            </Button>
          )}
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            <Edit3 className="size-3.5 text-[#1F5138]" />
            <span>{NODE_LABELS[activeNode.type] || `Editor ${activeNode.type}`}</span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {validationError && (
            <span className="text-xs text-destructive flex items-center gap-1"><AlertCircle className="size-3.5" /> {validationError}</span>
          )}
          {savedSuccess && (
            <span className="text-xs text-emerald-600 dark:text-emerald-400 flex items-center gap-1"><CheckCircle2 className="size-3.5" /> Tersimpan</span>
          )}
          <Button
            type="button"
            size="xs"
            variant="ghost"
            onClick={() => setIsZenMode(v => !v)}
            className="h-7 px-2 gap-1 text-xs text-muted-foreground hover:text-foreground"
            title={isZenMode ? "Keluar Layar Penuh (Esc)" : "Mode Fokus / Layar Penuh"}
          >
            {isZenMode ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </Button>
          <Button size="sm" onClick={handleSave} className="h-8 gap-1.5 text-xs rounded-lg bg-[#23533B] hover:bg-[#1A3E2C] text-white shadow-2xs">
            <Save className="size-3.5" /> Simpan Perubahan
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 min-w-0">
        {activeNode.type === 'course' && <CourseNodeEditor formData={formData} setFormData={setFormData} />}
        {isHierarchy && <HierarchyNodeEditor type={activeNode.type as 'category' | 'chapter' | 'subchapter'} formData={formData} setFormData={setFormData} />}
        {isUnit && <UnitNodeEditor activeNode={activeNode} formData={formData} setFormData={setFormData} onOpenBankPicker={onOpenBankPicker} />}
      </div>
    </div>
  );

  if (isZenMode && isClient) {
    return (
      <>
        <div className="h-full min-h-[460px] flex flex-col items-center justify-center p-8 text-center bg-card rounded-xl border border-dashed border-[#E6E4DD]">
          <p className="text-xs text-muted-foreground">Editor terbuka dalam Mode Fokus / Layar Penuh.</p>
          <Button size="xs" variant="outline" onClick={() => setIsZenMode(false)} className="mt-2 text-xs rounded-lg border-[#E6E4DD]">Kembali ke Normal</Button>
        </div>
        {createPortal(stageContent, document.body)}
      </>
    );
  }

  return stageContent;
}

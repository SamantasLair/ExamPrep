'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { X, Shapes, Box, TrendingUp, Plus, Code, Eye } from 'lucide-react';
import { parseLeanDiagramDSL } from '@/lib/leanDslParser';
import { DiagramRenderer } from '@/components/exam/DiagramRenderer';
import type { ContentBlock } from '@/lib/types';

export interface DiagramBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onInsert: (dslSnippet: string) => void;
}

const PRESETS = [
  {
    id: 'geo2d',
    label: 'Geometri 2D',
    icon: Shapes,
    dsl: `[DIAGRAM]\nbounds: -5, 5, 5, -5\nA = point(0, 3, size=4, color=red)\nB = point(4, 0)\nline A -> B, stroke=blue, width=2\n[/DIAGRAM]`,
  },
  {
    id: 'vector3d',
    label: 'Vektor & Ruang 3D',
    icon: Box,
    dsl: `[DIAGRAM:3D]\npoint O: 0, 0, 0\npoint P: 3, 4, 3\nvector O -> P, stroke=blue, width=3\n[/DIAGRAM]`,
  },
  {
    id: 'quadratic',
    label: 'Plot Fungsi Kuadrat',
    icon: TrendingUp,
    dsl: `[DIAGRAM]\nbounds: -5, 10, 5, -5\nfn = x^2 - 4\n[/DIAGRAM]`,
  },
];

export const DiagramBuilderModal: React.FC<DiagramBuilderModalProps> = ({ open, onClose, onInsert }) => {
  const mounted = useIsClient();
  const [dslText, setDslText] = useState(PRESETS[0].dsl);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, onClose]);

  const previewBlock = useMemo<ContentBlock | null>(() => {
    if (!dslText.trim()) return null;
    const match = dslText.match(/\[DIAGRAM(?::([a-zA-Z0-9_-]+))?\]([\s\S]*?)\[\/DIAGRAM\]/i);
    const tagType = match ? match[1] : undefined;
    const innerContent = match ? match[2].trim() : dslText.trim();
    try {
      const parsed = parseLeanDiagramDSL(innerContent, tagType);
      return {
        type: 'diagram',
        content: innerContent,
        diagramType: parsed.type === '3d' ? '3d' : 'geometry',
        diagramConfig: parsed,
      };
    } catch {
      return null;
    }
  }, [dslText]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-card border border-border rounded-2xl max-w-4xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-border bg-muted/30">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-primary/10 text-primary">
              <Shapes className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Diagram Builder (JSXGraph)</h2>
              <p className="text-[11px] text-muted-foreground">Rancang diagram matematika 2D & 3D interaktif secara visual</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-2.5 border-b border-border/80 bg-muted/20 flex items-center gap-2 overflow-x-auto">
          <span className="text-xs font-medium text-muted-foreground shrink-0">Preset Cepat:</span>
          {PRESETS.map((p) => {
            const Icon = p.icon;
            const isActive = dslText.trim() === p.dsl.trim();
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setDslText(p.dsl)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all shrink-0 ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'bg-muted text-foreground hover:bg-accent'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {p.label}
              </button>
            );
          })}
        </div>

        <div className="flex-1 grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-border overflow-y-auto">
          <div className="flex flex-col p-4 bg-muted/10">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Code className="w-3.5 h-3.5 text-muted-foreground" /> Editor Kode DSL
              </span>
              <span className="text-[10px] text-muted-foreground font-mono">format [DIAGRAM]</span>
            </div>
            <textarea
              value={dslText}
              onChange={(e) => setDslText(e.target.value)}
              placeholder="Tuliskan format DSL diagram..."
              className="w-full flex-1 min-h-[220px] md:min-h-[340px] p-3 font-mono text-xs bg-background border border-border rounded-xl focus:outline-hidden focus:ring-2 focus:ring-primary text-foreground resize-none leading-relaxed"
            />
          </div>

          <div className="flex flex-col p-4 bg-muted/20">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5 text-muted-foreground" /> Pratinjau Interaktif
              </span>
              <span className="text-[10px] text-muted-foreground font-medium">Live Render</span>
            </div>
            <div className="flex-1 min-h-[220px] md:min-h-[340px] flex items-center justify-center rounded-xl border border-border bg-card p-2 overflow-hidden shadow-inner">
              {previewBlock ? (
                <div className="w-full flex items-center justify-center">
                  <DiagramRenderer block={previewBlock} />
                </div>
              ) : (
                <div className="text-center p-4">
                  <Shapes className="w-8 h-8 text-muted-foreground/50 mx-auto mb-2 animate-pulse" />
                  <p className="text-xs text-muted-foreground">Sintaks diagram belum lengkap atau kosong</p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between px-5 py-3 border-t border-border bg-muted/30">
          <p className="text-[11px] text-muted-foreground hidden sm:block">
            Sintaks terbungkus dalam penanda <code className="text-primary">[DIAGRAM]</code>
          </p>
          <div className="flex items-center gap-2.5 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-medium text-foreground hover:bg-muted rounded-lg transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={!dslText.trim()}
              onClick={() => {
                onInsert(dslText.trim());
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-3.5 h-3.5" />
              Sisipkan ke Editor
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

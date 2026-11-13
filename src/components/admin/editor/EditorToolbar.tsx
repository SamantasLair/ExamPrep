'use client';

import React from 'react';
import { Button } from '@/components/ui/button';
import { Database, Image as ImageIcon, PieChart, Shapes, Sigma } from 'lucide-react';

interface EditorToolbarProps {
  onOpenBankPicker: () => void;
  onOpenImageModal: () => void;
  onOpenDiagramBuilder: () => void;
  onInsertMarkdown: (snippet: string) => void;
  lineCount: number;
}

export function EditorToolbar({
  onOpenBankPicker,
  onOpenImageModal,
  onOpenDiagramBuilder,
  onInsertMarkdown,
  lineCount,
}: EditorToolbarProps) {
  const handleInsertChart = () => {
    onInsertMarkdown(
      '\n[CHART:BAR]\nlabels: Jan, Feb, Mar\nTarget: 10, 20, 30\nRealisasi: 12, 18, 35\n[/CHART]\n\n'
    );
  };

  const handleInsertDiagram = () => {
    onInsertMarkdown(
      '\n[DIAGRAM]\nbounds: -5, 5, 5, -5\nA = point(0, 3, size=4, color=red)\nB = point(4, 0)\nline A -> B, stroke=blue, width=2\n[/DIAGRAM]\n\n'
    );
  };

  const handleInsertDiagram3D = () => {
    onInsertMarkdown(
      '\n[DIAGRAM:3D]\npoint O: 0, 0, 0\npoint P: 3, 4, 3\nvector O -> P, stroke=blue, width=3\n[/DIAGRAM]\n\n'
    );
  };

  const handleInsertFormula = () => {
    onInsertMarkdown(' $f(x) = ax^2 + bx + c$ ');
  };

  return (
    <div className="flex items-center justify-between w-full">
      <div className="flex items-center gap-1.5 flex-wrap">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenBankPicker}
          className="h-7 text-xs px-2.5 bg-primary/10 hover:bg-primary/20 text-primary border-primary/20 font-bold"
        >
          <Database className="w-3.5 h-3.5 mr-1" /> Bank Soal
        </Button>

        <div className="h-4 w-px bg-border/80 mx-1 hidden sm:block" />

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenImageModal}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground font-medium"
          title="Sisipkan Gambar (URL atau Upload)"
        >
          <ImageIcon className="w-3.5 h-3.5 mr-1 text-sky-500" /> + Gambar
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={onOpenDiagramBuilder}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground font-medium"
          title="Buka Interactive Diagram Builder"
        >
          <Shapes className="w-3.5 h-3.5 mr-1 text-primary" /> + Builder Diagram
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleInsertChart}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium"
          title="Sisipkan Template Lean DSL Bar Chart"
        >
          <PieChart className="w-3.5 h-3.5 mr-1 text-primary" /> + Chart
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleInsertDiagram}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium"
          title="Sisipkan Diagram 2D JSXGraph"
        >
          <Shapes className="w-3.5 h-3.5 mr-1 text-primary" /> + 2D
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleInsertDiagram3D}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium"
          title="Sisipkan Vektor & Koordinat 3D JSXGraph"
        >
          <Shapes className="w-3.5 h-3.5 mr-1 text-indigo-500" /> + 3D
        </Button>

        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={handleInsertFormula}
          className="h-7 text-xs px-2 text-muted-foreground hover:text-foreground hover:bg-muted/60 font-medium"
          title="Sisipkan Rumus Matematika LaTeX"
        >
          <Sigma className="w-3.5 h-3.5 mr-1 text-emerald-500" /> + Rumus
        </Button>
      </div>

      <span className="text-xs font-mono font-bold text-muted-foreground bg-muted/40 px-2 py-0.5 rounded">
        {lineCount} baris
      </span>
    </div>
  );
}

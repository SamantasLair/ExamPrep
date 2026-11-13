'use client';

import React from 'react';
import type { Question } from '@/lib/types';
import { QuestionRenderer } from '@/components/exam/QuestionRenderer';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, ChevronLeft, ChevronRight, AlertCircle } from 'lucide-react';

interface EditorPreviewPanelProps {
  questions: Question[];
  currentPreviewIdx: number;
  setCurrentPreviewIdx: React.Dispatch<React.SetStateAction<number>>;
  slideDir: 'left' | 'right';
  setSlideDir: (dir: 'left' | 'right') => void;
}

export function EditorPreviewPanel({
  questions,
  currentPreviewIdx,
  setCurrentPreviewIdx,
  slideDir,
  setSlideDir,
}: EditorPreviewPanelProps) {
  return (
    <Card className="flex flex-col shadow-sm h-[500px] lg:h-full border-border/60 rounded-2xl overflow-hidden hover:border-primary/30 transition-colors">
      <CardHeader className="py-3 px-5 border-b flex-none bg-muted/10">
        <CardTitle className="text-sm flex items-center justify-between font-black">
          <span className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-primary" /> Live Preview
          </span>
          <Badge variant="secondary" className="text-xs font-bold bg-muted/50">
            {questions.length} soal terdeteksi
          </Badge>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 p-0 overflow-hidden flex flex-col bg-background/50">
        {questions.length === 0 ? (
          <div className="flex flex-col items-center justify-center flex-1 text-muted-foreground p-6 text-center space-y-2">
            <AlertCircle className="w-8 h-8 text-muted-foreground/60" />
            <p className="text-sm font-semibold">Belum ada soal terdeteksi</p>
            <p className="text-xs text-muted-foreground max-w-xs">
              Mulai mengetik format Markdown di sebelah kiri atau gunakan tombol template di bilah atas.
            </p>
          </div>
        ) : (
          <>
            {/* Number Matrix Navigator */}
            <div className="flex flex-wrap gap-1.5 p-3 border-b bg-muted/20 max-h-28 overflow-y-auto">
              {questions.map((q, idx) => (
                <Button
                  key={q.id}
                  variant={idx === currentPreviewIdx ? 'default' : 'outline'}
                  size="sm"
                  className="w-8 h-8 p-0 text-xs font-mono font-bold"
                  onClick={() => {
                    setSlideDir(idx > currentPreviewIdx ? 'right' : 'left');
                    setCurrentPreviewIdx(idx);
                  }}
                >
                  {q.id}
                </Button>
              ))}
            </div>

            {/* Question Display Canvas */}
            <div className="flex-1 overflow-y-auto p-4 md:p-6">
              <div
                key={`preview-${currentPreviewIdx}`}
                className={`animate-slide-${slideDir}`}
              >
                <QuestionRenderer
                  question={questions[currentPreviewIdx]}
                  showDiscussion
                  disabled
                />
              </div>
            </div>

            {/* Prev / Next Pagination Footbar */}
            <div className="flex items-center justify-between p-3 border-t bg-muted/20 flex-none">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSlideDir('left');
                  setCurrentPreviewIdx((p) => Math.max(0, p - 1));
                }}
                disabled={currentPreviewIdx === 0}
                className="gap-1 font-semibold text-xs"
              >
                <ChevronLeft className="w-4 h-4" /> Sebelumnya
              </Button>

              <span className="text-xs text-muted-foreground font-mono font-bold">
                {currentPreviewIdx + 1} / {questions.length}
              </span>

              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSlideDir('right');
                  setCurrentPreviewIdx((p) => Math.min(questions.length - 1, p + 1));
                }}
                disabled={currentPreviewIdx === questions.length - 1}
                className="gap-1 font-semibold text-xs"
              >
                Selanjutnya <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

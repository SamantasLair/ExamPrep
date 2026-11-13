import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ContentBlockList } from './ContentBlockRenderer';
import { parseMarkdown } from '@/lib/parser';

interface StimulusRendererProps {
  content: string; // Markdown text of the stimulus/case study
  children: React.ReactNode; // The questions that belong to this stimulus
}

export function StimulusRenderer({ content, children }: StimulusRendererProps) {
  // Wrap in dummy question block to reuse parseMarkdown for math and blocks
  const blocks = useMemo(() => {
    const parsed = parseMarkdown(`# Q1 (ESSAY)\n${content}`);
    return parsed[0]?.body || [];
  }, [content]);

  return (
    <div className="w-full my-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="lg:sticky lg:top-4 z-10">
          <Card className="border-l-4 border-l-blue-500 bg-blue-50/40 dark:bg-blue-950/20 rounded-xl shadow-xs overflow-hidden flex flex-col max-h-[calc(100vh-160px)]">
            <CardHeader className="py-2.5 px-5 bg-blue-500/10 border-b border-blue-500/20 shrink-0">
              <CardTitle className="text-xs font-semibold tracking-wider uppercase text-blue-700 dark:text-blue-300">
                KASUS / STIMULUS
              </CardTitle>
            </CardHeader>
            <CardContent className="p-5 md:p-6 flex-1 min-h-0 overflow-y-auto overscroll-contain custom-scrollbar">
              <div className="text-sm leading-relaxed text-foreground/90 pb-6">
                <ContentBlockList blocks={blocks} />
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-4">
          {children}
        </div>
      </div>
    </div>
  );
}

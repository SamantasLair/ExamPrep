'use client';

import React from 'react';
import type { ContentBlock } from '@/lib/types';

export interface TheorySplitBlockProps {
  block: ContentBlock;
  renderBlocks?: (blocks: ContentBlock[]) => React.ReactNode;
}

const RATIO_MAP: Record<string, { left: string; right: string }> = {
  '50:50': { left: 'lg:col-span-6', right: 'lg:col-span-6' },
  '60:40': { left: 'lg:col-span-7', right: 'lg:col-span-5' },
  '40:60': { left: 'lg:col-span-5', right: 'lg:col-span-7' },
  '70:30': { left: 'lg:col-span-8', right: 'lg:col-span-4' },
};

export function TheorySplitBlock({ block, renderBlocks }: TheorySplitBlockProps) {
  const splitData = block.splitData;
  const ratio = splitData?.ratio || '60:40';
  const cols = RATIO_MAP[ratio] || RATIO_MAP['60:40'];
  const renderer =
    renderBlocks ||
    ((blocks: ContentBlock[]) =>
      blocks.map((b, i) => (
        <div key={i} className="leading-relaxed text-foreground/90">
          {b.content}
        </div>
      )));

  return (
    <div className="my-6 flex flex-col gap-6 lg:grid lg:grid-cols-12 lg:gap-8 items-start">
      <div className={`w-full space-y-4 ${cols.left}`}>
        {renderer(splitData?.leftBlocks || [])}
      </div>
      <div className={`w-full space-y-4 lg:sticky lg:top-20 lg:self-start ${cols.right}`}>
        {renderer(splitData?.rightBlocks || [])}
      </div>
    </div>
  );
}

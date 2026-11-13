'use client';

import React from 'react';
import dynamic from 'next/dynamic';
import type { ContentBlock } from '@/lib/types';
import { MathRenderer } from '@/components/exam/MathRenderer';
import { DiagramRenderer } from '@/components/exam/DiagramRenderer';
import { renderFormattedInline } from './TheoryInlineFormatter';
import { TheoryCalloutBlock } from './TheoryCalloutBlock';
import { TheoryCodeSnippetBlock } from './TheoryCodeSnippetBlock';
import { TheorySplitBlock } from './TheorySplitBlock';
import { TheorySimulationBlock } from './TheorySimulationBlock';
import type { TheoryMarkdownRendererProps } from './types';

const DynamicChartRenderer = dynamic(
  () => import('@/components/exam/ChartRenderer').then((mod) => mod.ChartRenderer),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] w-full flex items-center justify-center bg-muted/10 rounded-xl border border-dashed border-border/50 animate-pulse">
        <span className="text-xs text-muted-foreground font-medium">Memuat grafik data...</span>
      </div>
    ),
  }
);

function renderSingleParagraph(para: string, key?: string | number) {
  const trimmed = para.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('#### ')) return <h5 key={key} className="text-sm font-semibold text-foreground mt-4 mb-2 tracking-tight">{renderFormattedInline(trimmed.slice(5))}</h5>;
  if (trimmed.startsWith('### ')) return <h4 key={key} className="text-base font-semibold text-foreground mt-5 mb-2 tracking-tight">{renderFormattedInline(trimmed.slice(4))}</h4>;
  if (trimmed.startsWith('## ')) return <h3 key={key} className="text-xl font-semibold text-foreground mt-6 mb-2.5 tracking-tight border-b border-border/40 pb-1.5">{renderFormattedInline(trimmed.slice(3))}</h3>;
  if (trimmed.startsWith('# ')) return <h2 key={key} className="text-2xl font-bold text-foreground mt-7 mb-3 tracking-tight">{renderFormattedInline(trimmed.slice(2))}</h2>;
  if (trimmed.startsWith('> ')) return <blockquote key={key} className="border-l-4 border-primary/50 pl-4 py-1 italic my-3 text-muted-foreground bg-muted/20 rounded-r-md">{renderFormattedInline(trimmed.slice(2))}</blockquote>;
  if (trimmed.includes('|') && trimmed.includes('\n') && /\|.*\|/.test(trimmed)) {
    const lines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const delimIdx = lines.findIndex((l) => /^\|?\s*:?-+:?\s*\|/.test(l));
    if (delimIdx > 0) {
      const parseRow = (r: string) => r.replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
      const headers = parseRow(lines[0]);
      const bodyRows = lines.slice(delimIdx + 1).map(parseRow);
      return (
        <div key={key} className="my-4 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm text-foreground">
            <thead className="bg-muted text-xs uppercase text-muted-foreground border-b border-border">
              <tr>{headers.map((h, i) => <th key={i} className="px-4 py-2.5 font-semibold">{renderFormattedInline(h)}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {bodyRows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-muted/30">{row.map((cell, cIdx) => <td key={cIdx} className="px-4 py-2.5">{renderFormattedInline(cell)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
  }
  if (/^[-*]\s+/m.test(trimmed)) {
    const items = trimmed.split(/\r?\n/).map((l) => l.replace(/^[-*]\s+/, '').trim()).filter(Boolean);
    return <ul key={key} className="list-disc list-outside ml-6 space-y-1.5 my-3 text-[1.03rem] text-foreground/90 leading-relaxed">{items.map((item, itemIdx) => <li key={itemIdx}>{renderFormattedInline(item)}</li>)}</ul>;
  }
  if (/^\d+\.\s+/m.test(trimmed)) {
    const items = trimmed.split(/\r?\n/).map((l) => l.replace(/^\d+\.\s+/, '').trim()).filter(Boolean);
    return <ol key={key} className="list-decimal list-outside ml-6 space-y-1.5 my-3 text-[1.03rem] text-foreground/90 leading-relaxed">{items.map((item, itemIdx) => <li key={itemIdx}>{renderFormattedInline(item)}</li>)}</ol>;
  }
  return <p key={key} className="leading-relaxed text-[1.03rem] text-foreground/90">{renderFormattedInline(para)}</p>;
}

export function TypographyParagraphs({ text }: { text: string }) {
  const paragraphs = text.split(/\r?\n\s*\r?\n/);
  if (paragraphs.length <= 1) return renderSingleParagraph(text);
  return <div className="space-y-4">{paragraphs.map((p, i) => renderSingleParagraph(p, i))}</div>;
}

function isInlineBlock(type: ContentBlock['type']) {
  return type === 'text' || type === 'math-inline';
}

function coalesceInlineBlocks(blocks: ContentBlock[]): ContentBlock[] {
  if (!blocks.some((b) => b.type === 'math-inline')) return blocks;
  const coalesced: ContentBlock[] = [];
  let i = 0;
  while (i < blocks.length) {
    const cur = blocks[i];
    if (cur.type === 'text' || cur.type === 'math-inline') {
      let j = i, hasMath = false;
      while (j < blocks.length && (blocks[j].type === 'text' || blocks[j].type === 'math-inline')) {
        if (blocks[j].type === 'math-inline') hasMath = true;
        j++;
      }
      if (hasMath) {
        let combined = '';
        for (let k = i; k < j; k++) combined += blocks[k].type === 'math-inline' ? `$${blocks[k].content}$` : blocks[k].content;
        coalesced.push({ type: 'text', content: combined });
        i = j;
        continue;
      }
    }
    coalesced.push(cur);
    i++;
  }
  return coalesced;
}

export function renderGroupedBlocks(blocks: ContentBlock[]) {
  const normalizedBlocks = coalesceInlineBlocks(blocks);
  const result: React.ReactNode[] = [];
  let currentInlineGroup: ContentBlock[] = [];

  const flushInlineGroup = (key: string | number) => {
    if (currentInlineGroup.length === 0) return;
    const group = currentInlineGroup;
    currentInlineGroup = [];
    result.push(
      <div key={`inline-group-${key}`} className="leading-relaxed text-[1.03rem] text-foreground/90 my-2">
        {group.map((item, idx) => (item.type === 'text' ? <span key={idx}>{renderFormattedInline(item.content)}</span> : item.type === 'math-inline' ? <MathRenderer key={idx} tex={item.content} /> : null))}
      </div>
    );
  };

  normalizedBlocks.forEach((block, idx) => {
    if (isInlineBlock(block.type)) {
      const trimmed = block.content.trim();
      if (block.type === 'text' && (trimmed.startsWith('#') || trimmed.startsWith('>') || /^[*-]\s+/m.test(trimmed) || /^\d+\.\s+/m.test(trimmed) || (trimmed.includes('|') && trimmed.includes('\n')))) {
        flushInlineGroup(idx);
        result.push(<TheoryBlockRenderer key={idx} block={block} />);
      } else {
        currentInlineGroup.push(block);
      }
    } else {
      flushInlineGroup(idx);
      result.push(<TheoryBlockRenderer key={idx} block={block} />);
    }
  });

  flushInlineGroup('final');
  return result;
}

export function TheoryBlockRenderer({ block }: { block: ContentBlock }) {
  switch (block.type) {
    case 'text':
      return <TypographyParagraphs text={block.content} />;
    case 'math-inline':
      return <MathRenderer tex={block.content} />;
    case 'math-block':
      return <MathRenderer tex={block.content} displayMode />;
    case 'callout':
      return (
        <TheoryCalloutBlock type={block.calloutType} title={block.calloutTitle} content={block.content}>
          {block.calloutBlocks && block.calloutBlocks.length > 0 ? renderGroupedBlocks(block.calloutBlocks) : <TypographyParagraphs text={block.content} />}
        </TheoryCalloutBlock>
      );
    case 'chart':
      return <figure className="my-6 p-4 rounded-xl border border-border/80 bg-card shadow-xs overflow-hidden"><DynamicChartRenderer block={block} /></figure>;
    case 'diagram':
      return <figure className="my-6 p-4 rounded-xl border border-border/80 bg-card shadow-xs overflow-hidden"><DiagramRenderer block={block} /></figure>;
    case 'image':
      // eslint-disable-next-line @next/next/no-img-element
      return <figure className="my-6"><img src={block.content} alt={block.altText || "Ilustrasi Materi"} className="max-w-full h-auto rounded-lg border border-border shadow-xs object-cover" loading="lazy" /></figure>;
    case 'code-block':
      return <TheoryCodeSnippetBlock code={block.content} language={block.language} />;
    case 'split':
      return <TheorySplitBlock block={block} renderBlocks={renderGroupedBlocks} />;
    case 'simulation':
      return <TheorySimulationBlock block={block} />;
    default:
      return null;
  }
}

export function TheoryMarkdownRenderer({ blocks }: TheoryMarkdownRendererProps) {
  return <div className="space-y-4">{renderGroupedBlocks(blocks)}</div>;
}

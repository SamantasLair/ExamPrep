'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import type { ContentBlock } from '@/lib/types';
import dynamic from 'next/dynamic';
import { MathRenderer } from './MathRenderer';
import { Button } from '@/components/ui/button';
import { scanMathDelimiters } from '@/lib/mathLexer';
import React from 'react';

const DynamicChartRenderer = dynamic(
  () => import('./ChartRenderer').then((mod) => mod.ChartRenderer),
  {
    ssr: false,
    loading: () => (
      <div className="h-[260px] w-full flex flex-col items-center justify-center bg-muted/10 rounded-xl border border-dashed border-border/50 animate-pulse">
        <span className="text-xs text-muted-foreground font-medium">Memuat grafik data...</span>
      </div>
    ),
  }
);

const DynamicDiagramRenderer = dynamic(
  () => import('./DiagramRenderer').then((mod) => mod.DiagramRenderer),
  {
    ssr: false,
    loading: () => (
      <div className="h-[280px] w-full flex flex-col items-center justify-center bg-muted/10 rounded-xl border border-dashed border-border/50 animate-pulse">
        <span className="text-xs text-muted-foreground font-medium">Memuat diagram interaktif...</span>
      </div>
    ),
  }
);

interface ContentBlockRendererProps {
  block: ContentBlock;
  compactLayout?: boolean;
}

function renderFormattedTextOnly(text: string): React.ReactNode[] {
  const TOKEN_RE = /(\*\*\*[\s\S]+?\*\*\*|___[\s\S]+?___|\*\*[\s\S]+?\*\*|__[\s\S]+?__|(?<!\*)\*(?!\*)[\s\S]+?(?<!\*)\*(?!\*)|(?<!_)_(?!_)[\s\S]+?(?<!_)_(?!_)|~~[\s\S]+?~~|`[^`]+`|==[\s\S]+?==|<u>[\s\S]+?<\/u>|<sup>[\s\S]+?<\/sup>|<sub>[\s\S]+?<\/sub>|\n)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = TOKEN_RE.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    const key = `token-${match.index}`;

    if (token === '\n') {
      nodes.push(<br key={key} />);
    } else if ((token.startsWith('***') && token.endsWith('***')) || (token.startsWith('___') && token.endsWith('___'))) {
      const inner = token.slice(3, -3);
      nodes.push(<strong key={key} className="font-semibold"><em className="italic">{inner}</em></strong>);
    } else if ((token.startsWith('**') && token.endsWith('**')) || (token.startsWith('__') && token.endsWith('__'))) {
      const inner = token.slice(2, -2);
      nodes.push(<strong key={key} className="font-semibold text-foreground">{inner}</strong>);
    } else if ((token.startsWith('*') && token.endsWith('*')) || (token.startsWith('_') && token.endsWith('_'))) {
      const inner = token.slice(1, -1);
      nodes.push(<em key={key} className="italic">{inner}</em>);
    } else if (token.startsWith('~~') && token.endsWith('~~')) {
      const inner = token.slice(2, -2);
      nodes.push(<del key={key} className="line-through text-muted-foreground">{inner}</del>);
    } else if (token.startsWith('==') && token.endsWith('==')) {
      const inner = token.slice(2, -2);
      nodes.push(<mark key={key} className="bg-amber-500/20 text-foreground px-1 py-0.5 rounded">{inner}</mark>);
    } else if (token.startsWith('`') && token.endsWith('`')) {
      const inner = token.slice(1, -1);
      nodes.push(<code key={key} className="font-mono text-[0.88em] bg-muted px-1.5 py-0.5 rounded border border-border/60 text-foreground">{inner}</code>);
    } else if (token.startsWith('<u>') && token.endsWith('</u>')) {
      const inner = token.slice(3, -4);
      nodes.push(<span key={key} className="underline underline-offset-2">{inner}</span>);
    } else if (token.startsWith('<sup>') && token.endsWith('</sup>')) {
      const inner = token.slice(5, -6);
      nodes.push(<sup key={key} className="text-xs font-semibold">{inner}</sup>);
    } else if (token.startsWith('<sub>') && token.endsWith('</sub>')) {
      const inner = token.slice(5, -6);
      nodes.push(<sub key={key} className="text-xs">{inner}</sub>);
    }

    lastIndex = match.index + token.length;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function renderFormattedInline(text: string): React.ReactNode[] {
  const mathTokens = scanMathDelimiters(text);
  if (mathTokens.some((t) => t.type === 'math-inline' || t.type === 'math-block')) {
    return mathTokens.map((t, i) => {
      if (t.type === 'math-inline') {
        return <MathRenderer key={`m-${i}`} tex={t.content} />;
      }
      if (t.type === 'math-block') {
        return <MathRenderer key={`m-${i}`} tex={t.content} displayMode />;
      }
      return <React.Fragment key={`t-${i}`}>{renderFormattedTextOnly(t.content)}</React.Fragment>;
    });
  }
  return renderFormattedTextOnly(text);
}

function FormattedTextBlock({ text }: { text: string }) {
  const paragraphs = text.split(/\r?\n\s*\r?\n/);

  if (paragraphs.length <= 1) {
    const trimmed = text.trim();
    if (trimmed.startsWith('### ')) {
      return <h4 className="text-sm font-semibold text-foreground mt-3 mb-1">{renderFormattedInline(trimmed.slice(4))}</h4>;
    }
    if (trimmed.startsWith('## ')) {
      return <h3 className="text-base font-semibold text-foreground mt-3 mb-1.5">{renderFormattedInline(trimmed.slice(3))}</h3>;
    }
    if (trimmed.startsWith('# ')) {
      return <h2 className="text-lg font-bold text-foreground mt-4 mb-2">{renderFormattedInline(trimmed.slice(2))}</h2>;
    }
    if (trimmed.startsWith('> ')) {
      return <blockquote className="border-l-4 border-primary/40 pl-3.5 italic my-2 text-muted-foreground">{renderFormattedInline(trimmed.slice(2))}</blockquote>;
    }
    if (trimmed.startsWith('**') && trimmed.endsWith('**') && !trimmed.slice(2, -2).includes('**')) {
      return <div className="font-bold text-base text-foreground tracking-tight pb-1 mb-2 border-b border-border/40">{renderFormattedInline(trimmed.slice(2, -2))}</div>;
    }
    return <span>{renderFormattedInline(text)}</span>;
  }

  return (
    <div className="space-y-3">
      {paragraphs.map((para, idx) => {
        const trimmed = para.trim();
        if (!trimmed) return null;

        if (trimmed.startsWith('### ')) {
          return <h4 key={idx} className="text-sm font-semibold text-foreground mt-3 mb-1">{renderFormattedInline(trimmed.slice(4))}</h4>;
        }
        if (trimmed.startsWith('## ')) {
          return <h3 key={idx} className="text-base font-semibold text-foreground mt-3 mb-1.5">{renderFormattedInline(trimmed.slice(3))}</h3>;
        }
        if (trimmed.startsWith('# ')) {
          return <h2 key={idx} className="text-lg font-bold text-foreground mt-4 mb-2">{renderFormattedInline(trimmed.slice(2))}</h2>;
        }
        if (trimmed.startsWith('> ')) {
          return <blockquote key={idx} className="border-l-4 border-primary/40 pl-3.5 italic my-2 text-muted-foreground">{renderFormattedInline(trimmed.slice(2))}</blockquote>;
        }
        if (/^[-*]\s+/m.test(trimmed)) {
          const items = trimmed.split(/\r?\n/).map(l => l.replace(/^[-*]\s+/, '').trim()).filter(Boolean);
          return (
            <ul key={idx} className="list-disc list-inside space-y-1 my-2 pl-1">
              {items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderFormattedInline(item)}</li>
              ))}
            </ul>
          );
        }
        if (/^\d+\.\s+/m.test(trimmed)) {
          const items = trimmed.split(/\r?\n/).map(l => l.replace(/^\d+\.\s+/, '').trim()).filter(Boolean);
          return (
            <ol key={idx} className="list-decimal list-inside space-y-1 my-2 pl-1">
              {items.map((item, itemIdx) => (
                <li key={itemIdx}>{renderFormattedInline(item)}</li>
              ))}
            </ol>
          );
        }

        if (trimmed.startsWith('**') && trimmed.endsWith('**') && !trimmed.slice(2, -2).includes('**')) {
          return (
            <div key={idx} className="font-bold text-base text-foreground tracking-tight pb-1 mb-2 border-b border-border/40">
              {renderFormattedInline(trimmed.slice(2, -2))}
            </div>
          );
        }

        return (
          <p key={idx} className="leading-relaxed">
            {renderFormattedInline(para)}
          </p>
        );
      })}
    </div>
  );
}

export function ContentBlockRenderer({ block, compactLayout = false }: ContentBlockRendererProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(block.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  switch (block.type) {
    case 'text':
      return <FormattedTextBlock text={block.content} />;
    case 'math-inline':
      return <MathRenderer tex={block.content} />;
    case 'math-block':
      return <MathRenderer tex={block.content} displayMode />;
    case 'chart':
    case 'CHART' as never:
      return (
        <div 
          className={cn(
            "my-4 p-4 rounded-xl border bg-card print:border-none print:p-0 print:my-2 overflow-hidden [contain:layout_paint]",
            compactLayout && "float-right ml-4 mb-2 w-[250px] clear-right"
          )}
          style={{ transform: 'scale(var(--print-graphic-scale, 1))', transformOrigin: 'top left' } as React.CSSProperties}
        >
          <DynamicChartRenderer block={block} />
        </div>
      );
    case 'diagram':
      return (
        <div 
          className={cn(
            "my-4 p-4 rounded-xl border bg-card print:border-none print:p-0 print:my-2 overflow-hidden [contain:layout_paint]",
            compactLayout && "float-right ml-4 mb-2 w-[250px] clear-right"
          )}
          style={{ transform: 'scale(var(--print-graphic-scale, 1))', transformOrigin: 'top left' } as React.CSSProperties}
        >
          <DynamicDiagramRenderer block={block} />
        </div>
      );
    case 'image':
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={block.content}
          alt={block.altText || "exam-image"}
          className={cn(
            "my-3 max-w-full rounded-lg border shadow-sm",
            compactLayout && "float-right ml-4 mb-2 max-w-[200px] clear-right"
          )}
          loading="lazy"
        />
      );
    case 'code-block':
      return (
        <div className="my-4 relative rounded-md border border-border bg-muted/50 text-foreground overflow-hidden font-mono text-xs">
          <div className="flex items-center justify-between px-3 py-1.5 bg-muted border-b border-border">
            <span className="text-muted-foreground font-semibold">{block.language || 'code'}</span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopy}
              className="h-6 px-2 text-muted-foreground hover:text-foreground"
            >
              {copied ? 'Copied!' : 'Copy'}
            </Button>
          </div>
          <div className="p-3 overflow-x-auto whitespace-pre">
            <code>{block.content}</code>
          </div>
        </div>
      );
    case 'callout':
      return (
        <aside className="my-4 border border-border bg-muted/30 rounded-lg p-3 text-xs leading-relaxed" role="note">
          {block.calloutTitle && <h5 className="font-semibold text-foreground mb-1">{block.calloutTitle}</h5>}
          {block.calloutBlocks && block.calloutBlocks.length > 0 ? (
            <ContentBlockList blocks={block.calloutBlocks} compactLayout={compactLayout} />
          ) : (
            <FormattedTextBlock text={block.content} />
          )}
        </aside>
      );
    case 'split':
      return (
        <div className="my-4 grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-2">
            {block.splitData?.leftBlocks && <ContentBlockList blocks={block.splitData.leftBlocks} compactLayout={compactLayout} />}
          </div>
          <div className="space-y-2">
            {block.splitData?.rightBlocks && <ContentBlockList blocks={block.splitData.rightBlocks} compactLayout={compactLayout} />}
          </div>
        </div>
      );
    case 'simulation':
      return (
        <div className="my-4 p-3 rounded-lg border border-border bg-muted/20 text-xs font-mono text-muted-foreground">
          <span className="font-semibold text-foreground">[{block.simulationData?.simulationType || 'simulation'}]</span> {block.simulationData?.title || 'Interactive Canvas'}
        </div>
      );
    default:
      return null;
  }
}

export function coalesceInlineBlocks(blocks: ContentBlock[]): ContentBlock[] {
  if (!blocks || blocks.length <= 1) return blocks || [];
  if (!blocks.some((b) => b.type === 'math-inline')) return blocks;

  const coalesced: ContentBlock[] = [];
  let i = 0;
  while (i < blocks.length) {
    const cur = blocks[i];
    if (cur.type === 'text' || cur.type === 'math-inline') {
      let j = i;
      let hasMath = false;
      while (j < blocks.length && (blocks[j].type === 'text' || blocks[j].type === 'math-inline')) {
        if (blocks[j].type === 'math-inline') hasMath = true;
        j++;
      }
      if (hasMath) {
        let combined = '';
        for (let k = i; k < j; k++) {
          combined += blocks[k].type === 'math-inline' ? `$${blocks[k].content}$` : blocks[k].content;
        }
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

interface ContentBlockListProps {
  blocks: ContentBlock[];
  compactLayout?: boolean;
}

export function ContentBlockList({ blocks, compactLayout = false }: ContentBlockListProps) {
  const coalesced = coalesceInlineBlocks(blocks);
  return (
    <div className={cn("leading-relaxed", compactLayout && "flow-root")}>
      {coalesced.map((block, i) => (
        <ContentBlockRenderer key={i} block={block} compactLayout={compactLayout} />
      ))}
    </div>
  );
}

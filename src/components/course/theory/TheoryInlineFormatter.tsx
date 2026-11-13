import React from 'react';
import { MathRenderer } from '@/components/exam/MathRenderer';
import { scanMathDelimiters } from '@/lib/mathLexer';

const TOKEN_RE = /(\*\*\*[\s\S]+?\*\*\*|___[\s\S]+?___|\*\*[\s\S]+?\*\*|__[\s\S]+?__|(?<!\*)\*(?!\*)[\s\S]+?(?<!\*)\*(?!\*)|(?<!_)_(?!_)[\s\S]+?(?<!_)_(?!_)|~~[\s\S]+?~~|`[^`]+`|==[\s\S]+?==|<u>[\s\S]+?<\/u>|<sup>[\s\S]+?<\/sup>|<sub>[\s\S]+?<\/sub>|\n)/g;

export function renderFormattedTextOnly(text: string): React.ReactNode[] {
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

export function renderFormattedInline(text: string): React.ReactNode[] {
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

export function FormattedInline({ text, className }: { text: string; className?: string }) {
  return <span className={className}>{renderFormattedInline(text)}</span>;
}

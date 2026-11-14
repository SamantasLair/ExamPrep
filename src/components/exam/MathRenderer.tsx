'use client';

import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { scanMathDelimiters, type MathToken } from '@/lib/mathLexer';

const MAX_CACHE_SIZE = 1000;
export const KATEX_ERROR_SENTINEL = '__KATEX_ERR__';
export const katexRenderCache = new Map<string, string>();

const MAX_TOKEN_CACHE_SIZE = 1000;
const mathTokenCache = new Map<string, MathToken[]>();

function getCachedMathTokens(text: string): MathToken[] {
  if (!text) return [];
  const cached = mathTokenCache.get(text);
  if (cached) return cached;

  const tokens = scanMathDelimiters(text);
  if (mathTokenCache.size >= MAX_TOKEN_CACHE_SIZE) {
    const oldest = mathTokenCache.keys().next().value;
    if (oldest !== undefined) {
      mathTokenCache.delete(oldest);
    }
  }
  mathTokenCache.set(text, tokens);
  return tokens;
}

function setCacheEntry(key: string, value: string): void {
  if (katexRenderCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = katexRenderCache.keys().next().value;
    if (oldestKey !== undefined) {
      katexRenderCache.delete(oldestKey);
    }
  }
  katexRenderCache.set(key, value);
}

export function renderMath(mathContent: string, displayMode = false): string | null {
  if (!mathContent) return '';
  const trimmed = mathContent.trim();
  const cacheKey = `${displayMode ? 'd' : 'i'}:${trimmed}`;
  if (katexRenderCache.has(cacheKey)) {
    const cached = katexRenderCache.get(cacheKey)!;
    return cached === KATEX_ERROR_SENTINEL ? null : cached;
  }

  try {
    const rendered = katex.renderToString(trimmed, {
      displayMode,
      throwOnError: false,
      errorColor: '#ef4444',
    });
    setCacheEntry(cacheKey, rendered);
    return rendered;
  } catch {
    setCacheEntry(cacheKey, KATEX_ERROR_SENTINEL);
    return null;
  }
}

interface MathRendererProps {
  tex: string;
  displayMode?: boolean;
}

export function MathRenderer({ tex, displayMode = false }: MathRendererProps) {
  const html = useMemo(() => renderMath(tex, displayMode), [tex, displayMode]);

  if (!html) {
    return <span className={displayMode ? "block my-3 text-center min-h-[1.75em] [contain:layout_paint]" : "inline"}>{tex}</span>;
  }

  return displayMode ? (
    <span
      className="block my-3 text-center overflow-x-auto custom-scrollbar max-w-full min-h-[1.75em] [contain:layout_paint]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  ) : (
    <span
      className="inline-block max-w-full align-middle [contain:layout_style]"
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

export function InlineMathText({ text, className }: { text: string; className?: string }) {
  const tokens = useMemo(() => getCachedMathTokens(text), [text]);

  if (!tokens || tokens.length === 0) return null;
  if (tokens.length === 1 && tokens[0].type === 'text') {
    return <span className={className}>{tokens[0].content}</span>;
  }

  return (
    <span className={className}>
      {tokens.map((token, idx) => {
        if (token.type === 'math-inline') {
          return <MathRenderer key={idx} tex={token.content} />;
        }
        if (token.type === 'math-block') {
          return <MathRenderer key={idx} tex={token.content} displayMode />;
        }
        return <span key={idx}>{token.content}</span>;
      })}
    </span>
  );
}

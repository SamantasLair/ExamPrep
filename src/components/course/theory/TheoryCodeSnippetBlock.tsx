'use client';

import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Copy, Check } from 'lucide-react';
import type { TheoryCodeSnippetBlockProps } from './types';

export function TheoryCodeSnippetBlock({ code, language }: TheoryCodeSnippetBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="my-5 rounded-lg border border-border/80 bg-card text-card-foreground overflow-hidden font-mono text-sm shadow-xs">
      <div className="flex items-center justify-between px-3.5 py-1.5 bg-muted border-b border-border text-xs">
        <span className="text-muted-foreground font-semibold tracking-wider uppercase">{language || 'code'}</span>
        <Button
          variant="ghost"
          size="xs"
          onClick={handleCopy}
          className="text-muted-foreground hover:text-foreground hover:bg-muted/80 h-6 px-2 text-xs"
        >
          {copied ? (
            <>
              <Check className="size-3 mr-1 text-emerald-400" />
              <span>Tersalin</span>
            </>
          ) : (
            <>
              <Copy className="size-3 mr-1" />
              <span>Salin</span>
            </>
          )}
        </Button>
      </div>
      <pre className="p-4 overflow-x-auto leading-relaxed text-xs sm:text-sm">
        <code>{code}</code>
      </pre>
    </div>
  );
}

export const CodeSnippetBlock = TheoryCodeSnippetBlock;

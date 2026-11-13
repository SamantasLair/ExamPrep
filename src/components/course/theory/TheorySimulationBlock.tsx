'use client';

import React, { useState } from 'react';
import type { ContentBlock } from '@/lib/types';
import { AnimeSimulationEngine } from '../interactive/AnimeSimulationEngine';

export interface TheorySimulationBlockProps {
  block: ContentBlock;
}

export function TheorySimulationBlock({ block }: TheorySimulationBlockProps) {
  const data = block.simulationData;
  const simType = data?.simulationType || 'anime';
  const [isLoading, setIsLoading] = useState(true);

  if (simType === 'anime' || simType === 'interactive' || simType === 'math-motion') {
    const initialAngle = typeof data?.config?.initialAngle === 'number' ? data.config.initialAngle : undefined;
    return (
      <div className="my-6">
        <AnimeSimulationEngine
          title={data?.title}
          ariaDescription={data?.ariaDescription}
          config={data?.config}
          initialAngle={initialAngle}
        />
      </div>
    );
  }

  const rawUrl = data?.config?.url ?? data?.config?.src;
  const embedUrl = typeof rawUrl === 'string' ? rawUrl : (block.content?.startsWith('http') ? block.content : '');

  return (
    <figure className="my-6 rounded-xl border border-border bg-card p-4 shadow-xs overflow-hidden">
      {data?.title && (
        <figcaption className="text-sm font-semibold text-foreground mb-3">
          {data.title}
        </figcaption>
      )}
      <div className="relative w-full aspect-video rounded-lg overflow-hidden bg-muted/20 border border-border/60">
        {embedUrl && isLoading && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-muted/30 animate-pulse">
            <span className="text-xs text-muted-foreground font-medium">Memuat simulasi interaktif...</span>
          </div>
        )}
        {embedUrl ? (
          <iframe
            src={embedUrl}
            title={data?.title || 'Simulasi Interaktif'}
            aria-label={data?.ariaDescription || data?.title || 'Simulasi Interaktif'}
            sandbox="allow-scripts allow-same-origin allow-popups allow-forms"
            allow="fullscreen; autoplay"
            className="w-full h-full border-0"
            onLoad={() => setIsLoading(false)}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-4 text-xs text-muted-foreground">
            URL simulasi tidak ditemukan.
          </div>
        )}
      </div>
    </figure>
  );
}

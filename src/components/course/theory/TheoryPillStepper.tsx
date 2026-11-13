'use client';

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CoursePageStep } from '@/lib/types';

export interface TheoryPillStepperProps {
  steps: CoursePageStep[];
  activeIndex: number;
  visitedPages: Set<number>;
  onSelectPage: (index: number) => void;
  className?: string;
}

export function TheoryPillStepper({
  steps,
  activeIndex,
  visitedPages,
  onSelectPage,
  className,
}: TheoryPillStepperProps) {
  if (!steps || steps.length <= 1) return null;

  return (
    <nav
      aria-label="Navigasi Halaman Teori"
      className={cn(
        'w-full flex items-center gap-1.5 p-1.5 rounded-2xl bg-card border border-border/70 overflow-x-auto no-scrollbar shadow-2xs select-none',
        className
      )}
    >
      {steps.map((step, idx) => {
        const isActive = idx === activeIndex;
        const isVisited = visitedPages.has(idx);
        const titleText = step.pageTitle ? `Halaman ${idx + 1}: ${step.pageTitle}` : `Halaman ${idx + 1}`;

        return (
          <button
            key={idx}
            type="button"
            onClick={() => onSelectPage(idx)}
            aria-current={isActive ? 'step' : undefined}
            aria-label={titleText}
            title={titleText}
            className={cn(
              'group relative flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium transition-all duration-200 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
              isActive
                ? 'bg-primary text-primary-foreground font-semibold shadow-xs ring-2 ring-primary/40 ring-offset-1 ring-offset-background'
                : isVisited
                  ? 'bg-muted/70 hover:bg-muted text-foreground border border-border/80'
                  : 'bg-muted/30 hover:bg-muted/60 text-muted-foreground border border-transparent opacity-80'
            )}
          >
            {/* Step Number / Visited Checkmark */}
            <span
              className={cn(
                'flex items-center justify-center size-5 rounded-lg text-[11px] font-mono font-bold transition-transform group-hover:scale-105',
                isActive
                  ? 'bg-primary-foreground/20 text-primary-foreground'
                  : isVisited
                    ? 'bg-primary/10 text-primary'
                    : 'bg-muted text-muted-foreground'
              )}
            >
              {isVisited && !isActive ? (
                <Check className="size-3 stroke-[2.5]" aria-hidden="true" />
              ) : (
                <span>{idx + 1}</span>
              )}
            </span>

            {/* Step Title Badge */}
            {step.pageTitle && (
              <span className="max-w-[120px] sm:max-w-[160px] truncate text-left">
                {step.pageTitle}
              </span>
            )}

            {/* Active Pill Pulse Indicator */}
            {isActive && (
              <span
                className="size-1.5 rounded-full bg-primary-foreground animate-pulse"
                aria-hidden="true"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}

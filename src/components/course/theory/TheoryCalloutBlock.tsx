import React from 'react';
import { Info, Lightbulb, AlertTriangle, AlertCircle, ShieldAlert } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CalloutType, TheoryCalloutBlockProps } from './types';
import { renderFormattedInline } from './TheoryInlineFormatter';

export const CALLOUT_CONFIGS: Record<
  CalloutType,
  {
    border: string;
    bg: string;
    iconColor: string;
    titleColor: string;
    defaultTitle: string;
    icon: React.ComponentType<{ className?: string }>;
  }
> = {
  NOTE: {
    border: 'border-blue-500/40 dark:border-blue-500/50',
    bg: 'bg-blue-50/60 dark:bg-blue-950/20',
    iconColor: 'text-blue-600 dark:text-blue-400',
    titleColor: 'text-blue-950 dark:text-blue-200',
    defaultTitle: 'Catatan Penting',
    icon: Info,
  },
  TIP: {
    border: 'border-emerald-500/40 dark:border-emerald-500/50',
    bg: 'bg-emerald-50/60 dark:bg-emerald-950/20',
    iconColor: 'text-emerald-600 dark:text-emerald-400',
    titleColor: 'text-emerald-950 dark:text-emerald-200',
    defaultTitle: 'Tips Konseptual',
    icon: Lightbulb,
  },
  WARNING: {
    border: 'border-amber-500/40 dark:border-amber-500/50',
    bg: 'bg-amber-50/60 dark:bg-amber-950/20',
    iconColor: 'text-amber-600 dark:text-amber-400',
    titleColor: 'text-amber-950 dark:text-amber-200',
    defaultTitle: 'Peringatan',
    icon: AlertTriangle,
  },
  IMPORTANT: {
    border: 'border-purple-500/40 dark:border-purple-500/50',
    bg: 'bg-purple-50/60 dark:bg-purple-950/20',
    iconColor: 'text-purple-600 dark:text-purple-400',
    titleColor: 'text-purple-950 dark:text-purple-200',
    defaultTitle: 'Poin Kunci',
    icon: AlertCircle,
  },
  CAUTION: {
    border: 'border-red-500/40 dark:border-red-500/50',
    bg: 'bg-red-50/60 dark:bg-red-950/20',
    iconColor: 'text-red-600 dark:text-red-400',
    titleColor: 'text-red-950 dark:text-red-200',
    defaultTitle: 'Peringatan Bahaya',
    icon: ShieldAlert,
  },
};

export function TheoryCalloutBlock({
  type,
  title,
  content = '',
  children,
}: TheoryCalloutBlockProps) {
  const resolvedType = type && CALLOUT_CONFIGS[type] ? type : 'NOTE';
  const conf = CALLOUT_CONFIGS[resolvedType];
  const Icon = conf.icon;
  const displayTitle = title || conf.defaultTitle;

  return (
    <aside
      className={cn('my-5 rounded-lg border-l-4 p-4 transition-colors', conf.border, conf.bg)}
      role="note"
      aria-label={displayTitle}
    >
      <div className="flex items-start gap-2.5 mb-2">
        <Icon className={cn('size-4 mt-0.5 shrink-0', conf.iconColor)} />
        <h5 className={cn('font-semibold text-sm tracking-tight', conf.titleColor)}>
          {displayTitle}
        </h5>
      </div>
      <div className="text-sm text-foreground/90 pl-6 leading-relaxed">
        {children || (content ? renderFormattedInline(content) : null)}
      </div>
    </aside>
  );
}

export const CalloutBox = TheoryCalloutBlock;

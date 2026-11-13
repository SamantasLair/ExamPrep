import type { ContentBlock, CourseLearningSettings } from '@/lib/types';
import type { CalloutType } from '@/lib/courseParser';

export interface TheoryCanvasProps {
  courseId: string;
  materialId: string;
  userId?: string;
  title: string;
  markdownContent: string;
  estimatedMinutes?: number;
  initialCompleted?: boolean;
  settings?: CourseLearningSettings;
  onMarkCompleted?: (materialId: string, completed?: boolean) => void;
  onToggleCompletion?: (materialId: string, completed?: boolean) => void;
  className?: string;
}

export interface UseTheoryReadingTrackerProps {
  courseId: string;
  materialId: string;
  userId?: string;
  initialCompleted?: boolean;
  settings?: CourseLearningSettings;
  onMarkCompleted?: (materialId: string, completed?: boolean) => void;
  onToggleCompletion?: (materialId: string, completed?: boolean) => void;
}

export interface TheoryHeaderProps {
  title: string;
  readingTime: number;
  isCompleted: boolean;
  isReadyToComplete?: boolean;
  dwellMet?: boolean;
  scrollProgress?: number;
  dwellSeconds?: number;
  minScrollDepthPct?: number;
  isSubmitting?: boolean;
  onToggleCompleted?: () => void;
  className?: string;
}

export interface TheoryCalloutBlockProps {
  type?: CalloutType;
  title?: string;
  content?: string;
  blocks?: ContentBlock[];
  children?: React.ReactNode;
}

export interface TheoryCodeSnippetBlockProps {
  code: string;
  language?: string;
}

export interface TheoryMarkdownRendererProps {
  blocks: ContentBlock[];
}

export type { CalloutType };

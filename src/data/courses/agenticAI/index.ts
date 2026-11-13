import type { Course, CourseCategory } from '@/lib/types';
import { CHAPTER_1 } from './modules/chapter1';
import { CHAPTER_2 } from './modules/chapter2';
import { CHAPTER_3 } from './modules/chapter3';
import { CHAPTER_4 } from './modules/chapter4';
import { CHAPTER_5 } from './modules/chapter5';
import { CHAPTER_6 } from './modules/chapter6';
import { CHAPTER_7 } from './modules/chapter7';
import { CHAPTER_8 } from './modules/chapter8';
import { CHAPTER_9 } from './modules/chapter9';
import { CHAPTER_10 } from './modules/chapter10';

export const AGENTIC_AI_CATEGORIES: CourseCategory[] = [
  {
    id: 'cat-ai-core',
    course_id: 'course-agentic-ai-01',
    title: 'Kurikulum Utama: Prompt Engineering & Autonomous Agentic Systems',
    description: '10 Bab komprehensif menguasai Large Language Models, prompt enterprise, tool calling, memory architecture, multi-agent swarms, dan safety alignment.',
    order_index: 1,
    chapters: [
      CHAPTER_1,
      CHAPTER_2,
      CHAPTER_3,
      CHAPTER_4,
      CHAPTER_5,
      CHAPTER_6,
      CHAPTER_7,
      CHAPTER_8,
      CHAPTER_9,
      CHAPTER_10,
    ]
  }
];

export const AGENTIC_AI_COURSE: Course = {
  id: 'course-agentic-ai-01',
  slug: 'prompting-and-agentic-ai',
  title: 'Mastering Prompting & Agentic AI Systems',
  description: 'Kurikulum komprehensif 10 Bab adaptif untuk pengguna Sem: mendalami arsitektur transformer, rekayasa prompt 7-pilar, function calling, ReAct, RAG & Graph memory, ToT, multi-agent swarms, dan deployment produksi.',
  cover_url: '',
  level: 'KULIAH',
  tags: ['Prompt Engineering', 'Agentic AI', 'Multi-Agent', 'LLM', 'Autonomous Systems'],
  estimated_hours: 48,
  created_at: '2026-10-15T14:00:00.000Z',
  updated_at: '2026-10-15T14:50:00.000Z',
  categories: AGENTIC_AI_CATEGORIES,
};

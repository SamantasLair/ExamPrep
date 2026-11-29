import { parseMarkdown } from '@/lib/parser';
import type { Question, QuestionRow, ContentBlock } from '@/lib/types';

const parsedCache = new Map<string, { body: string; parsed: Question }>();

/**
 * Transforms a database QuestionRow into a full Question AST with memoized caching (O(1)).
 * Handles both raw Markdown format and legacy JSON-stringified ContentBlock[] bodies.
 */
export function parseQuestionFromRow(row: QuestionRow): Question {
  const cached = parsedCache.get(row.id);
  if (cached && cached.body === row.body) {
    return cached.parsed;
  }

  const raw = (row.body || '').trim();
  let result: Question;

  if (raw.startsWith('[') && raw.endsWith(']')) {
    try {
      const blocks = JSON.parse(raw);
      if (Array.isArray(blocks)) {
        result = {
          id: row.id,
          type: row.type || 'MCQ',
          body: blocks,
          labels: row.labels ? Object.values(row.labels).flat() : [],
          stimulus_id: row.stimulus_id ?? undefined,
          chain_index: row.chain_index ?? undefined,
        };
        parsedCache.set(row.id, { body: row.body, parsed: result });
        return result;
      }
    } catch {
      // Fallback to parseMarkdown below
    }
  }

  const parsed = parseMarkdown(raw);
  if (parsed.length > 0) {
    result = {
      ...parsed[0],
      id: row.id,
      type: row.type || parsed[0].type,
      stimulus_id: row.stimulus_id ?? parsed[0].stimulus_id,
      chain_index: row.chain_index ?? parsed[0].chain_index,
    };
  } else {
    result = {
      id: row.id,
      type: row.type || 'MCQ',
      body: [{ type: 'text', content: raw }],
      stimulus_id: row.stimulus_id ?? undefined,
      chain_index: row.chain_index ?? undefined,
    };
  }

  parsedCache.set(row.id, { body: row.body, parsed: result });
  return result;
}

/**
 * Extracts a clean string snippet from ContentBlock[] suitable for compact text previews.
 */
export function getPromptSnippet(blocks: ContentBlock[] = [], maxLen = 140): string {
  if (!Array.isArray(blocks)) return '';
  const texts: string[] = [];
  for (const b of blocks) {
    if (b.type === 'text') texts.push(b.content);
    else if (b.type === 'math-inline') texts.push(`$${b.content}$`);
    else if (b.type === 'math-block') texts.push(`$$${b.content}$$`);
  }
  const full = texts.join(' ').replace(/\s+/g, ' ').trim();
  if (full.length <= maxLen) return full;
  return full.slice(0, maxLen).trim() + '...';
}

/**
 * Resolves soft dopamine badge color tokens for difficulty ratings.
 */
export function getDifficultyColor(difficulty?: string): {
  bg: string;
  text: string;
  border: string;
} {
  const norm = (difficulty || '').toLowerCase().trim();
  if (norm === 'mudah' || norm === 'easy') {
    return {
      bg: 'bg-emerald-500/10 dark:bg-emerald-500/15',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-500/30',
    };
  }
  if (norm === 'sulit' || norm === 'hard' || norm === 'hodge') {
    return {
      bg: 'bg-rose-500/10 dark:bg-rose-500/15',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-500/30',
    };
  }
  // Default: Sedang / Medium
  return {
    bg: 'bg-amber-500/10 dark:bg-amber-500/15',
    text: 'text-amber-700 dark:text-amber-300',
    border: 'border-amber-500/30',
  };
}

import type { Question, ContentBlock } from './types';

export interface QuestionInputDTO {
  id?: string | number;
  type: 'MCQ' | 'ESSAY' | 'MULTI' | 'MATCHING' | 'FILL_BLANK';
  stem: string;
  options?: { key: string; text: string }[];
  correctAnswer?: string;
  discussion?: string;
  labels: {
    difficulty: string[];
    ageRange: string[];
    subject: string[];
  };
  stimulus_id?: string | null;
}

export function contentBlocksToString(blocks?: ContentBlock[]): string {
  if (!blocks || blocks.length === 0) return '';
  return blocks.map(block => {
    switch (block.type) {
      case 'text':
        return block.content;
      case 'math-inline':
        return `$${block.content}$`;
      case 'math-block':
        return `$$${block.content}$$`;
      case 'chart':
        return `[CHART:${block.chartType || 'BAR'}]\n${block.content}\n[/CHART]`;
      case 'diagram':
        return `[DIAGRAM:${block.diagramType || 'geometry'}]\n${block.content}\n[/DIAGRAM]`;
      case 'image':
        return `![image](${block.content})`;
      case 'code-block':
        return `\`\`\`${block.language || ''}\n${block.content}\n\`\`\``;
      case 'callout':
        return `> [!${block.calloutType || 'NOTE'}]\n> ${block.content}`;
      default:
        return (block as ContentBlock).content || '';
    }
  }).join('').trim();
}

export function serializeQuestionToMarkdown(dto: QuestionInputDTO, questionNumber: number = 1): string {
  const lines: string[] = [];
  const typeTag = dto.type === 'MCQ' ? 'PILGAN' : 'ESSAY';
  lines.push(`# Q${questionNumber} (${typeTag})`);

  if (dto.stem && dto.stem.trim()) {
    lines.push(dto.stem.trim());
  }

  if (dto.type === 'MCQ' && dto.options && dto.options.length > 0) {
    for (const opt of dto.options) {
      lines.push(`[[${opt.key}]] ${opt.text.trim()}`);
    }
  }

  if (dto.correctAnswer && dto.correctAnswer.trim()) {
    lines.push(`ANSWER: ${dto.correctAnswer.trim()}`);
  }

  if (dto.discussion && dto.discussion.trim()) {
    lines.push('DISCUSSION:');
    lines.push(dto.discussion.trim());
  }

  const allLabels: string[] = [
    ...(dto.labels?.subject || []),
    ...(dto.labels?.difficulty || []),
    ...(dto.labels?.ageRange || []),
  ].map(l => l.trim()).filter(Boolean);

  if (allLabels.length > 0) {
    lines.push(`LABELS: ${allLabels.join(', ')}`);
  }

  return lines.join('\n');
}

export function questionToDTO(q: Question, rawLabels?: Record<string, string[]>): QuestionInputDTO {
  const stem = contentBlocksToString(q.body);

  const options = q.type === 'MCQ' && q.options
    ? q.options.map(opt => ({
        key: opt.key,
        text: contentBlocksToString(opt.body),
      }))
    : undefined;

  const discussion = q.discussion ? contentBlocksToString(q.discussion) : undefined;

  const labels = {
    difficulty: rawLabels?.difficulty ? [...rawLabels.difficulty] : [],
    ageRange: rawLabels?.ageRange ? [...rawLabels.ageRange] : (rawLabels?.age ? [...rawLabels.age] : []),
    subject: rawLabels?.subject ? [...rawLabels.subject] : [],
  };

  if (q.labels && q.labels.length > 0 && labels.difficulty.length === 0 && labels.ageRange.length === 0 && labels.subject.length === 0) {
    for (const l of q.labels) {
      const lower = l.toLowerCase();
      if (['mudah', 'sedang', 'sulit', 'easy', 'medium', 'hard', 'hodge', 'osn'].includes(lower)) {
        labels.difficulty.push(l);
      } else if (['sd', 'smp', 'sma', 'utbk', 'umum', 'kelas'].some(k => lower.includes(k))) {
        labels.ageRange.push(l);
      } else {
        labels.subject.push(l);
      }
    }
  }

  return {
    id: q.id,
    type: q.type || 'MCQ',
    stem,
    options,
    correctAnswer: q.correctAnswer,
    discussion,
    labels,
    stimulus_id: q.stimulus_id ?? null,
  };
}

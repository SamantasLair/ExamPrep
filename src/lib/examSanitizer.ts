import type { Question, TestRow } from './types';

const QUESTION_HEADER_RE = /^#\s*Q(\d+)\s*\((PILGAN|MCQ|ESSAY|MULTI|MATCHING|FILL_BLANK)\)\s*$/i;
const OPTION_RE = /^\[\[([A-E])\]\]\s*(.*)/;
const ANSWER_RE = /^(?:Jawaban:\s*)?ANSWER:\s*.*$/i;
const DISCUSSION_RE = /^(?:Pembahasan:\s*)?DISCUSSION:\s*[\s\S]*$/i;
const TIPS_THEORY_RE = /^TIPS?_(?:THEORY|TEORI):\s*[\s\S]*$/i;
const TIPS_PRACTICE_RE = /^TIPS?_(?:PRACTICE|PRAKTIK):\s*[\s\S]*$/i;
const LABELS_RE = /^LABELS:\s*(.+)$/i;
const STIMULUS_START_RE = /^(?:#\s*)?STIMULUS(?::\s*(.+))?$/i;
const STIMULUS_END_RE = /^(?:#\s*)?(?:END_STIMULUS|ENDSTIMULUS)$/i;
const CLEAR_STIMULUS_RE = /^(?:#\s*)?CLEAR_STIMULUS$/i;

const CHART_START_RE = /\[CHART(?::(?:BAR|LINE|PIE))?\]/i;
const CHART_END_RE = /\[\/CHART\]/i;
const DIAGRAM_START_RE = /\[DIAGRAM(?::[a-zA-Z0-9_-]+)?\]/i;
const DIAGRAM_END_RE = /\[\/DIAGRAM\]/i;
const FENCE_RE = /^\s*(```|~~~)/;

function isDiscussionBoundary(line: string): boolean {
  return (
    QUESTION_HEADER_RE.test(line) ||
    STIMULUS_START_RE.test(line) ||
    STIMULUS_END_RE.test(line) ||
    CLEAR_STIMULUS_RE.test(line) ||
    TIPS_THEORY_RE.test(line) ||
    TIPS_PRACTICE_RE.test(line) ||
    LABELS_RE.test(line) ||
    OPTION_RE.test(line)
  );
}

/**
 * Strips `ANSWER:` lines and `DISCUSSION:` blocks from raw exam markdown
 * while preserving question headers, options, tips, stimulus blocks, labels,
 * fenced code blocks, and `[CHART]` / `[DIAGRAM]` blocks.
 */
export function stripAnswersFromMarkdown(rawMarkdown: string): string {
  if (!rawMarkdown) return rawMarkdown;

  const lines = rawMarkdown.split(/\r?\n/);
  const output: string[] = [];

  let inDiscussion = false;
  let inStimulus = false;
  let inChartBlock = false;
  let inDiagramBlock = false;
  let activeFence: string | null = null;

  for (const line of lines) {
    const fenceMatch = line.match(FENCE_RE);
    if (fenceMatch) {
      const marker = fenceMatch[1];
      if (activeFence === null) {
        activeFence = marker;
      } else if (activeFence === marker) {
        activeFence = null;
      }
      if (!inDiscussion) {
        output.push(line);
      }
      continue;
    }

    if (activeFence !== null) {
      if (!inDiscussion) {
        output.push(line);
      }
      continue;
    }

    if (inDiscussion) {
      if (isDiscussionBoundary(line)) {
        inDiscussion = false;
      } else {
        continue;
      }
    }

    if (STIMULUS_START_RE.test(line)) {
      inStimulus = true;
      output.push(line);
      continue;
    }

    if (inStimulus) {
      if (STIMULUS_END_RE.test(line)) {
        inStimulus = false;
      }
      output.push(line);
      continue;
    }

    const wasInProtectedBlock = inChartBlock || inDiagramBlock;
    if (CHART_START_RE.test(line)) inChartBlock = true;
    if (CHART_END_RE.test(line)) inChartBlock = false;
    if (DIAGRAM_START_RE.test(line)) inDiagramBlock = true;
    if (DIAGRAM_END_RE.test(line)) inDiagramBlock = false;

    if (wasInProtectedBlock || inChartBlock || inDiagramBlock) {
      output.push(line);
      continue;
    }

    if (ANSWER_RE.test(line)) {
      continue;
    }

    if (DISCUSSION_RE.test(line)) {
      inDiscussion = true;
      continue;
    }

    output.push(line);
  }

  return output.join('\n');
}

/**
 * Returns shallow copies of `Question` objects with `correctAnswer` and `discussion`
 * completely omitted as own properties.
 */
export function sanitizeQuestions(questions: Question[]): Question[] {
  return questions.map((question) => {
    const { correctAnswer: _correctAnswer, discussion: _discussion, ...rest } = question;
    void _correctAnswer;
    void _discussion;
    return rest;
  });
}

/**
 * Returns a copy of a `TestRow` with `correct_answers` omitted and `raw_markdown`
 * sanitized via `stripAnswersFromMarkdown`.
 */
export function sanitizeTestRow<T extends TestRow>(test: T): Omit<T, 'correct_answers'> {
  const copy = { ...test } as Record<string, unknown>;
  delete copy.correct_answers;
  if (typeof copy.raw_markdown === 'string') {
    copy.raw_markdown = stripAnswersFromMarkdown(copy.raw_markdown);
  }
  return copy as Omit<T, 'correct_answers'>;
}

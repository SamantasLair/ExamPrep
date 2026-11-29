import type { ContentBlock, SplitBlockPayload, SimulationBlockPayload, CoursePageStep } from './types';
import { parseInlineContent } from './parser';

export type CalloutType = 'NOTE' | 'TIP' | 'WARNING' | 'IMPORTANT' | 'CAUTION';

const CALLOUT_HEADER_RE = /^>\s*\[!(NOTE|TIP|WARNING|IMPORTANT|CAUTION)\](?:\s+(.*))?$/i;

function parseDirectiveAttributes(attrStr: string): Record<string, string> {
  const result: Record<string, string> = {};
  if (!attrStr || !attrStr.trim()) return result;

  const attrRe = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|((?:(?!\s+[a-zA-Z0-9_-]+\s*=)[^,\]])+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrStr)) !== null) {
    const key = match[1].toLowerCase();
    const val = (match[2] ?? match[3] ?? match[4] ?? '').trim();
    result[key] = val;
  }
  return result;
}

/**
 * Parses course/curriculum markdown into ContentBlock[] AST.
 * Handles:
 * - GitHub-style pedagogical callouts (> [!NOTE], > [!TIP], etc.)
 * - Split container directives (:::split[ratio=60:40] ... :::left ... :::right ... :::)
 * - Simulation / Interactive blocks (:::simulation[title=..., type=...] ... :::)
 * - KaTeX math ($...$, $$...$$), charts ([CHART]...[/CHART]), diagrams ([DIAGRAM]...[/DIAGRAM])
 */
export function parseCourseMarkdown(markdown: string): ContentBlock[] {
  if (!markdown || !markdown.trim()) return [];

  const lines = markdown.split(/\r?\n/);
  const blocks: ContentBlock[] = [];
  let rawBuffer: string[] = [];
  let inCallout = false;
  let currentCalloutType: CalloutType = 'NOTE';
  let currentCalloutTitle: string | undefined = undefined;
  let calloutBuffer: string[] = [];
  let inCodeFence = false;

  function flushRawBuffer() {
    if (rawBuffer.length === 0) return;
    const text = rawBuffer.join('\n');
    rawBuffer = [];
    const parsed = parseInlineContent(text);
    blocks.push(...parsed);
  }

  function flushCalloutBuffer() {
    if (!inCallout) return;
    const contentText = calloutBuffer.join('\n').trim();
    const calloutBlocks = parseInlineContent(contentText);
    blocks.push({
      type: 'callout',
      content: contentText,
      calloutType: currentCalloutType,
      calloutTitle: currentCalloutTitle || undefined,
      calloutBlocks,
    });
    inCallout = false;
    currentCalloutTitle = undefined;
    calloutBuffer = [];
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // Check code fence to avoid interpreting callouts or directives inside code blocks
    if (line.trim().startsWith('```')) {
      inCodeFence = !inCodeFence;
      if (inCallout) {
        calloutBuffer.push(line.replace(/^>\s?/, ''));
        continue;
      }
      rawBuffer.push(line);
      continue;
    }

    if (inCodeFence) {
      if (inCallout) {
        calloutBuffer.push(line.replace(/^>\s?/, ''));
      } else {
        rawBuffer.push(line);
      }
      continue;
    }

    // Callout detection
    const calloutMatch = line.match(CALLOUT_HEADER_RE);
    if (calloutMatch) {
      flushRawBuffer();
      if (inCallout) flushCalloutBuffer();

      inCallout = true;
      currentCalloutType = calloutMatch[1].toUpperCase() as CalloutType;
      currentCalloutTitle = calloutMatch[2]?.trim() || undefined;
      continue;
    }

    if (inCallout) {
      if (line.startsWith('>')) {
        calloutBuffer.push(line.replace(/^>\s?/, ''));
      } else if (line.trim() === '') {
        let nextLineContinues = false;
        for (let j = i + 1; j < lines.length; j++) {
          const ahead = lines[j];
          if (ahead.trim() === '') continue;
          if (ahead.startsWith('>')) {
            nextLineContinues = true;
          }
          break;
        }
        if (nextLineContinues) {
          calloutBuffer.push('');
        } else {
          flushCalloutBuffer();
          rawBuffer.push(line);
        }
      } else {
        flushCalloutBuffer();
        rawBuffer.push(line);
      }
      continue;
    }

    // Container directive detection (:::split, :::simulation, :::interactive)
    const containerMatch = line.match(/^:::(split|simulation|interactive)(?:\[(.*?)\])?\s*$/i);
    if (containerMatch) {
      flushRawBuffer();
      const directiveName = containerMatch[1].toLowerCase();
      const attrStr = containerMatch[2] || '';
      const attrs = parseDirectiveAttributes(attrStr);

      let depth = 1;
      let j = i + 1;
      const bodyLines: string[] = [];
      let closed = false;
      let innerCodeFence = false;

      while (j < lines.length) {
        const curLine = lines[j];
        const trimmed = curLine.trim();

        if (trimmed.startsWith('```')) {
          innerCodeFence = !innerCodeFence;
        }

        if (!innerCodeFence) {
          if (/^:::(?:split|simulation|interactive)/i.test(trimmed)) {
            depth++;
          } else if (trimmed === ':::') {
            // Check if this ::: is closing a :::left before :::right in container-style split
            let isSectionDividerCloser = false;
            if (directiveName === 'split' && depth === 1) {
              for (let k = j + 1; k < lines.length; k++) {
                const ahead = lines[k].trim();
                if (!ahead) continue;
                if (/^:::right\s*$/i.test(ahead)) {
                  isSectionDividerCloser = true;
                }
                break;
              }
            }

            if (!isSectionDividerCloser) {
              depth--;
              if (depth === 0) {
                closed = true;
                j++;
                break;
              }
            }
          }
        }

        bodyLines.push(curLine);
        j++;
      }

      i = closed ? j - 1 : lines.length - 1;

      if (directiveName === 'split') {
        const rawRatio = attrs.ratio;
        const validRatios = ['50:50', '60:40', '40:60', '70:30'] as const;
        const ratio = (rawRatio && (validRatios as readonly string[]).includes(rawRatio))
          ? (rawRatio as SplitBlockPayload['ratio'])
          : '50:50';

        const leftLines: string[] = [];
        const rightLines: string[] = [];
        let currentSection: 'pre' | 'left' | 'right' = 'pre';
        let innerDepth = 0;
        let inInnerFence = false;

        for (const bLine of bodyLines) {
          const trimmed = bLine.trim();
          if (trimmed.startsWith('```')) {
            inInnerFence = !inInnerFence;
          }

          if (!inInnerFence) {
            if (/^:::(?:split|simulation|interactive)/i.test(trimmed)) {
              innerDepth++;
            } else if (trimmed === ':::') {
              if (innerDepth > 0) {
                innerDepth--;
              } else {
                // When innerDepth === 0, a lone ::: is closing :::left or :::right in container-style split
                continue;
              }
            } else if (innerDepth === 0) {
              if (/^:::left\s*$/i.test(trimmed)) {
                currentSection = 'left';
                continue;
              }
              if (/^:::right\s*$/i.test(trimmed)) {
                currentSection = 'right';
                continue;
              }
            }
          }

          if (currentSection === 'right') {
            rightLines.push(bLine);
          } else {
            leftLines.push(bLine);
          }
        }

        const leftMarkdown = leftLines.join('\n').trim();
        const rightMarkdown = rightLines.join('\n').trim();

        const leftBlocks = leftMarkdown ? parseCourseMarkdown(leftMarkdown) : [];
        const rightBlocks = rightMarkdown ? parseCourseMarkdown(rightMarkdown) : [];

        blocks.push({
          type: 'split',
          content: bodyLines.join('\n'),
          splitData: {
            leftBlocks,
            rightBlocks,
            ratio,
          },
        });
      } else {
        const rawType = (attrs.type || attrs.simulationtype || '').toLowerCase();
        const validSimulationTypes = ['anime', 'phet', 'geogebra', 'desmos', 'interactive', 'custom', 'math-motion'] as const;
        let simulationType: SimulationBlockPayload['simulationType'] = 'custom';
        if ((validSimulationTypes as readonly string[]).includes(rawType)) {
          simulationType = rawType as SimulationBlockPayload['simulationType'];
        } else if (directiveName === 'interactive') {
          simulationType = 'interactive';
        }

        const title = attrs.title || undefined;
        const ariaDescription = attrs.ariadescription || attrs.aria || attrs.description || undefined;

        let config: Record<string, unknown> | undefined = undefined;
        const rawBody = bodyLines.join('\n').trim();

        if (rawBody) {
          if (rawBody.startsWith('{') && rawBody.endsWith('}')) {
            try {
              config = JSON.parse(rawBody);
            } catch (err) {
              console.warn('[courseParser] Invalid JSON simulation config, falling back to KV parser:', err);
            }
          }
          if (!config) {
            const parsedKV: Record<string, unknown> = {};
            let hasKV = false;
            for (const bLine of bodyLines) {
              const kvMatch = bLine.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
              if (kvMatch) {
                hasKV = true;
                const k = kvMatch[1].trim();
                const v = kvMatch[2].trim();
                if (v === 'true') parsedKV[k] = true;
                else if (v === 'false') parsedKV[k] = false;
                else if (!isNaN(Number(v)) && v !== '') parsedKV[k] = Number(v);
                else parsedKV[k] = v.replace(/^['"]|['"]$/g, '');
              }
            }
            if (hasKV) {
              config = parsedKV;
            }
          }
        }

        const nonConfigKeys = new Set(['type', 'simulationtype', 'title', 'ariadescription', 'aria', 'description']);
        const extraAttrKeys = Object.keys(attrs).filter(k => !nonConfigKeys.has(k));
        if (extraAttrKeys.length > 0) {
          config = config || {};
          for (const k of extraAttrKeys) {
            if (config[k] === undefined) {
              const v = attrs[k];
              if (v === 'true') config[k] = true;
              else if (v === 'false') config[k] = false;
              else if (!isNaN(Number(v)) && v !== '') config[k] = Number(v);
              else config[k] = v;
            }
          }
        }

        if (simulationType === 'math-motion' && rawBody) {
          config = { ...(config || {}), dsl: rawBody };
        }

        blocks.push({
          type: 'simulation',
          content: rawBody,
          simulationData: {
            simulationType,
            title,
            config,
            ariaDescription,
          },
        });
      }

      continue;
    }

    rawBuffer.push(line);
  }

  if (inCallout) flushCalloutBuffer();
  flushRawBuffer();

  return blocks;
}

/**
 * Calculates estimated reading duration in minutes based on ~200 words/minute.
 * Minimum is 1 minute for non-empty content.
 * Strips container directives and simulation configs so technical parameters aren't counted.
 */
export function extractReadingTimeMinutes(markdown: string): number {
  if (!markdown || !markdown.trim()) return 0;
  const cleanText = markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/:::(?:simulation|interactive)[\s\S]*?(?::::|$)/gi, ' ')
    .replace(/:::[a-zA-Z0-9_-]*(?:\[.*?\])?/gi, ' ')
    .replace(/:::/g, ' ')
    .replace(/---page(?::[^\r\n]+)?---/gi, ' ')
    .replace(/\[\/?(?:CHART|DIAGRAM)[^\]]*\]/gi, ' ')
    .replace(/!\[.*?\]\(.*?\)/g, ' ')
    .replace(/[#*`_~>\[\]()$-]/g, ' ')
    .trim();

  const words = cleanText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  if (wordCount === 0) return 0;

  return Math.max(1, Math.ceil(wordCount / 200));
}

/**
 * Partitions course markdown by the page delimiter (---page--- or ---page: Title---).
 * Delimiter regex: /(?:^|\n)\s*---page(?::\s*([^\r\n]+))?---\s*(?:\n|$)/gi
 * Returns an array of CoursePageStep items with parsed blocks and estimated reading time.
 */
export function parseSteppedCourseMarkdown(content: string): CoursePageStep[] {
  const PAGE_DELIMITER_CHECK = /(?:^|\n)\s*(?:---page(?::\s*([^\r\n]+?))?---|<!--\s*(?:step|page)(?::\s*([^\r\n]+?))?\s*-->)\s*(?:\n|$)/i;

  if (!content || !PAGE_DELIMITER_CHECK.test(content)) {
    return [
      {
        pageIndex: 0,
        pageTitle: undefined,
        rawMarkdown: content || '',
        blocks: parseCourseMarkdown(content || ''),
        estimatedMinutes: extractReadingTimeMinutes(content || ''),
      },
    ];
  }

  const codeFenceRanges: Array<[number, number]> = [];
  const fenceRegex = /```[\s\S]*?(?:```|$)/g;
  let fMatch: RegExpExecArray | null;
  while ((fMatch = fenceRegex.exec(content)) !== null) {
    codeFenceRanges.push([fMatch.index, fenceRegex.lastIndex]);
  }

  const isInsideFence = (idx: number) => codeFenceRanges.some(([s, e]) => idx >= s && idx < e);

  const re = /(?:^|\n)\s*(?:---page\s*(?::\s*([^\r\n]+?))?\s*---|<!--\s*(?:step|page)\s*(?::\s*([^\r\n]+?))?\s*-->)\s*(?:\n|$)/gim;
  interface MatchedDelimiter {
    index: number;
    endIndex: number;
    title?: string;
  }

  const matches: MatchedDelimiter[] = [];
  let m: RegExpExecArray | null;
  while ((m = re.exec(content)) !== null) {
    if (isInsideFence(m.index)) continue;
    matches.push({
      index: m.index,
      endIndex: re.lastIndex,
      title: (m[1] || m[2])?.trim() || undefined,
    });
  }

  if (matches.length === 0) {
    return [
      {
        pageIndex: 0,
        pageTitle: undefined,
        rawMarkdown: content || '',
        blocks: parseCourseMarkdown(content || ''),
        estimatedMinutes: extractReadingTimeMinutes(content || ''),
      },
    ];
  }

  interface RawStep {
    pageTitle?: string;
    rawMarkdown: string;
  }

  const rawSteps: RawStep[] = [];

  const preamble = content.slice(0, matches[0].index).trim();
  if (preamble.length > 0) {
    rawSteps.push({
      pageTitle: undefined,
      rawMarkdown: preamble,
    });
  }

  for (let i = 0; i < matches.length; i++) {
    const cur = matches[i];
    const nextStart = i + 1 < matches.length ? matches[i + 1].index : content.length;
    const stepMarkdown = content.slice(cur.endIndex, nextStart).trim();
    rawSteps.push({
      pageTitle: cur.title,
      rawMarkdown: stepMarkdown,
    });
  }

  return rawSteps.map((step, idx) => ({
    pageIndex: idx,
    pageTitle: step.pageTitle,
    rawMarkdown: step.rawMarkdown,
    blocks: parseCourseMarkdown(step.rawMarkdown),
    estimatedMinutes: extractReadingTimeMinutes(step.rawMarkdown),
  }));
}

/**
 * Formats a pedagogical callout block into Markdown following standard format.
 * Adheres to STRICT_ZERO_EMOJI_DOCTRINE (clean textual markers without emoji).
 */
export function formatCourseCallout(type: string, title: string, text: string): string {
  const normType = type.toUpperCase().trim() as CalloutType;
  const validTypes: CalloutType[] = ['NOTE', 'TIP', 'WARNING', 'IMPORTANT', 'CAUTION'];
  const resolvedType = validTypes.includes(normType) ? normType : 'NOTE';

  const header = title && title.trim()
    ? `> [!${resolvedType}] ${title.trim()}`
    : `> [!${resolvedType}]`;

  const bodyLines = text
    .split(/\r?\n/)
    .map(line => `> ${line}`)
    .join('\n');

  return `${header}\n${bodyLines}`;
}

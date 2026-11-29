import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { Question } from '@/lib/types';
import { QuestionRenderer } from '@/components/exam/QuestionRenderer';

function createMcqQuestion(overrides: Partial<Question> = {}): Question {
  return {
    id: 101,
    type: 'MCQ',
    body: [{ type: 'text', content: 'Berapakah hasil dari 2 + 2?' }],
    options: [
      { key: 'A', body: [{ type: 'text', content: '3' }] },
      { key: 'B', body: [{ type: 'text', content: '4' }] },
      { key: 'C', body: [{ type: 'text', content: '5' }] },
    ],
    ...overrides,
  };
}

function findElementsByProp(
  node: React.ReactNode,
  predicate: (el: React.ReactElement<Record<string, unknown>>) => boolean
): React.ReactElement<Record<string, unknown>>[] {
  const results: React.ReactElement<Record<string, unknown>>[] = [];

  function walk(current: React.ReactNode): void {
    if (current === null || current === undefined || typeof current === 'boolean' || typeof current === 'string' || typeof current === 'number') {
      return;
    }
    if (Array.isArray(current)) {
      for (const child of current) walk(child);
      return;
    }
    if (React.isValidElement(current)) {
      const el = current as React.ReactElement<Record<string, unknown>>;
      if (predicate(el)) {
        results.push(el);
      }
      if (el.props && 'children' in el.props) {
        walk(el.props.children as React.ReactNode);
      }
    }
  }

  walk(node);
  return results;
}

describe('QuestionRenderer Audit Suite', () => {
  it('renders neutral styling and never wrong-answer red when correctAnswer is undefined even with showCorrectAnswer=true and feedbackMode="graded"', () => {
    const question = createMcqQuestion({ correctAnswer: undefined });

    const markup = renderToStaticMarkup(
      React.createElement(QuestionRenderer, {
        question,
        answer: 'A',
        showCorrectAnswer: true,
        feedbackMode: 'graded',
      })
    );

    expect(markup).toContain('border-foreground/30');
    expect(markup).toContain('bg-muted/40');
    expect(markup).toContain('Jawaban: A');

    expect(markup).not.toContain('border-rose-500');
    expect(markup).not.toContain('bg-rose-500/10');
    expect(markup).not.toContain('bg-rose-600');
    expect(markup).not.toContain('text-rose-600');
    expect(markup).not.toContain('lucide-circle-x');
    expect(markup).not.toContain('Salah');
    expect(markup).not.toContain('Benar');
  });

  it('numbers multiple tips of the same type (#1, #2) and keeps single tip of a type unnumbered', () => {
    const multiTipQuestion = createMcqQuestion({
      tips: [
        { type: 'THEORY', content: [{ type: 'text', content: 'Teori 1' }] },
        { type: 'THEORY', content: [{ type: 'text', content: 'Teori 2' }] },
        { type: 'PRACTICE', content: [{ type: 'text', content: 'Praktik 1' }] },
        { type: 'PRACTICE', content: [{ type: 'text', content: 'Praktik 2' }] },
      ],
    });

    const multiMarkup = renderToStaticMarkup(
      React.createElement(QuestionRenderer, {
        question: multiTipQuestion,
      })
    );

    expect(multiMarkup).toContain('Buka Tip Teori #1');
    expect(multiMarkup).toContain('Buka Tip Teori #2');
    expect(multiMarkup).toContain('Buka Tip Praktik #1');
    expect(multiMarkup).toContain('Buka Tip Praktik #2');

    const singleTipQuestion = createMcqQuestion({
      tips: [
        { type: 'THEORY', content: [{ type: 'text', content: 'Satu Teori' }] },
        { type: 'PRACTICE', content: [{ type: 'text', content: 'Satu Praktik' }] },
      ],
    });

    const singleMarkup = renderToStaticMarkup(
      React.createElement(QuestionRenderer, {
        question: singleTipQuestion,
      })
    );

    expect(singleMarkup).toContain('Buka Tip Teori');
    expect(singleMarkup).toContain('Buka Tip Praktik');
    expect(singleMarkup).not.toContain('Buka Tip Teori #1');
    expect(singleMarkup).not.toContain('Buka Tip Praktik #1');
  });

  it('invokes onAnswer(question.id, opt.key) when option role="button" receives Enter or Space keydown', () => {
    const question = createMcqQuestion({ id: 42 });
    const onAnswer = vi.fn();

    const markup = renderToStaticMarkup(
      React.createElement(QuestionRenderer, {
        question,
        onAnswer,
      })
    );
    expect(markup).toContain('role="button"');
    expect(markup).toContain('tabindex="0"');

    const renderFn = (
      QuestionRenderer as unknown as {
        type: (props: React.ComponentProps<typeof QuestionRenderer>) => React.ReactElement;
      }
    ).type;

    const tree = renderFn({ question, onAnswer });
    const optionButtons = findElementsByProp(tree, (el) => el.props.role === 'button');
    expect(optionButtons).toHaveLength(3);

    const enterPreventDefault = vi.fn();
    const onKeyDownA = optionButtons[0].props.onKeyDown as (e: { key: string; preventDefault: () => void }) => void;
    onKeyDownA({ key: 'Enter', preventDefault: enterPreventDefault });
    expect(enterPreventDefault).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(42, 'A');

    const spacePreventDefault = vi.fn();
    const onKeyDownB = optionButtons[1].props.onKeyDown as (e: { key: string; preventDefault: () => void }) => void;
    onKeyDownB({ key: ' ', preventDefault: spacePreventDefault });
    expect(spacePreventDefault).toHaveBeenCalledTimes(1);
    expect(onAnswer).toHaveBeenCalledWith(42, 'B');
    expect(onAnswer).toHaveBeenCalledTimes(2);
  });
});

import { describe, it, expect } from 'vitest';
import { parseMathMotionDSL, evaluateExpr } from '@/lib/mathMotionParser';
import { parseCourseMarkdown } from '@/lib/courseParser';
import { parseMarkdown } from '@/lib/parser';
import { drawMathMotionDSLFrame } from '@/components/course/interactive/mathMotionDrawer';

describe('Lean Math Motion DSL - Parser & Evaluator', () => {
  it('correctly evaluates trigonometric and arithmetic expressions in degrees', () => {
    expect(evaluateExpr('cos(0)', 0)).toBeCloseTo(1, 4);
    expect(evaluateExpr('cos(90)', 90)).toBeCloseTo(0, 4);
    expect(evaluateExpr('sin(90)', 90)).toBeCloseTo(1, 4);
    expect(evaluateExpr('-sin(90)', 90)).toBeCloseTo(-1, 4);
    expect(evaluateExpr('2 * cos(0) + 3', 0)).toBeCloseTo(5, 4);
    expect(evaluateExpr('sqrt(16)', 0)).toBeCloseTo(4, 4);
  });

  it('parses complete declarative Math Motion DSL into structured AST', () => {
    const dsl = `
      canvas: 2D, scale=60, center=(0,0), grid=true
      time: t = 0..360, duration=4s, loop=true
      matrix R(t) = [[cos(t), -sin(t)], [sin(t), cos(t)]]
      plot polygon = [[0,0], [1,0], [1,1], [0,1]], transform=R, fill="rgba(59,130,246,0.18)", stroke="#3b82f6"
      plot arc = radius=0.45, from=0, to=t, color="#f59e0b"
      plot vector u = [cos(t), sin(t)], color="#ef4444", label="i'"
      plot vector v = [-sin(t), cos(t)], color="#10b981", label="j'"
      display matrix: R, title="R(θ)"
    `;

    const ast = parseMathMotionDSL(dsl);

    expect(ast.canvas.dim).toBe('2D');
    expect(ast.canvas.scale).toBe(60);
    expect(ast.canvas.grid).toBe(true);
    expect(ast.time.variable).toBe('t');
    expect(ast.time.min).toBe(0);
    expect(ast.time.max).toBe(360);
    expect(ast.time.durationMs).toBe(4000);
    expect(ast.time.loop).toBe(true);

    expect(ast.matrices['R']).toBeDefined();
    expect(ast.matrices['R'][0]).toEqual(['cos(t)', '-sin(t)']);
    expect(ast.matrices['R'][1]).toEqual(['sin(t)', 'cos(t)']);

    expect(ast.elements).toHaveLength(4);
    expect(ast.elements[0].type).toBe('polygon');
    expect(ast.elements[1].type).toBe('arc');
    expect(ast.elements[2].type).toBe('vector');
    expect(ast.elements[3].type).toBe('vector');

    expect(ast.displayMatrix).toEqual({
      matrixName: 'R',
      title: 'R(θ)',
    });
  });

  it('parses :::simulation[type=math-motion] directive in course markdown', () => {
    const md = `
# Bab Transformasi
:::simulation[title="Rotasi Matriks", type=math-motion]
canvas: 2D, scale=60
time: t = 0..360
matrix R(t) = [[cos(t), -sin(t)], [sin(t), cos(t)]]
plot vector u = [cos(t), sin(t)]
display matrix: R
:::
    `;

    const blocks = parseCourseMarkdown(md);
    const simBlock = blocks.find((b) => b.type === 'simulation');

    expect(simBlock).toBeDefined();
    expect(simBlock?.simulationData?.simulationType).toBe('math-motion');
    expect(simBlock?.simulationData?.title).toBe('Rotasi Matriks');
    expect(simBlock?.simulationData?.config?.dsl).toContain('matrix R(t)');
  });

  it('parses ```math-motion code fence in smart parser', () => {
    const md = `
# Q1 (PILGAN)
Bagaimana transformasi matriks rotasi berikut?
\`\`\`math-motion
canvas: 2D, scale=65
time: t = 0..360
plot vector u = [cos(t), sin(t)]
\`\`\`
[[A]] Opsi A
[[B]] Opsi B
ANSWER: A
    `;

    const questions = parseMarkdown(md);
    expect(questions).toHaveLength(1);
    const simBlock = questions[0].body.find((b) => b.type === 'simulation');
    expect(simBlock).toBeDefined();
    expect(simBlock?.simulationData?.simulationType).toBe('math-motion');
    expect(simBlock?.simulationData?.config?.dsl).toContain('plot vector u');
  });

  it('renders a frame using drawMathMotionDSLFrame without throwing errors', () => {
    const dsl = `
      canvas: 2D, scale=60, center=(0,0), grid=true
      time: t = 0..360, duration=5s, loop=true
      matrix R(t) = [[cos(t), -sin(t)], [sin(t), cos(t)]]
      plot polygon = [[0,0], [1,0], [1,1], [0,1]], transform=R
      plot arc = radius=0.45, from=0, to=t
      plot vector u = [cos(t), sin(t)], color="#ef4444"
      display matrix: R, title="R(θ)"
    `;
    const ast = parseMathMotionDSL(dsl);

    const mockCtx = {
      save: () => {},
      restore: () => {},
      scale: () => {},
      clearRect: () => {},
      beginPath: () => {},
      rect: () => {},
      clip: () => {},
      moveTo: () => {},
      lineTo: () => {},
      stroke: () => {},
      fill: () => {},
      closePath: () => {},
      arc: () => {},
      roundRect: () => {},
      fillText: () => {},
      strokeStyle: '',
      fillStyle: '',
      lineWidth: 1,
      font: '',
    } as unknown as CanvasRenderingContext2D;

    expect(() => {
      drawMathMotionDSLFrame(mockCtx, 400, 260, 1, ast, 45);
      drawMathMotionDSLFrame(mockCtx, 400, 260, 1, ast, 90);
    }).not.toThrow();
  });
});

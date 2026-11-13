export interface MathMotionAST {
  canvas: { dim: '2D'; scale: number; center: [number, number]; grid: boolean };
  time: { variable: string; min: number; max: number; durationMs: number; loop: boolean };
  matrices: Record<string, string[][]>;
  elements: MathMotionElement[];
  displayMatrix?: { matrixName: string; title?: string };
}

export type MathMotionElement =
  | { type: 'vector'; id?: string; expr: [string, string]; color?: string; label?: string }
  | { type: 'point'; id?: string; expr: [string, string]; color?: string; label?: string }
  | { type: 'polygon'; points: [number, number][]; transformMatrix?: string; fill?: string; stroke?: string }
  | { type: 'circle'; center: [string, string]; radius: number; stroke?: string; fill?: string }
  | { type: 'arc'; radius: number; from: string; to: string; color?: string };

export function evaluateExpr(expr: string, t: number, deg = true): number {
  const s = expr.replace(/\s+/g, '').toLowerCase().replace(/\bpi\b/g, `${Math.PI}`).replace(/\bt\b/g, `(${t})`);
  let pos = 0;
  const peek = () => s[pos] || '';
  const get = () => s[pos++] || '';

  function parseExpression(): number {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = get();
      const r = parseTerm();
      val = op === '+' ? val + r : val - r;
    }
    return val;
  }

  function parseTerm(): number {
    let val = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = get();
      const r = parseFactor();
      val = op === '*' ? val * r : (r === 0 ? 0 : val / r);
    }
    return val;
  }

  function parseFactor(): number {
    if (peek() === '-') { get(); return -parseFactor(); }
    if (peek() === '+') { get(); return parseFactor(); }
    if (peek() === '(') {
      get();
      const v = parseExpression();
      if (peek() === ')') get();
      return v;
    }
    const fnMatch = s.slice(pos).match(/^(cos|sin|tan|sqrt|abs)\(/);
    if (fnMatch) {
      const fn = fnMatch[1];
      pos += fn.length + 1;
      const arg = parseExpression();
      if (peek() === ')') get();
      const rad = deg ? (arg * Math.PI) / 180 : arg;
      if (fn === 'cos') return Math.cos(rad);
      if (fn === 'sin') return Math.sin(rad);
      if (fn === 'tan') return Math.tan(rad);
      if (fn === 'sqrt') return Math.sqrt(Math.max(0, arg));
      if (fn === 'abs') return Math.abs(arg);
    }
    const numMatch = s.slice(pos).match(/^(\d+(\.\d+)?)/);
    if (numMatch) {
      pos += numMatch[0].length;
      return parseFloat(numMatch[0]);
    }
    return 0;
  }

  try { return parseExpression(); } catch { return 0; }
}

export function parseMathMotionDSL(dsl: string): MathMotionAST {
  const ast: MathMotionAST = {
    canvas: { dim: '2D', scale: 60, center: [0, 0], grid: true },
    time: { variable: 't', min: 0, max: 360, durationMs: 5000, loop: true },
    matrices: {},
    elements: [],
  };
  if (!dsl?.trim()) return ast;

  for (const raw of dsl.split(/\r?\n/)) {
    const l = raw.trim();
    if (!l || l.startsWith('#') || l.startsWith('//')) continue;
    if (l.startsWith('canvas:')) {
      const s = l.match(/scale\s*=\s*(\d+)/i);
      if (s) ast.canvas.scale = parseInt(s[1], 10);
      const g = l.match(/grid\s*=\s*(true|false)/i);
      if (g) ast.canvas.grid = g[1].toLowerCase() === 'true';
      const c = l.match(/center\s*=\s*\(\s*(-?\d+)\s*,\s*(-?\d+)\s*\)/i);
      if (c) ast.canvas.center = [parseInt(c[1], 10), parseInt(c[2], 10)];
    } else if (l.startsWith('time:')) {
      const tm = l.match(/time:\s*([a-zA-Z_]\w*)\s*=\s*(-?\d+)\s*\.\.\s*(-?\d+)/i);
      if (tm) { ast.time.variable = tm[1]; ast.time.min = parseInt(tm[2], 10); ast.time.max = parseInt(tm[3], 10); }
      const dm = l.match(/duration\s*=\s*(\d+(?:\.\d+)?)(s|ms)?/i);
      if (dm) ast.time.durationMs = dm[2] === 'ms' ? parseFloat(dm[1]) : parseFloat(dm[1]) * 1000;
      const lm = l.match(/loop\s*=\s*(true|false)/i);
      if (lm) ast.time.loop = lm[1].toLowerCase() === 'true';
    } else if (l.startsWith('matrix')) {
      const mm = l.match(/matrix\s+([A-Za-z0-9_]+)(?:\([a-zA-Z_]\w*\))?\s*=\s*(\[\[.*\]\])/i);
      if (mm) {
        try {
          const p = JSON.parse(mm[2].replace(/'/g, '"'));
          if (Array.isArray(p)) ast.matrices[mm[1]] = p.map(r => r.map(String));
        } catch {
          const rawRows = mm[2].slice(2, -2).split(/\],\s*\[/);
          ast.matrices[mm[1]] = rawRows.map(r => r.split(',').map(c => c.trim().replace(/^['"]|['"]$/g, '')));
        }
      }
    } else if (l.includes('plot vector')) {
      const vm = l.match(/plot\s+vector\s+([A-Za-z0-9_']+)?\s*=\s*\[\s*([^,]+)\s*,\s*([^\]]+)\s*\]/i);
      if (vm) {
        const id = vm[1];
        const color = l.match(/color\s*=\s*["']([^"']+)["']/i)?.[1];
        const label = l.match(/label\s*=\s*["']([^"']+)["']/i)?.[1] || id;
        ast.elements.push({ type: 'vector', id, expr: [vm[2].trim(), vm[3].trim()], color, label });
      }
    } else if (l.includes('plot polygon')) {
      const pm = l.match(/plot\s+polygon\s*=\s*(\[\[[\s\S]*?\]\])/i);
      if (pm) {
        const trans = l.match(/transform\s*=\s*([A-Za-z0-9_]+)/i)?.[1];
        const fill = l.match(/fill\s*=\s*["']([^"']+)["']/i)?.[1];
        const stroke = l.match(/stroke\s*=\s*["']([^"']+)["']/i)?.[1];
        try {
          const rawPts = JSON.parse(pm[1]);
          if (Array.isArray(rawPts)) ast.elements.push({ type: 'polygon', points: rawPts, transformMatrix: trans, fill, stroke });
        } catch {}
      }
    } else if (l.includes('plot arc')) {
      const am = l.match(/plot\s+arc\s*=\s*radius\s*=\s*(\d+(?:\.\d+)?)/i);
      if (am) {
        const from = l.match(/from\s*=\s*([^,\s]+)/i)?.[1] || '0';
        const to = l.match(/to\s*=\s*([^,\s]+)/i)?.[1] || 't';
        const color = l.match(/color\s*=\s*["']([^"']+)["']/i)?.[1];
        ast.elements.push({ type: 'arc', radius: parseFloat(am[1]), from, to, color });
      }
    } else if (l.startsWith('display matrix:')) {
      const dm = l.match(/display\s+matrix\s*:\s*([A-Za-z0-9_]+)/i);
      if (dm) ast.displayMatrix = { matrixName: dm[1], title: l.match(/title\s*=\s*["']([^"']+)["']/i)?.[1] };
    }
  }
  return ast;
}

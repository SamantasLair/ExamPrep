import type { MathMotionAST } from '@/lib/mathMotionParser';
import { evaluateExpr } from '@/lib/mathMotionParser';

function drawArrowHead(ctx: CanvasRenderingContext2D, fromX: number, fromY: number, toX: number, toY: number, color: string) {
  const angle = Math.atan2(toY - fromY, toX - fromX);
  const headLen = 8;
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(toX, toY);
  ctx.lineTo(toX - headLen * Math.cos(angle - Math.PI / 6), toY - headLen * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(toX - headLen * Math.cos(angle + Math.PI / 6), toY - headLen * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function drawMathMotionDSLFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  ast: MathMotionAST,
  t: number
) {
  ctx.save();
  if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  else ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  ctx.beginPath();
  ctx.rect(0, 0, w, h);
  ctx.clip();

  const scale = Math.min(Math.max(ast.canvas.scale, 35), 90);
  const cx = Math.round(w / 2) + ast.canvas.center[0] * scale;
  const cy = Math.round(h / 2) - ast.canvas.center[1] * scale;
  const toX = (x: number) => cx + x * scale;
  const toY = (y: number) => cy - y * scale;

  if (ast.canvas.grid) {
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.2)';
    ctx.lineWidth = 1;
    for (let x = -4; x <= 4; x++) {
      ctx.beginPath();
      ctx.moveTo(toX(x), 0);
      ctx.lineTo(toX(x), h);
      ctx.stroke();
    }
    for (let y = -3; y <= 3; y++) {
      ctx.beginPath();
      ctx.moveTo(0, toY(y));
      ctx.lineTo(w, toY(y));
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy); ctx.lineTo(w, cy);
    ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
    ctx.stroke();
  }

  const evalMatrices: Record<string, number[][]> = {};
  for (const [name, rows] of Object.entries(ast.matrices)) {
    evalMatrices[name] = rows.map(r => r.map(c => evaluateExpr(c, t)));
  }

  for (const el of ast.elements) {
    if (el.type === 'arc') {
      const fromVal = (evaluateExpr(el.from, t) * Math.PI) / 180;
      const toVal = (evaluateExpr(el.to, t) * Math.PI) / 180;
      ctx.beginPath();
      ctx.arc(cx, cy, el.radius * scale, -toVal, -fromVal, false);
      ctx.strokeStyle = el.color || '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (el.type === 'polygon') {
      const m = el.transformMatrix ? evalMatrices[el.transformMatrix] : undefined;
      ctx.beginPath();
      el.points.forEach(([px, py], idx) => {
        const tx = m ? m[0][0] * px + m[0][1] * py : px;
        const ty = m ? m[1][0] * px + m[1][1] * py : py;
        if (idx === 0) ctx.moveTo(toX(tx), toY(ty));
        else ctx.lineTo(toX(tx), toY(ty));
      });
      ctx.closePath();
      ctx.fillStyle = el.fill || 'rgba(59, 130, 246, 0.18)';
      ctx.fill();
      ctx.strokeStyle = el.stroke || '#3b82f6';
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (el.type === 'vector') {
      const vx = evaluateExpr(el.expr[0], t);
      const vy = evaluateExpr(el.expr[1], t);
      const sx = toX(vx);
      const sy = toY(vy);
      const col = el.color || '#ef4444';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(sx, sy);
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      drawArrowHead(ctx, cx, cy, sx, sy, col);
      if (el.label) {
        ctx.fillStyle = col;
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.fillText(el.label, sx + 6, sy - 6);
      }
    }
  }

  if (ast.displayMatrix && evalMatrices[ast.displayMatrix.matrixName]) {
    const mat = evalMatrices[ast.displayMatrix.matrixName];
    const mx = 14;
    const my = 14;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') ctx.roundRect(mx, my, 126, 68, 6);
    else ctx.rect(mx, my, 126, 68);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(ast.displayMatrix.title || ast.displayMatrix.matrixName, mx + 8, my + 14);
    ctx.font = 'bold 11px monospace';
    ctx.fillStyle = '#38bdf8';
    const r0 = `${mat[0][0].toFixed(2).padStart(5)}  ${mat[0][1].toFixed(2).padStart(5)}`;
    const r1 = `${mat[1][0].toFixed(2).padStart(5)}  ${mat[1][1].toFixed(2).padStart(5)}`;
    ctx.fillText(`[ ${r0} ]`, mx + 8, my + 34);
    ctx.fillText(`[ ${r1} ]`, mx + 8, my + 52);
  }

  ctx.restore();
}

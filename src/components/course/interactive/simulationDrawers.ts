// Canvas drawing routines for AnimeSimulationEngine

export function draw3DVectorProjection(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  currAngle: number
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);
  const cx = w / 2;
  const cy = h / 2 + 15;
  const rad = (currAngle * Math.PI) / 180;

  const drawAxis = (xEnd: number, yEnd: number, label: string, color: string) => {
    ctx.beginPath();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.5;
    ctx.moveTo(cx, cy);
    ctx.lineTo(xEnd, yEnd);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.font = '10px monospace';
    ctx.fillText(label, xEnd + (xEnd > cx ? 4 : -12), yEnd + (yEnd > cy ? 10 : -4));
  };
  drawAxis(cx - 75, cy + 42, 'X', 'rgba(239, 68, 68, 0.7)');
  drawAxis(cx + 75, cy + 42, 'Y', 'rgba(34, 197, 94, 0.7)');
  drawAxis(cx, cy - 85, 'Z', 'rgba(59, 130, 246, 0.7)');

  const r = 60;
  const vx = r * Math.cos(rad);
  const vy = r * Math.sin(rad);
  const vz = 45;
  const px = cx + (vy - vx) * Math.cos(Math.PI / 6);
  const py = cy + (vx + vy) * Math.sin(Math.PI / 6) - vz;
  const gx = cx + (vy - vx) * Math.cos(Math.PI / 6);
  const gy = cy + (vx + vy) * Math.sin(Math.PI / 6);

  ctx.beginPath();
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
  ctx.setLineDash([3, 3]);
  ctx.moveTo(cx, cy);
  ctx.lineTo(gx, gy);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 2.5;
  ctx.moveTo(cx, cy);
  ctx.lineTo(px, py);
  ctx.stroke();
  ctx.beginPath();
  ctx.fillStyle = '#818cf8';
  ctx.arc(px, py, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.fillStyle = '#64748b';
  ctx.arc(cx, cy, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawMatrixRotation2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  dpr: number,
  currAngle: number
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.scale(dpr, dpr);
  ctx.clearRect(0, 0, w, h);

  // Left viewport for visual grid & vectors, right viewport for live matrix values
  const cx = 135;
  const cy = h / 2;
  const rad = (currAngle * Math.PI) / 180;
  const cosV = Math.cos(rad);
  const sinV = Math.sin(rad);

  // Safe radius clamping: never exceed 70px from center
  const scale = 65;

  // Background subtle grid
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
  ctx.lineWidth = 1;
  for (let d = -scale; d <= scale; d += scale / 2) {
    ctx.beginPath(); ctx.moveTo(cx + d, cy - scale - 15); ctx.lineTo(cx + d, cy + scale + 15); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - scale - 15, cy + d); ctx.lineTo(cx + scale + 15, cy + d); ctx.stroke();
  }

  // Original Coordinate Axes
  ctx.beginPath(); ctx.strokeStyle = 'rgba(148, 163, 184, 0.5)'; ctx.lineWidth = 1.5;
  ctx.moveTo(cx - scale - 15, cy); ctx.lineTo(cx + scale + 15, cy);
  ctx.moveTo(cx, cy + scale + 15); ctx.lineTo(cx, cy - scale - 15);
  ctx.stroke();

  // Rotated Parallelogram (Unit Square transformed by R(theta))
  const uX = cosV * scale;
  const uY = -sinV * scale; // Canvas Y goes downward
  const vX = -sinV * scale;
  const vY = -cosV * scale;

  ctx.beginPath();
  ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + uX, cy + uY);
  ctx.lineTo(cx + uX + vX, cy + uY + vY);
  ctx.lineTo(cx + vX, cy + vY);
  ctx.closePath();
  ctx.fill();

  // Vector u (transformed i-hat) - Red
  ctx.beginPath(); ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 2.5;
  ctx.moveTo(cx, cy); ctx.lineTo(cx + uX, cy + uY); ctx.stroke();
  ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(cx + uX, cy + uY, 4, 0, Math.PI * 2); ctx.fill();

  // Vector v (transformed j-hat) - Green
  ctx.beginPath(); ctx.strokeStyle = '#10b981'; ctx.lineWidth = 2.5;
  ctx.moveTo(cx, cy); ctx.lineTo(cx + vX, cy + vY); ctx.stroke();
  ctx.fillStyle = '#10b981'; ctx.beginPath(); ctx.arc(cx + vX, cy + vY, 4, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#64748b'; ctx.beginPath(); ctx.arc(cx, cy, 3, 0, Math.PI * 2); ctx.fill();

  const mx = 275;
  const my = cy - 42;

  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText('Matriks R(θ):', mx - 10, my - 8);

  ctx.strokeStyle = '#6366f1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(mx + 6, my); ctx.lineTo(mx, my); ctx.lineTo(mx, my + 64); ctx.lineTo(mx + 6, my + 64);
  ctx.stroke();

  const rx = mx + 105;
  ctx.beginPath();
  ctx.moveTo(rx - 6, my); ctx.lineTo(rx, my); ctx.lineTo(rx, my + 64); ctx.lineTo(rx - 6, my + 64);
  ctx.stroke();

  ctx.font = '12px monospace';
  const cStr = (cosV >= 0 ? ' ' : '') + cosV.toFixed(2);
  const msStr = (-sinV >= 0 ? ' ' : '') + (-sinV).toFixed(2);
  const sStr = (sinV >= 0 ? ' ' : '') + sinV.toFixed(2);
  const cStr2 = (cosV >= 0 ? ' ' : '') + cosV.toFixed(2);

  ctx.fillStyle = '#ef4444';
  ctx.fillText(cStr, mx + 8, my + 24);
  ctx.fillStyle = '#10b981';
  ctx.fillText(msStr, mx + 58, my + 24);

  ctx.fillStyle = '#ef4444';
  ctx.fillText(sStr, mx + 8, my + 50);
  ctx.fillStyle = '#10b981';
  ctx.fillText(cStr2, mx + 58, my + 50);

  ctx.font = '11px sans-serif';
  ctx.fillStyle = '#94a3b8';
  ctx.fillText(`θ = ${Math.round(currAngle)}°`, mx + 15, my + 82);

  ctx.restore();
}

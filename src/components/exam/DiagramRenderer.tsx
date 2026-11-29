'use client';

import { useEffect, useRef, useState } from 'react';
import type { ContentBlock } from '@/lib/types';

interface DiagramRendererProps {
  block: ContentBlock;
}

export function DiagramRenderer({ block }: DiagramRendererProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const boardRef = useRef<unknown>(null);
  const [renderError, setRenderError] = useState<string | null>(null);

  useEffect(() => {
    if (!containerRef.current || !block.diagramConfig) return;
    let JXG: typeof import('jsxgraph');
    let mounted = true;
    setRenderError(null);

    (async () => {
      try {
        JXG = (await import('jsxgraph')).default ?? await import('jsxgraph');
        // Inject JSXGraph CSS once
        if (!document.getElementById('jsxgraph-css')) {
          const link = document.createElement('link');
          link.id = 'jsxgraph-css';
          link.rel = 'stylesheet';
          link.href = 'https://cdn.jsdelivr.net/npm/jsxgraph/distrib/jsxgraph.css';
          document.head.appendChild(link);
        }
        if (!mounted || !containerRef.current) return;

        // Cleanup previous board
        if (boardRef.current) {
          try { JXG.JSXGraph.freeBoard(boardRef.current as never); } catch { /* noop */ }
        }
        containerRef.current.innerHTML = '';

        const cfg = block.diagramConfig!;
        const boardId = `jxg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
        containerRef.current.id = boardId;

        const type = (cfg.type as string) ?? block.diagramType ?? 'functionPlot';

        if (type === 'geometry' || type === 'functionPlot') {
          const board = JXG.JSXGraph.initBoard(boardId, {
            boundingbox: (cfg.boundingBox as [number, number, number, number]) ?? [
              (cfg.xMin as number) ?? -10,
              (cfg.yMax as number) ?? 10,
              (cfg.xMax as number) ?? 10,
              (cfg.yMin as number) ?? -10,
            ] as [number, number, number, number],
            axis: cfg.axis !== undefined ? !!cfg.axis : true,
            grid: cfg.grid !== undefined ? !!cfg.grid : true,
            keepaspectratio: true,
            showNavigation: false,
            showCopyright: false,
          });
          boardRef.current = board;

          const registry: Record<string, unknown> = {};

          // Handle legacy functionPlot 'fn' at root
          if (type === 'functionPlot' && cfg.fn) {
            const fns = Array.isArray(cfg.fn) ? (cfg.fn as string[]) : [cfg.fn as string];
            fns.forEach((fnStr, idx) => {
              try {
                const fnEvaluated = new Function('x', `return ${fnStr}`) as (x: number) => number;
                registry[`root_fn_${idx}`] = (board as unknown as { create: (...args: unknown[]) => unknown }).create('functiongraph', [fnEvaluated], { strokeWidth: 2 });
              } catch (err) {
                if (mounted) setRenderError((err as Error).message || 'Rumus fungsi tidak valid');
              }
            });
          }

          const elements = (cfg.elements as Array<Record<string, unknown>>) ?? [];
          for (const el of elements) {
            const name = (el.name as string) || `el_${Math.random().toString(36).slice(2, 5)}`;
            const props: Record<string, unknown> = {
              name: el.name as string,
              strokeWidth: (el.strokeWidth as number) ?? 2,
              strokeColor: (el.strokeColor as string) ?? '#0072b2',
              dash: (el.dash as number) ?? 0,
              fillColor: (el.fillColor as string) ?? 'none',
              fillOpacity: (el.fillOpacity as number) ?? 0,
              ...((el.props as Record<string, unknown>) || {}),
            };

            const boardAny = board as unknown as { create: (...args: unknown[]) => unknown };
            try {
              if (el.type === 'point') {
                registry[name] = boardAny.create('point', el.coords as number[], {
                  ...props,
                  ...(el.withLabel !== undefined ? { withLabel: Boolean(el.withLabel) } : {}),
                  size: (el.size as number) ?? 3,
                });
              } else if (el.type === 'line' && registry[el.p1 as string] && registry[el.p2 as string]) {
                registry[name] = board.create('line', [registry[el.p1 as string], registry[el.p2 as string]], {
                  straightFirst: false,
                  straightLast: false,
                  ...props,
                });
              } else if (el.type === 'functionGraph') {
                const fn = new Function('x', `return ${el.fn as string}`) as (x: number) => number;
                registry[name] = (board as unknown as { create: (...args: unknown[]) => unknown }).create('functiongraph', [fn], props);
              } else if (el.type === 'integral' && el.range) {
                const c1 = registry[el.curve1 as string] || el.curve1 || 0;
                const c2 = registry[el.curve2 as string] || el.curve2 || 0;
                registry[name] = board.create('integral', [el.range as [number, number], c1, c2], props);
              } else if (el.type === 'circle' && registry[el.center as string]) {
                registry[name] = board.create('circle', [registry[el.center as string], el.radius as number], props);
              } else if (el.type === 'polygon' && Array.isArray(el.vertices)) {
                const polygonPoints = (el.vertices as string[])
                  .map((vName) => registry[vName])
                  .filter(Boolean);
                if (polygonPoints.length > 0) {
                  registry[name] = board.create('polygon', polygonPoints, {
                    ...props,
                    fillOpacity: props.fillOpacity === 0 ? 0.1 : props.fillOpacity,
                    borders: {
                      strokeWidth: props.strokeWidth,
                      dash: props.dash,
                      strokeColor: props.strokeColor,
                    },
                  });
                }
              } else if (el.type === 'sector' && registry[el.p1 as string] && registry[el.p2 as string] && registry[el.p3 as string]) {
                registry[name] = board.create('sector', [registry[el.p1 as string], registry[el.p2 as string], registry[el.p3 as string]], props);
              } else if (el.type === 'angle' && registry[el.p1 as string] && registry[el.p2 as string] && registry[el.p3 as string]) {
                registry[name] = board.create('angle', [registry[el.p1 as string], registry[el.p2 as string], registry[el.p3 as string]], {
                  ...props,
                  radius: (el.radius as number) ?? 1,
                });
              } else if (el.type === 'text' && el.coords) {
                registry[name] = board.create('text', [...(el.coords as number[]), el.text as string], {
                  fontSize: (el.fontSize as number) ?? 14,
                  color: (el.color as string) ?? props.strokeColor,
                  ...props,
                });
              }
            } catch (err) {
              if (mounted) setRenderError((err as Error).message || 'Gagal merender elemen geometri');
            }
          }
        } else if (type === '3d') {
          const board = JXG.JSXGraph.initBoard(boardId, {
            boundingbox: [-8, 8, 8, -8],
            axis: false,
            showNavigation: false,
            showCopyright: false,
          });
          boardRef.current = board;
          const xRange = (cfg.xRange as number[]) ?? [-3, 3];
          const yRange = (cfg.yRange as number[]) ?? [-3, 3];
          const zRange = (cfg.zRange as number[]) ?? [-3, 3];

          const view = (board as unknown as { create?: (...args: unknown[]) => { create: (...args: unknown[]) => unknown } }).create
            ? (board as unknown as { create: (...args: unknown[]) => { create: (...args: unknown[]) => unknown } }).create('view3d', [
                [-6, -3],
                [8, 8],
                [xRange, yRange, zRange],
              ], {
                xPlaneRear: { visible: false },
                yPlaneRear: { visible: false },
                zPlaneRear: { visible: true, fillOpacity: 0.08 },
                xAxis: { strokeColor: '#94a3b8' },
                yAxis: { strokeColor: '#94a3b8' },
                zAxis: { strokeColor: '#94a3b8' },
              })
            : null;

          if (view) {
            // If 3D elements (points, lines, vectors) exist
            if (Array.isArray(cfg.elements) && cfg.elements.length > 0) {
              const registry3d: Record<string, unknown> = {};

              for (const el of cfg.elements as Array<Record<string, unknown>>) {
                const props = { ...el };
                delete props.type;
                delete props.coords;
                delete props.name;

                try {
                  if (el.type === 'point') {
                    const name = (el.name as string) || 'P';
                    const rawCoords = (el.coords as number[]) || [0, 0, 0];
                    const coords3d = rawCoords.length === 3 ? rawCoords : [rawCoords[0], rawCoords[1], 0];
                    const pt = view.create('point3d', coords3d, {
                      name,
                      size: (el.size as number) ?? 4,
                      strokeColor: (el.strokeColor as string) ?? '#2563eb',
                      fillColor: (el.fillColor as string) ?? (el.strokeColor as string) ?? '#2563eb',
                      withLabel: true,
                      ...props,
                    });
                    registry3d[name] = pt;

                    // Create floor projection for points with altitude z !== 0
                    if (coords3d[2] !== 0 && (coords3d[0] !== 0 || coords3d[1] !== 0)) {
                      try {
                        const floorPt = view.create('point3d', [coords3d[0], coords3d[1], 0], {
                          visible: false,
                        });
                        view.create('line3d', [floorPt, pt], {
                          straightFirst: false,
                          straightLast: false,
                          strokeColor: '#94a3b8',
                          strokeWidth: 1.2,
                          dash: 2,
                        });
                      } catch {
                        // Ignore projection error
                      }
                    }
                  } else if (el.type === 'line') {
                    const p1Name = el.p1 as string;
                    const p2Name = el.p2 as string;
                    const p1 = registry3d[p1Name];
                    const p2 = registry3d[p2Name];
                    if (p1 && p2) {
                      const isArrow = el.isArrow === true || el.arrow === true;
                      view.create('line3d', [p1, p2], {
                        straightFirst: false,
                        straightLast: false,
                        strokeColor: (el.strokeColor as string) ?? '#2563eb',
                        strokeWidth: (el.strokeWidth as number) ?? 2,
                        lastArrow: isArrow,
                        ...props,
                      });
                    }
                  }
                } catch (err) {
                  if (mounted) setRenderError((err as Error).message || 'Gagal merender elemen 3D');
                }
              }
            }

            // If 3D analytical function is defined
            if (cfg.fn) {
              try {
                const fnStr = cfg.fn as string;
                const fn3d = new Function('x', 'y', `return ${fnStr}`) as (x: number, y: number) => number;
                view.create(
                  'functiongraph3d',
                  [fn3d, xRange, yRange],
                  { strokeWidth: 0.5, stepsU: 40, stepsV: 40 }
                );
              } catch (err) {
                if (mounted) setRenderError((err as Error).message || 'Rumus fungsi 3D tidak valid');
              }
            }
          }
        }
      } catch (err) {
        if (mounted) setRenderError((err as Error).message || 'Gagal menginisialisasi diagram');
      }
    })();

    return () => {
      mounted = false;
      if (boardRef.current) {
        import('jsxgraph').then((mod) => {
          const J = mod.default ?? mod;
          try { J.JSXGraph.freeBoard(boardRef.current as never); } catch { /* noop */ }
          boardRef.current = null;
        });
      }
    };
  }, [block.diagramConfig, block.diagramType]);

  if (!block.diagramConfig) {
    return <p className="text-sm text-destructive">Konfigurasi diagram tidak ditemukan.</p>;
  }

  const cfg = block.diagramConfig;
  const type = (cfg.type as string) ?? block.diagramType ?? 'functionPlot';
  const aspectRatio = (cfg.aspectRatio as number) || (type === 'geometry' ? 1 : type === '3d' ? 16 / 10 : 4 / 3);

  return (
    <div className="relative w-full overflow-hidden rounded-lg my-3 [contain:layout_paint]">
      <div 
        ref={containerRef} 
        className="w-full min-h-[280px] sm:min-h-[340px] mx-auto bg-white [contain:layout_paint]" 
        style={{ aspectRatio: `${aspectRatio}` }} 
      />
      {renderError && (
        <div className="p-2 text-xs text-amber-600 bg-amber-500/10 rounded-lg border border-amber-500/20 my-2">
          Diagram sedang diproses / sintaks belum lengkap: {renderError}
        </div>
      )}
      {type === '3d' && (
        <div className="absolute bottom-2 right-2 px-2.5 py-1 rounded bg-card/90 text-foreground border border-border/60 text-[11px] font-medium backdrop-blur-xs select-none pointer-events-none flex items-center gap-1.5 shadow-xs print:hidden">
          <span>Tahan & geser untuk rotasi 3D</span>
        </div>
      )}
    </div>
  );
}

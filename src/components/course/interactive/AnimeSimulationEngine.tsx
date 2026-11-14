'use client';

import React, { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { animate } from 'animejs';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { draw3DVectorProjection, drawMatrixRotation2D } from './simulationDrawers';
import { parseMathMotionDSL } from '@/lib/mathMotionParser';
import { drawMathMotionDSLFrame } from './mathMotionDrawer';

export interface AnimeSimulationEngineProps {
  title?: string;
  initialAngle?: number;
  ariaDescription?: string;
  config?: Record<string, unknown>;
}

function isReducedMotion(): boolean {
  const mm = typeof window !== 'undefined' ? window.matchMedia : (typeof matchMedia !== 'undefined' ? matchMedia : undefined);
  return !!mm?.('(prefers-reduced-motion: reduce)')?.matches;
}

export function AnimeSimulationEngine({
  title = 'Simulasi Proyeksi Vektor 3D',
  initialAngle = 45,
  ariaDescription,
  config
}: AnimeSimulationEngineProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sliderRef = useRef<HTMLInputElement | null>(null);
  const labelRef = useRef<HTMLLabelElement | null>(null);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const targetRef = useRef<{ angle: number }>({ angle: initialAngle });
  const isMountedRef = useRef(true);
  const wasPlayingRef = useRef(false);
  const [angle, setAngle] = useState(initialAngle);
  const [isPlaying, setIsPlaying] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(isReducedMotion);

  const dslString = typeof config?.dsl === 'string' ? config.dsl : null;
  const dslAst = useMemo(() => dslString ? parseMathMotionDSL(dslString) : null, [dslString]);
  const minVal = dslAst?.time.min ?? 0;
  const maxVal = dslAst?.time.max ?? 360;
  const valSpan = maxVal - minVal;
  const duration = dslAst?.time.durationMs ?? 5000;
  const isMatrixMode = !dslAst && (config?.preset === 'matrix' || config?.type === 'matrix' || title.toLowerCase().includes('matriks'));

  const renderFrame = useCallback((currAngle: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const w = canvas.clientWidth || 400;
    const h = canvas.clientHeight || 260;
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    if (dslAst) drawMathMotionDSLFrame(ctx, w, h, dpr, dslAst, currAngle);
    else if (isMatrixMode) drawMatrixRotation2D(ctx, w, h, dpr, currAngle);
    else draw3DVectorProjection(ctx, w, h, dpr, currAngle);
  }, [dslAst, isMatrixMode]);

  const stopAnimation = useCallback(() => {
    if (animRef.current) {
      if (typeof animRef.current.cancel === 'function') animRef.current.cancel();
      else if (typeof animRef.current.pause === 'function') animRef.current.pause();
      animRef.current = null;
    }
    setIsPlaying(false);
    wasPlayingRef.current = false;
    const raw = targetRef.current.angle - minVal;
    const norm = minVal + (((raw % valSpan) + valSpan) % (valSpan || 1));
    targetRef.current.angle = norm;
    setAngle(Math.round(norm));
  }, [minVal, valSpan]);

  const startAnimation = useCallback(() => {
    stopAnimation();
    wasPlayingRef.current = true;
    animRef.current = animate(targetRef.current, {
      angle: [targetRef.current.angle, targetRef.current.angle + valSpan],
      duration,
      loop: true,
      ease: 'linear',
      onUpdate: () => {
        if (!isMountedRef.current) return;
        const raw = targetRef.current.angle - minVal;
        const norm = minVal + (((raw % valSpan) + valSpan) % (valSpan || 1));
        const next = Math.round(norm);
        if (sliderRef.current) sliderRef.current.value = String(next);
        if (labelRef.current) labelRef.current.textContent = `${next}${maxVal === 360 ? '°' : ''}`;
        renderFrame(next);
      }
    });
    setIsPlaying(true);
  }, [duration, maxVal, minVal, renderFrame, stopAnimation, valSpan]);

  const handleSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    stopAnimation();
    targetRef.current.angle = val;
    setAngle(val);
    if (labelRef.current) labelRef.current.textContent = `${val}${maxVal === 360 ? '°' : ''}`;
    renderFrame(val);
  };

  const handleReset = () => {
    stopAnimation();
    targetRef.current.angle = initialAngle;
    setAngle(initialAngle);
    if (sliderRef.current) sliderRef.current.value = String(initialAngle);
    if (labelRef.current) labelRef.current.textContent = `${initialAngle}${maxVal === 360 ? '°' : ''}`;
    renderFrame(initialAngle);
  };

  useEffect(() => {
    isMountedRef.current = true;
    const mm = typeof window !== 'undefined' ? window.matchMedia?.('(prefers-reduced-motion: reduce)') : undefined;
    const handleMotion = (e: MediaQueryListEvent | MediaQueryList) => setReducedMotion(e.matches);
    mm?.addEventListener?.('change', handleMotion);

    const handleVisibility = () => {
      if (document.hidden) {
        if (isPlaying) { if (typeof animRef.current?.pause === 'function') animRef.current.pause(); }
      } else if (wasPlayingRef.current) {
        startAnimation();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const resizeObserver = typeof ResizeObserver !== 'undefined' && canvasRef.current
      ? new ResizeObserver(() => { if (isMountedRef.current) renderFrame(targetRef.current.angle); }) : null;
    if (canvasRef.current && resizeObserver) resizeObserver.observe(canvasRef.current);

    const observer = typeof IntersectionObserver !== 'undefined' && containerRef.current
      ? new IntersectionObserver((entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) { if (isPlaying && typeof animRef.current?.pause === 'function') animRef.current.pause(); }
            else if (wasPlayingRef.current) startAnimation();
          });
        }, { rootMargin: '100px' }) : null;
    if (containerRef.current && observer) observer.observe(containerRef.current);

    renderFrame(targetRef.current.angle);
    if (!isReducedMotion() && config?.autoplay !== false) {
      queueMicrotask(() => {
        if (isMountedRef.current) startAnimation();
      });
    }

    return () => {
      isMountedRef.current = false;
      mm?.removeEventListener?.('change', handleMotion);
      document.removeEventListener('visibilitychange', handleVisibility);
      resizeObserver?.disconnect();
      observer?.disconnect();
      if (animRef.current) {
        if (typeof animRef.current.cancel === 'function') animRef.current.cancel();
        if (typeof animRef.current.pause === 'function') animRef.current.pause();
        animRef.current = null;
      }
    };
  }, [config?.autoplay, initialAngle, isPlaying, renderFrame, startAnimation]);

  return (
    <div ref={containerRef} role="region" aria-label={title} className="rounded-xl border border-border bg-card p-4 shadow-xs [content-visibility:auto] [contain-intrinsic-size:auto_320px]">
      <div className="flex items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full transition-colors ${isPlaying ? 'bg-emerald-500' : 'bg-muted-foreground/30'}`} aria-hidden="true" />
          <h4 className="text-sm font-semibold text-foreground tracking-tight">{title}</h4>
        </div>
        {reducedMotion && (
          <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            Mode Statis (Aksesibilitas)
          </span>
        )}
      </div>
      <div className="relative w-full aspect-[400/260] bg-muted/15 rounded-lg border border-border/50 overflow-hidden flex items-center justify-center">
        <canvas ref={canvasRef} className="w-full h-full block">
          <p>{ariaDescription || `${title}: Simulasi visual interaktif dengan parameter sudut ${Math.round(angle)} derajat.`}</p>
        </canvas>
      </div>
      <div className="sr-only" aria-live="polite">
        {ariaDescription || `${title}: ${isPlaying ? 'Sedang berputar' : `Dijeda pada sudut ${Math.round(angle)} derajat`}.`}
      </div>
      <div className="mt-3 flex items-center gap-3 pt-2 border-t border-border/60">
        <button type="button" onClick={isPlaying ? stopAnimation : startAnimation} aria-label={isPlaying ? 'Jeda Simulasi' : 'Putar Simulasi'} className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-primary/10 hover:bg-primary/20 text-primary transition-colors focus-visible:ring-2 focus-visible:ring-primary">
          {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
        </button>
        <button type="button" onClick={handleReset} aria-label="Reset Parameter" className="p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg bg-muted hover:bg-muted/80 text-muted-foreground transition-colors focus-visible:ring-2 focus-visible:ring-primary">
          <RotateCcw className="w-4 h-4" />
        </button>
        <div className="flex-1 flex items-center gap-2">
          <label ref={labelRef} htmlFor="angle-slider" className="text-xs font-mono text-muted-foreground min-w-[36px]">{Math.round(angle)}{maxVal === 360 ? '°' : ''}</label>
          <input ref={sliderRef} id="angle-slider" type="range" min={minVal} max={maxVal} defaultValue={angle} onChange={handleSliderChange} aria-label="Penggeser Sudut Rotasi" aria-valuetext={`${Math.round(angle)}${maxVal === 360 ? ' derajat' : ''}`} className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer accent-primary" />
        </div>
      </div>
    </div>
  );
}

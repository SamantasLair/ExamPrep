'use client';

import { useEffect, useState, useRef, useCallback } from 'react';
import { db, getCourseProgressLocal, enqueueCourseDelta, type CourseProgressRecord } from '@/lib/db';
import type { UseTheoryReadingTrackerProps } from './types';

function getScrollParent(el: HTMLElement | null): HTMLElement | null {
  let p = el?.parentElement || null;
  while (p && p !== document.body) {
    const o = window.getComputedStyle(p).overflowY;
    if (o === 'auto' || o === 'scroll') return p;
    p = p.parentElement;
  }
  return null;
}

export function useTheoryReadingTracker({
  courseId,
  materialId,
  userId = 'guest',
  initialCompleted = false,
  settings,
  onMarkCompleted,
  onToggleCompletion,
}: UseTheoryReadingTrackerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [isCompleted, setIsCompleted] = useState(initialCompleted);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [dwellMet, setDwellMet] = useState(false);

  const dwellSeconds = settings?.readDwellSeconds ?? 12;
  const minScrollDepthPct = settings?.minScrollDepthPct ?? 80;

  useEffect(() => {
    setIsCompleted(initialCompleted);
  }, [initialCompleted]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const local = await getCourseProgressLocal(courseId, userId);
        if (active && local) setIsCompleted(local.completedMaterials.includes(materialId));
      } catch (err) {
        console.warn('[useTheoryReadingTracker] Failed loading local completion state:', err);
      }
    })();
    return () => { active = false; };
  }, [courseId, userId, materialId]);

  useEffect(() => {
    setScrollProgress(0);
    setDwellMet(false);
    const sp = getScrollParent(containerRef.current);
    if (sp) sp.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    else window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });

    if (dwellSeconds <= 0) {
      setDwellMet(true);
      return;
    }

    const timer = setTimeout(() => setDwellMet(true), dwellSeconds * 1000);
    return () => clearTimeout(timer);
  }, [materialId, dwellSeconds]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const sp = getScrollParent(el);
    const handleScroll = () => {
      const top = sp ? sp.scrollTop : (window.scrollY || document.documentElement.scrollTop);
      const h = sp ? (sp.scrollHeight - sp.clientHeight) : (document.documentElement.scrollHeight - document.documentElement.clientHeight);
      setScrollProgress(h > 0 ? Math.min(100, Math.max(0, (top / h) * 100)) : (dwellMet ? 100 : 0));
    };

    const target: EventTarget = sp || window;
    target.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => target.removeEventListener('scroll', handleScroll);
  }, [dwellMet, materialId]);

  const scrollMet = scrollProgress >= minScrollDepthPct;
  const isReadyToComplete = isCompleted || (dwellMet && scrollMet);

  const handleToggleCompleted = useCallback(async (force = false) => {
    if (isSubmitting || (!isCompleted && !isReadyToComplete && !force)) return;
    setIsSubmitting(true);
    const targetState = !isCompleted;
    try {
      await db.transaction('rw', db.courseProgress, async () => {
        const progressId = `${courseId}_${userId}`;
        const existing = await db.courseProgress.get(progressId);
        const prevCompleted = existing?.completedMaterials || [];
        const nextCompleted = targetState
          ? Array.from(new Set([...prevCompleted, materialId]))
          : prevCompleted.filter((id) => id !== materialId);

        const updatedRecord: CourseProgressRecord = {
          id: progressId,
          courseId,
          userId,
          completedMaterials: nextCompleted,
          exerciseScores: existing?.exerciseScores || {},
          quizScores: existing?.quizScores || {},
          overallProgress: existing?.overallProgress || 0,
          updatedAt: Date.now(),
        };
        await db.courseProgress.put(updatedRecord);
      });

      await enqueueCourseDelta({
        courseId,
        userId,
        entityType: targetState ? 'MATERIAL_READ' : 'MATERIAL_UNREAD',
        entityId: materialId,
        payload: { materialId, [targetState ? 'readAt' : 'unreadAt']: Date.now() },
        timestamp: Date.now(),
      });

      setIsCompleted(targetState);
      onToggleCompletion?.(materialId, targetState);
      onMarkCompleted?.(materialId, targetState);
    } catch (error) {
      console.error('[useTheoryReadingTracker] Failed updating progress:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [isSubmitting, isCompleted, isReadyToComplete, courseId, userId, materialId, onMarkCompleted, onToggleCompletion]);

  return {
    containerRef,
    scrollProgress,
    isCompleted,
    isSubmitting,
    dwellMet,
    scrollMet,
    isReadyToComplete,
    dwellSeconds,
    minScrollDepthPct,
    handleToggleCompleted,
  };
}

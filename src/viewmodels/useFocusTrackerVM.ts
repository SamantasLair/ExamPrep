import { useState, useEffect, useCallback, useRef } from 'react';

const MAX_VIOLATIONS = 3;

export function useFocusTrackerVM(
  examId: string,
  onMaxViolations?: () => void,
  studentId?: string | null,
  enabled: boolean = true
) {
  const getInitialViolations = () => {
    if (!enabled) return 0;
    try {
      if (typeof window !== 'undefined') {
        const key = studentId ? `exaprep_violations_${examId}_${studentId}` : `exaprep_violations_${examId}`;
        const saved = localStorage.getItem(key) || localStorage.getItem(`exaprep_violations_${examId}`);
        if (saved) {
          const savedCount = parseInt(saved, 10);
          if (!isNaN(savedCount)) return savedCount;
        }
      }
    } catch (err) {
      console.warn('[useFocusTrackerVM] Failed to restore violations:', err);
    }
    return 0;
  };

  const initialSavedCount = getInitialViolations();
  const [violationCount, setViolationCount] = useState(initialSavedCount);
  const [isFocused, setIsFocused] = useState(() => !enabled || initialSavedCount < MAX_VIOLATIONS);

  const onMaxRef = useRef(onMaxViolations);
  useEffect(() => {
    onMaxRef.current = onMaxViolations;
  });

  const lastViolationTimeRef = useRef(0);
  const hasTriggeredMaxRef = useRef(false);
  const storageKey = studentId ? `exaprep_violations_${examId}_${studentId}` : `exaprep_violations_${examId}`;

  const isInitialMountRef = useRef(true);
  useEffect(() => {
    if (!enabled) return;
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      const savedCount = initialSavedCount;
      if (savedCount >= MAX_VIOLATIONS && !hasTriggeredMaxRef.current) {
        hasTriggeredMaxRef.current = true;
        onMaxRef.current?.();
      }
    }
  }, [enabled, initialSavedCount]);

  const recordViolation = useCallback(() => {
    if (!enabled) return;
    const now = Date.now();
    if (now - lastViolationTimeRef.current < 500) {
      return;
    }
    lastViolationTimeRef.current = now;

    setIsFocused(false);
    setViolationCount(prev => {
      const newCount = prev + 1;
      try {
        localStorage.setItem(storageKey, newCount.toString());
      } catch (err) {
        console.warn('[useFocusTrackerVM] Failed to save violation:', err);
      }

      if (newCount >= MAX_VIOLATIONS && !hasTriggeredMaxRef.current) {
        hasTriggeredMaxRef.current = true;
        onMaxRef.current?.();
      }
      return newCount;
    });
  }, [enabled, storageKey]);

  useEffect(() => {
    if (!enabled) return;
    const handleVisibilityChange = () => {
      if (document.hidden) {
        recordViolation();
      }
    };

    const handleBlur = () => {
      recordViolation();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
    };
  }, [enabled, recordViolation]);

  const acknowledgeWarning = useCallback(() => {
    if (violationCount >= MAX_VIOLATIONS) return;
    setIsFocused(true);
  }, [violationCount]);

  return {
    isFocused,
    violationCount,
    maxViolations: MAX_VIOLATIONS,
    acknowledgeWarning,
  };
}
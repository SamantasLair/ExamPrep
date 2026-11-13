import { useState, useEffect, useCallback, useRef } from 'react';

const MAX_VIOLATIONS = 3;

export function useFocusTrackerVM(examId: string, onMaxViolations?: () => void, studentId?: string) {
  const [isFocused, setIsFocused] = useState(true);
  const [violationCount, setViolationCount] = useState(0);

  const onMaxRef = useRef(onMaxViolations);
  useEffect(() => {
    onMaxRef.current = onMaxViolations;
  });

  const lastViolationTimeRef = useRef(0);
  const storageKey = studentId ? `exaprep_violations_${examId}_${studentId}` : `exaprep_violations_${examId}`;

  // Restore violations from local storage to prevent refresh cheating
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey) || localStorage.getItem(`exaprep_violations_${examId}`);
      if (saved) {
        const savedCount = parseInt(saved, 10);
        if (!isNaN(savedCount)) {
          queueMicrotask(() => {
            setViolationCount(savedCount);
            if (savedCount >= MAX_VIOLATIONS) {
              setIsFocused(false);
              onMaxRef.current?.();
            }
          });
        }
      }
    } catch (err) {
      console.warn('[useFocusTrackerVM] Failed to restore violations:', err);
    }
  }, [examId, storageKey]);

  const recordViolation = useCallback(() => {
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

      if (newCount >= MAX_VIOLATIONS) {
        onMaxRef.current?.();
      }
      return newCount;
    });
  }, [storageKey]);

  useEffect(() => {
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
  }, [recordViolation]);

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

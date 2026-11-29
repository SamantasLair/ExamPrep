import { useState, useEffect, useCallback, useRef } from 'react';

export function useExamFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenDenied, setFullscreenDenied] = useState(false);
  const [fullscreenBypassed, setFullscreenBypassed] = useState(false);
  const [exitCount, setExitCount] = useState(0);
  const wasFullscreenRef = useRef(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      const nowFullscreen = Boolean(document.fullscreenElement);
      if (wasFullscreenRef.current && !nowFullscreen) {
        setExitCount((prev) => prev + 1);
        setFullscreenDenied(false);
      }
      wasFullscreenRef.current = nowFullscreen;
      setIsFullscreen(nowFullscreen);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      const reqFs = document.documentElement.requestFullscreen;
      if (typeof reqFs !== 'function') {
        setFullscreenDenied(true);
        return;
      }
      reqFs.call(document.documentElement)
        .then(() => {
          wasFullscreenRef.current = true;
          setIsFullscreen(true);
          setFullscreenDenied(false);
        })
        .catch(() => {
          setFullscreenDenied(true);
        });
    } else {
      document.exitFullscreen?.().then(() => setIsFullscreen(false)).catch(() => {});
    }
  }, []);

  const continueWithoutFullscreen = useCallback(() => {
    setFullscreenBypassed(true);
  }, []);

  return {
    isFullscreen,
    fullscreenDenied,
    fullscreenBypassed,
    exitCount,
    toggleFullscreen,
    continueWithoutFullscreen,
  };
}

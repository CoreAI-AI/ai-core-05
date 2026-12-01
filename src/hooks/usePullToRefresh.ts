import { useRef, useEffect, useCallback, useState, type RefObject } from 'react';

interface PullToRefreshOptions {
  onRefresh: () => Promise<void> | void;
  threshold?: number;
  maxPull?: number;
  enabled?: boolean;
  scrollElementRef?: RefObject<HTMLElement>;
}

export const usePullToRefresh = ({
  onRefresh,
  threshold = 80,
  maxPull = 120,
  enabled = true,
  scrollElementRef,
}: PullToRefreshOptions) => {
  const [pulling, setPulling] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [pullDistance, setPullDistance] = useState(0);
  const onRefreshRef = useRef(onRefresh);
  const startPointRef = useRef({ x: 0, y: 0 });
  const activeTouchRef = useRef(false);
  const refreshingRef = useRef(false);
  const pullDistanceRef = useRef(0);
  const frameRef = useRef<number | null>(null);

  useEffect(() => {
    onRefreshRef.current = onRefresh;
  }, [onRefresh]);

  const resetPull = useCallback(() => {
    activeTouchRef.current = false;
    pullDistanceRef.current = 0;
    if (frameRef.current !== null) {
      window.cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setPulling(false);
    setPullDistance(0);
  }, []);

  useEffect(() => {
    const scrollElement = scrollElementRef?.current;
    if (!scrollElement || !enabled) {
      resetPull();
      return;
    }

    const handleTouchStart = (event: TouchEvent) => {
      if (refreshingRef.current || event.touches.length !== 1 || scrollElement.scrollTop > 2) return;
      const touch = event.touches[0];
      startPointRef.current = { x: touch.clientX, y: touch.clientY };
      pullDistanceRef.current = 0;
      activeTouchRef.current = true;
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!activeTouchRef.current || refreshingRef.current || event.touches.length !== 1) return;
      const touch = event.touches[0];
      const deltaX = touch.clientX - startPointRef.current.x;
      const deltaY = touch.clientY - startPointRef.current.y;

      if (deltaY < -4 || Math.abs(deltaX) > Math.abs(deltaY) + 4) {
        resetPull();
        return;
      }

      if (deltaY <= 10) return;
      setPulling(true);
      pullDistanceRef.current = Math.min(deltaY - 10, maxPull);

      if (frameRef.current === null) {
        frameRef.current = window.requestAnimationFrame(() => {
          frameRef.current = null;
          setPullDistance(pullDistanceRef.current);
        });
      }
    };

    const handleTouchEnd = async () => {
      if (!activeTouchRef.current) return;
      activeTouchRef.current = false;

      if (pullDistanceRef.current < threshold || refreshingRef.current) {
        resetPull();
        return;
      }

      refreshingRef.current = true;
      setRefreshing(true);
      try {
        await onRefreshRef.current();
      } catch (error) {
        console.error('Pull to refresh failed:', error);
      } finally {
        refreshingRef.current = false;
        setRefreshing(false);
        resetPull();
      }
    };

    scrollElement.addEventListener('touchstart', handleTouchStart, { passive: true });
    scrollElement.addEventListener('touchmove', handleTouchMove, { passive: true });
    scrollElement.addEventListener('touchend', handleTouchEnd, { passive: true });
    scrollElement.addEventListener('touchcancel', resetPull, { passive: true });

    return () => {
      scrollElement.removeEventListener('touchstart', handleTouchStart);
      scrollElement.removeEventListener('touchmove', handleTouchMove);
      scrollElement.removeEventListener('touchend', handleTouchEnd);
      scrollElement.removeEventListener('touchcancel', resetPull);
      resetPull();
    };
  }, [enabled, maxPull, resetPull, scrollElementRef, threshold]);

  return {
    pulling,
    refreshing,
    pullDistance,
    pullProgress: Math.min(pullDistance / threshold, 1),
  };
};

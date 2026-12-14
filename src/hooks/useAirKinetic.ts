import { useEffect, useRef, useState, useCallback } from "react";

export interface KineticActions {
  onScrollDown?: () => void;
  onScrollUp?: () => void;
  onSmoothScroll?: (deltaY: number) => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onStop?: () => void;
  onSend?: () => void;
  onNewChat?: () => void;
  onReadAloud?: () => void;
}

export function useAirKinetic(actions: KineticActions) {
  const [isActive, setIsActive] = useState(false);
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [isPinching, setIsPinching] = useState(false);
  const [isHolding, setIsHolding] = useState(false);

  const actionsRef = useRef<KineticActions>(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);

  // Precision Smoothing Coordinates
  const currentPosRef = useRef<{ x: number; y: number }>({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
  const lastFingertipYRef = useRef<number | null>(null);
  const pinchHoldTimerRef = useRef<number | null>(null);
  const lastPinchTimeRef = useRef<number>(0);
  const lastActionTimeRef = useRef<number>(0);

  // 🎯 Real Element Tap & Click Dispatcher
  const dispatchRealClick = useCallback((x: number, y: number, isDouble = false) => {
    try {
      const el = document.elementFromPoint(x, y);
      if (!el) return;

      const clickable = (el.closest('button, a, input, textarea, select, [role="button"], [tabindex]') || el) as HTMLElement;
      const opts = { bubbles: true, cancelable: true, clientX: x, clientY: y, view: window };

      clickable.dispatchEvent(new PointerEvent("pointerdown", opts));
      clickable.dispatchEvent(new MouseEvent("mousedown", opts));
      clickable.dispatchEvent(new PointerEvent("pointerup", opts));
      clickable.dispatchEvent(new MouseEvent("mouseup", opts));
      clickable.dispatchEvent(new MouseEvent("click", opts));

      if (isDouble) {
        clickable.dispatchEvent(new MouseEvent("dblclick", opts));
      }

      clickable.focus?.();
      if (typeof clickable.click === "function") {
        clickable.click();
      }

      // Visual & Haptic Feedback
      setIsPinching(true);
      setTimeout(() => setIsPinching(false), 240);
      if ("vibrate" in navigator) {
        navigator.vibrate?.(20);
      }
    } catch (e) {
      console.error("Virtual click dispatch error:", e);
    }
  }, []);

  const startKinetic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: "user", 
          width: { ideal: 320 }, 
          height: { ideal: 240 },
          frameRate: { ideal: 30, min: 24 } 
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = document.createElement("video");
      video.srcObject = stream;
      video.playsInline = true;
      video.muted = true;
      await video.play();
      videoRef.current = video;

      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 120;
      canvasRef.current = canvas;

      currentPosRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
      setCursorPos({ x: window.innerWidth / 2, y: window.innerHeight / 2 });
      setIsActive(true);
    } catch (err) {
      console.error("Camera access denied:", err);
      setIsActive(false);
    }
  }, []);

  const stopKinetic = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
    }
    if (pinchHoldTimerRef.current) {
      clearTimeout(pinchHoldTimerRef.current);
      pinchHoldTimerRef.current = null;
    }
    videoRef.current = null;
    canvasRef.current = null;
    prevFrameRef.current = null;
    setIsActive(false);
    setCursorPos(null);
    setIsPinching(false);
    setIsHolding(false);
    setDetectedGesture(null);
  }, []);

  useEffect(() => {
    if (!isActive) return;

    const processFrame = () => {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || video.readyState < 2) {
        animFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;

      ctx.drawImage(video, 0, 0, 160, 120);
      const frame = ctx.getImageData(0, 0, 160, 120);
      const data = frame.data;
      const prev = prevFrameRef.current;

      if (prev) {
        let totalMotionPoints = 0;
        let highestMotionY = 120;
        let topMotionSumX = 0;
        let topMotionSumY = 0;
        let topMotionCount = 0;

        let totalMotionSumY = 0;

        // 2px micro-sampling for high FPS and low latency
        for (let y = 0; y < 120; y += 2) {
          for (let x = 0; x < 160; x += 2) {
            const idx = (y * 160 + x) * 4;
            const diff = Math.abs(data[idx] - prev[idx]) + Math.abs(data[idx + 1] - prev[idx + 1]);

            if (diff > 24) {
              totalMotionPoints++;
              totalMotionSumY += y;

              if (y < highestMotionY) {
                highestMotionY = y;
              }

              // Top region = fingertip area
              if (y <= highestMotionY + 18) {
                topMotionSumX += x;
                topMotionSumY += y;
                topMotionCount++;
              }
            }
          }
        }

        const now = Date.now();

        // 👆 Accurate Finger Tracking -> Arrow Cursor Movement
        if (totalMotionPoints > 8 && topMotionCount > 0) {
          const rawFingerX = topMotionSumX / topMotionCount;
          const rawFingerY = topMotionSumY / topMotionCount;

          // Mirror X for natural front-camera control (moving right moves cursor right)
          const mirroredX = 160 - rawFingerX;

          // Calibrated responsive bounds with safe edge padding
          const normX = Math.max(0, Math.min(1, (mirroredX / 160 - 0.12) / 0.76));
          const normY = Math.max(0, Math.min(1, (rawFingerY / 120 - 0.10) / 0.75));

          const targetX = normX * window.innerWidth;
          const targetY = normY * window.innerHeight;

          // Buttery smooth Exponential Moving Average (EMA) — Zero Jitter
          currentPosRef.current.x += (targetX - currentPosRef.current.x) * 0.32;
          currentPosRef.current.y += (targetY - currentPosRef.current.y) * 0.32;

          const cx = Math.round(currentPosRef.current.x);
          const cy = Math.round(currentPosRef.current.y);
          setCursorPos({ x: cx, y: cy });

          // 🤏 Pinch / Air-Tap Detection (Forward push or rapid fingertip cluster compression)
          const isRapidForwardTap = totalMotionPoints > 40 && topMotionCount > 28;
          const canTriggerTap = now - lastActionTimeRef.current > 380;

          if (isRapidForwardTap && canTriggerTap) {
            lastActionTimeRef.current = now;
            const isDoublePinch = now - lastPinchTimeRef.current < 360;
            lastPinchTimeRef.current = now;

            // Trigger real browser click on underlying element
            dispatchRealClick(cx, cy, isDoublePinch);

            // Pinch Hold setup
            if (pinchHoldTimerRef.current) clearTimeout(pinchHoldTimerRef.current);
            setIsHolding(true);
            pinchHoldTimerRef.current = window.setTimeout(() => {
              setIsHolding(false);
            }, 600);
          }

          // 🌊 Smooth Hand Swipe Scroll (When full hand moves vertically)
          if (totalMotionPoints > 90) {
            const avgY = totalMotionSumY / totalMotionPoints;
            if (lastFingertipYRef.current !== null) {
              const deltaY = (avgY - lastFingertipYRef.current) * 12;
              if (Math.abs(deltaY) > 4) {
                actionsRef.current.onSmoothScroll?.(deltaY);
              }
            }
            lastFingertipYRef.current = avgY;
          } else {
            lastFingertipYRef.current = null;
          }
        } else {
          lastFingertipYRef.current = null;
        }
      }

      prevFrameRef.current = new Uint8ClampedArray(data);
      animFrameRef.current = requestAnimationFrame(processFrame);
    };

    animFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      if (pinchHoldTimerRef.current) clearTimeout(pinchHoldTimerRef.current);
    };
  }, [isActive, dispatchRealClick]);

  return {
    isActive,
    detectedGesture,
    cursorPos,
    isPinching,
    isHolding,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

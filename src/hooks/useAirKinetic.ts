import { useEffect, useRef, useState, useCallback } from "react";

export interface KineticActions {
  onScrollDown?: () => void;
  onScrollUp?: () => void;
  onSmoothScroll?: (deltaY: number) => void;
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

  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const lastCentroidXRef = useRef<number | null>(null);
  const lastCentroidYRef = useRef<number | null>(null);
  const lastActionTimeRef = useRef<number>(0);

  // EMA Filter for Jitter-Free Slow Hand Tracking
  const emaXRef = useRef<number | null>(null);
  const emaYRef = useRef<number | null>(null);

  // Pinch Tracking Refs
  const isPinchingRef = useRef(false);
  const pinchStartRef = useRef<number>(0);
  const lastPinchTriggerRef = useRef<number>(0);

  // 🎯 Real Native Click Dispatch via document.elementFromPoint
  const dispatchRealClick = useCallback((screenX: number, screenY: number) => {
    try {
      const target = document.elementFromPoint(screenX, screenY) as HTMLElement | null;
      if (!target) return;

      const clickInit: MouseEventInit = {
        bubbles: true,
        cancelable: true,
        clientX: screenX,
        clientY: screenY,
        view: window,
      };

      target.dispatchEvent(new PointerEvent("pointerdown", clickInit));
      target.dispatchEvent(new MouseEvent("mousedown", clickInit));
      target.dispatchEvent(new PointerEvent("pointerup", clickInit));
      target.dispatchEvent(new MouseEvent("mouseup", clickInit));
      target.dispatchEvent(new MouseEvent("click", clickInit));

      if (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target instanceof HTMLButtonElement) {
        target.focus();
      }
    } catch {
      // Safe fallback
    }
  }, []);

  // 🛑 Stop Tracking
  const stopKinetic = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
      videoRef.current.remove();
      videoRef.current = null;
    }
    if (canvasRef.current) {
      canvasRef.current.remove();
      canvasRef.current = null;
    }

    prevFrameRef.current = null;
    lastCentroidXRef.current = null;
    lastCentroidYRef.current = null;
    emaXRef.current = null;
    emaYRef.current = null;
    setCursorPos(null);
    setIsPinching(false);
    setIsHolding(false);
    setDetectedGesture(null);
    setIsActive(false);
  }, []);

  // 🚀 Start Tracking
  const startKinetic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 320 },
          height: { ideal: 240 },
          frameRate: { ideal: 30, min: 20 },
        },
        audio: false,
      });

      streamRef.current = stream;

      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;
      video.style.display = "none";
      document.body.appendChild(video);
      videoRef.current = video;

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(() => resolve()).catch(() => resolve());
        };
      });

      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 120;
      canvas.style.display = "none";
      document.body.appendChild(canvas);
      canvasRef.current = canvas;

      setIsActive(true);
    } catch (err) {
      console.error("Kinetic Camera Init Error:", err);
      setIsActive(false);
    }
  }, []);

  // 🔄 Continuous 30FPS Spatial Processing Loop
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
      const currentFrame = ctx.getImageData(0, 0, 160, 120);
      const data = currentFrame.data;

      if (!prevFrameRef.current) {
        prevFrameRef.current = new Uint8ClampedArray(data);
        animFrameRef.current = requestAnimationFrame(processFrame);
        return;
      }

      const prev = prevFrameRef.current;
      let activePoints = 0;
      let sumX = 0;
      let sumY = 0;
      let minX = 160;
      let maxX = 0;
      let minY = 120;
      let maxY = 0;

      // Sample points with balanced threshold to catch slow movements and filter noise
      for (let y = 6; y < 114; y += 2) {
        for (let x = 6; x < 154; x += 2) {
          const idx = (y * 160 + x) * 4;
          const diff = Math.abs(data[idx] - prev[idx]) +
                       Math.abs(data[idx + 1] - prev[idx + 1]) +
                       Math.abs(data[idx + 2] - prev[idx + 2]);

          if (diff > 30) {
            activePoints++;
            sumX += x;
            sumY += y;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }

      const now = Date.now();

      // 🛑 1. OPEN PALM DETECTION (Large spatial cluster) -> Emergency Stop
      if (activePoints > 380 && now - lastActionTimeRef.current > 700) {
        lastActionTimeRef.current = now;
        setDetectedGesture("STOP");
        actionsRef.current.onStop?.();
      }
      // 🎯 2. STABLE HAND TRACKING (Slow & Fast Hand Movements)
      else if (activePoints >= 18) {
        // Mirrored X for natural natural movement
        const rawCx = 160 - (sumX / activePoints);
        const rawCy = sumY / activePoints;

        // Dual Exponential Moving Average (EMA): Stable for slow moves, responsive for quick moves
        const alpha = activePoints > 80 ? 0.35 : 0.22;
        const smoothX = emaXRef.current === null ? rawCx : emaXRef.current + alpha * (rawCx - emaXRef.current);
        const smoothY = emaYRef.current === null ? rawCy : emaYRef.current + alpha * (rawCy - emaYRef.current);

        emaXRef.current = smoothX;
        emaYRef.current = smoothY;

        // Map to full viewport coordinates
        const screenX = Math.max(10, Math.min(window.innerWidth - 10, (smoothX / 160) * window.innerWidth));
        const screenY = Math.max(10, Math.min(window.innerHeight - 10, (smoothY / 120) * window.innerHeight));

        setCursorPos({ x: screenX, y: screenY });

        // 🤏 3. PINCH-TO-CLICK (Spatial contraction of cluster)
        const clusterWidth = maxX - minX;
        const clusterHeight = maxY - minY;
        const isCompact = clusterWidth < 22 && clusterHeight < 22 && activePoints < 75;

        if (isCompact) {
          if (!isPinchingRef.current) {
            isPinchingRef.current = true;
            pinchStartRef.current = now;
            setIsPinching(true);
          } else if (now - pinchStartRef.current > 400) {
            setIsHolding(true);
          }

          if (now - lastPinchTriggerRef.current > 600) {
            lastPinchTriggerRef.current = now;
            dispatchRealClick(screenX, screenY);
            setDetectedGesture("CLICK");
          }
        } else {
          isPinchingRef.current = false;
          setIsPinching(false);
          setIsHolding(false);
        }

        // 🌊 4. DIRECTIONAL VELOCITY (Scroll & Swipe)
        if (lastCentroidXRef.current !== null && lastCentroidYRef.current !== null) {
          const deltaX = rawCx - lastCentroidXRef.current;
          const deltaY = rawCy - lastCentroidYRef.current;

          // Continuous Smooth Scroll (vertical move)
          if (Math.abs(deltaY) >= 1.0) {
            actionsRef.current.onSmoothScroll?.(deltaY * 20);
          }

          // Distinct Horizontal Swipe -> New Chat (600ms cooldown)
          if (Math.abs(deltaX) > 18 && Math.abs(deltaY) < 14 && now - lastActionTimeRef.current > 600) {
            lastActionTimeRef.current = now;
            setDetectedGesture("NEW_CHAT");
            actionsRef.current.onNewChat?.();
          }
        }

        lastCentroidXRef.current = rawCx;
        lastCentroidYRef.current = rawCy;
      } else {
        // No motion detected: keep last resting position
        lastCentroidXRef.current = null;
        lastCentroidYRef.current = null;
      }

      prevFrameRef.current.set(data);
      animFrameRef.current = requestAnimationFrame(processFrame);
    };

    animFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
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

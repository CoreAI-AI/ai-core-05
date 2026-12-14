import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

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
  const actionsRef = useRef<KineticActions>(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const blinkCounterRef = useRef<number>(0);
  const lastActionTimeRef = useRef<number>(0);
  const lastFingerYRef = useRef<number | null>(null);
  const lastMotionWidthRef = useRef<number | null>(null);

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
    videoRef.current = null;
    canvasRef.current = null;
    prevFrameRef.current = null;
    lastFingerYRef.current = null;
    lastMotionWidthRef.current = null;
    setIsActive(false);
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
        let topMotionY = 0;
        let topPixelCount = 0;
        let lowerMotionX = 0;
        let lowerMotionY = 0;
        let lowerPixelCount = 0;
        let totalLuminanceChange = 0;

        let minX = 160, maxX = 0;
        let colHits = new Array(160).fill(0);

                // 2px micro-sampling for zero-lag instant detection
        for (let y = 0; y < 120; y += 2) {
          for (let x = 0; x < 160; x += 2) {
            const idx = (y * 160 + x) * 4;
            const diff = Math.abs(data[idx] - prev[idx]) + Math.abs(data[idx + 1] - prev[idx + 1]);

            // Highly sensitive threshold (28 instead of 45)
            if (diff > 28) {
              colHits[x]++;
              if (x < minX) minX = x;
              if (x > maxX) maxX = x;

              if (y < 42) {
                topMotionY += y;
                topPixelCount++;
              } else {
                lowerMotionX += x;
                lowerMotionY += y;
                lowerPixelCount++;
              }
              totalLuminanceChange += diff;
            }
          }
        }

         const totalMotionPoints = topPixelCount + lowerPixelCount;
        const now = Date.now();
        const canTriggerAction = now - lastActionTimeRef.current > 400;

                // 🌊 1. Clean Silent 1:1 Motion Scroll (Zero Glitch)
        if (totalMotionPoints > 15) {
          const currentCenterY = (topMotionY + lowerMotionY) / totalMotionPoints;
          const currentCenterX = lowerPixelCount > 0 ? lowerMotionX / lowerPixelCount : 80;

          // Smooth 1:1 Vertical Scroll
          if (lastFingerYRef.current !== null) {
            const vy = currentCenterY - lastFingerYRef.current;
            if (Math.abs(vy) > 0.8) {
              const smoothVelocity = vy * 16;
              actionsRef.current.onSmoothScroll?.(smoothVelocity);
            }
          }
          lastFingerYRef.current = currentCenterY;

          // Horizontal Fast Air Wave -> New Chat Switch
          if (lastMotionWidthRef.current !== null && canTriggerAction) {
            const vx = currentCenterX - lastMotionWidthRef.current;
            if (Math.abs(vx) > 28) {
              lastActionTimeRef.current = now;
              actionsRef.current.onNewChat?.();
            }
          }
          lastMotionWidthRef.current = currentCenterX;
        } else {
          lastFingerYRef.current = null;
          lastMotionWidthRef.current = null;
        }

        // 🛑 2. Full Hand Open (Emergency Stop)
        if (totalMotionPoints > 340 && canTriggerAction) {
          lastActionTimeRef.current = now;
          actionsRef.current.onStop?.();
        }

        // 3. 😉 Double Blink (Send message)
        if (totalLuminanceChange > 4400 && topPixelCount > 15 && topPixelCount < 65) {
          blinkCounterRef.current++;
          if (blinkCounterRef.current >= 2 && canTriggerAction) {
            blinkCounterRef.current = 0;
            lastActionTimeRef.current = now;
            actionsRef.current.onSend?.();
          }
        } else {
          blinkCounterRef.current = 0;
        }
      }

      prevFrameRef.current = new Uint8ClampedArray(data);
      animFrameRef.current = requestAnimationFrame(processFrame);
    };

    animFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isActive]);

  return {
    isActive,
    detectedGesture,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

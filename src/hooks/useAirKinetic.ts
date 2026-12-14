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
      toast.success("👁️ Air & Eye Kinetic Engine Armed! Camera tracking active.");
    } catch (err) {
      console.error("Camera access denied:", err);
      toast.error("Camera permission needed for Air & Eye Kinetic control.");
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
    toast.info("Air & Eye Kinetic mode turned OFF.");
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

        const now = Date.now();
        // Fast cooldown (450ms instead of 900ms) for snappy response
        const canTriggerMajor = now - lastActionTimeRef.current > 450;

        // 1. ✌️ Selfie Two-Finger Pose (Instant New Chat Switch)
        let peak1 = -1, peak2 = -1;
        for (let c = 20; c < 140; c += 4) {
          if (colHits[c] > 3) {
            if (peak1 === -1) peak1 = c;
            else if (Math.abs(c - peak1) > 14 && peak2 === -1) peak2 = c;
          }
        }

        if (peak1 !== -1 && peak2 !== -1 && canTriggerMajor && lowerPixelCount > 20 && lowerPixelCount < 260) {
          setDetectedGesture("✌️ Selfie Two-Finger (New Chat Switch)");
          lastActionTimeRef.current = now;
          actionsRef.current.onNewChat?.();
        }

        // 2. ☝️ Rapid Real-time Finger Move (High Sensitivity Scroll)
        if (lowerPixelCount > 15 && lowerPixelCount < 300) {
          const currentFingerY = lowerMotionY / lowerPixelCount;
          if (lastFingerYRef.current !== null) {
            const deltaY = currentFingerY - lastFingerYRef.current;
            if (Math.abs(deltaY) > 1.2) {
              // 18x acceleration multiplier for ultra-fast response
              const scrollSpeed = deltaY * 18;
              actionsRef.current.onSmoothScroll?.(scrollSpeed);
              setDetectedGesture(deltaY > 0 ? "👇 Finger Move (Scroll Down)" : "👆 Finger Move (Scroll Up)");
            }
          }
          lastFingerYRef.current = currentFingerY;
        } else {
          lastFingerYRef.current = null;
        }

        // 3. 👐 Zoom In / Zoom Out (Snappy Spread / Pinch Tracking)
        if (maxX > minX && (maxX - minX) > 15 && canTriggerMajor) {
          const currentWidth = maxX - minX;
          if (lastMotionWidthRef.current !== null) {
            const widthDiff = currentWidth - lastMotionWidthRef.current;
            if (widthDiff > 24) {
              setDetectedGesture("🔍 Spread (Zoom In)");
              lastActionTimeRef.current = now;
              actionsRef.current.onZoomIn?.();
            } else if (widthDiff < -24) {
              setDetectedGesture("🔎 Pinch (Zoom Out)");
              lastActionTimeRef.current = now;
              actionsRef.current.onZoomOut?.();
            }
          }
          lastMotionWidthRef.current = currentWidth;
        }

        // 4. ✋ Open Palm (Emergency Stop)
        if (lowerPixelCount > 280 && canTriggerMajor) {
          setDetectedGesture("✋ Open Palm (Emergency Stop)");
          lastActionTimeRef.current = now;
          actionsRef.current.onStop?.();
        }

        // 5. 😉 Double Blink (Send / Trigger)
        if (totalLuminanceChange > 4200 && topPixelCount > 15 && topPixelCount < 70) {
          blinkCounterRef.current++;
          if (blinkCounterRef.current >= 2 && canTriggerMajor) {
            setDetectedGesture("😉 Double Blink (Send / Trigger)");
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

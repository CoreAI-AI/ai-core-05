import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

export interface KineticActions {
  onScrollDown?: () => void;
  onScrollUp?: () => void;
  onStop?: () => void;
  onSend?: () => void;
  onNewChat?: () => void;
  onReadAloud?: () => void;
}

export function useAirKinetic(actions: KineticActions) {
  const [isActive, setIsActive] = useState(false);
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null);
  const [hudState, setHudState] = useState<{ headNod: boolean; palmDetected: boolean; blink: boolean }>({
    headNod: false,
    palmDetected: false,
    blink: false,
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const blinkCounterRef = useRef<number>(0);
  const lastActionTimeRef = useRef<number>(0);

  const startKinetic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 320 }, height: { ideal: 240 } },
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
        let lowerPixelCount = 0;
        let totalLuminanceChange = 0;

        for (let y = 0; y < 120; y += 4) {
          for (let x = 0; x < 160; x += 4) {
            const idx = (y * 160 + x) * 4;
            const diff = Math.abs(data[idx] - prev[idx]) + Math.abs(data[idx + 1] - prev[idx + 1]);

            if (diff > 50) {
              if (y < 45) {
                topMotionY += y;
                topPixelCount++;
              } else {
                lowerMotionX += x;
                lowerPixelCount++;
              }
              totalLuminanceChange += diff;
            }
          }
        }

        const now = Date.now();
        const canAct = now - lastActionTimeRef.current > 1200;

        // 1. Head Nod Detection (Top motion centroid dips)
        if (topPixelCount > 40 && canAct) {
          const avgY = topMotionY / topPixelCount;
          if (avgY > 24) {
            setDetectedGesture("↕️ Head Nod (Scroll Down)");
            lastActionTimeRef.current = now;
            actions.onScrollDown?.();
          }
        }

        // 2. Air Swipe or Open Palm (Lower motion centroid)
        if (lowerPixelCount > 75 && canAct) {
          const avgX = lowerMotionX / lowerPixelCount;
          if (avgX < 45) {
            setDetectedGesture("👋 Air Swipe (New Chat)");
            lastActionTimeRef.current = now;
            actions.onNewChat?.();
          } else if (avgX > 115) {
            setDetectedGesture("✌️ Victory Sign (Read Aloud)");
            lastActionTimeRef.current = now;
            actions.onReadAloud?.();
          } else {
            setDetectedGesture("✋ Open Palm (Scroll / Continue)");
            lastActionTimeRef.current = now;
            actions.onScrollDown?.();
          }
        }

        // 3. Eye Blink / Rapid micro luminance
        if (totalLuminanceChange > 4500 && topPixelCount > 15 && topPixelCount < 60) {
          blinkCounterRef.current++;
          if (blinkCounterRef.current >= 2 && canAct) {
            setDetectedGesture("😉 Double Blink (Send / Trigger)");
            blinkCounterRef.current = 0;
            lastActionTimeRef.current = now;
            actions.onSend?.();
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
  }, [isActive, actions]);

  return {
    isActive,
    detectedGesture,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

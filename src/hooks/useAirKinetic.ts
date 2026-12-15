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

  // Motion Tracking & Velocity State
  const lastCentroidYRef = useRef<number | null>(null);
  const lastCentroidXRef = useRef<number | null>(null);
  const lastActionTimeRef = useRef<number>(0);
  const motionHistoryRef = useRef<Array<{ x: number; y: number; time: number }>>([]);

  const startKinetic = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { 
          facingMode: "user", 
          width: { ideal: 320 }, 
          height: { ideal: 240 },
          frameRate: { ideal: 30, min: 20 } 
        },
        audio: false,
      });

      streamRef.current = stream;

      // 📱 Mobile & Desktop Safe Video Element Setup
      const video = document.createElement("video");
      video.setAttribute("autoplay", "true");
      video.setAttribute("playsinline", "true");
      video.setAttribute("muted", "true");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.style.position = "fixed";
      video.style.width = "1px";
      video.style.height = "1px";
      video.style.opacity = "0.01";
      video.style.pointerEvents = "none";
      video.style.zIndex = "-999";
      document.body.appendChild(video);

      video.srcObject = stream;

      // Ensure stream is playing before processing
      await new Promise<void>((resolve) => {
        if (video.readyState >= 2) {
          resolve();
        } else {
          video.onloadedmetadata = () => {
            video.play().then(() => resolve()).catch(() => resolve());
          };
          setTimeout(resolve, 800);
        }
      });
      await video.play().catch(() => {});
      videoRef.current = video;

      const canvas = document.createElement("canvas");
      canvas.width = 160;
      canvas.height = 120;
      canvasRef.current = canvas;

      setIsActive(true);
      toast.success("✋ Kinetic Hand Control ON: Hawa mein haath se scroll aur chat control karein", { duration: 3500 });
      if ("vibrate" in navigator) navigator.vibrate?.(40);
    } catch (err) {
      console.error("Camera access error:", err);
      toast.error("Camera access allow karein Kinetic gestures chalane ke liye.");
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
      animFrameRef.current = null;
    }
    if (videoRef.current && videoRef.current.parentNode) {
      videoRef.current.parentNode.removeChild(videoRef.current);
      videoRef.current = null;
    }
    canvasRef.current = null;
    prevFrameRef.current = null;
    lastCentroidYRef.current = null;
    lastCentroidXRef.current = null;
    motionHistoryRef.current = [];
    setIsActive(false);
    setDetectedGesture(null);
    toast.info("✋ Kinetic Hand Control Turned OFF");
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
        let activePoints = 0;
        let sumX = 0;
        let sumY = 0;

        // Sample pixels with high-pass threshold to eliminate camera sensor grain
        for (let y = 4; y < 116; y += 2) {
          for (let x = 4; x < 156; x += 2) {
            const idx = (y * 160 + x) * 4;
            const diffR = Math.abs(data[idx] - prev[idx]);
            const diffG = Math.abs(data[idx + 1] - prev[idx + 1]);
            const diffB = Math.abs(data[idx + 2] - prev[idx + 2]);
            const totalDiff = diffR + diffG + diffB;

            // Genuine hand movement creates high luminance delta
            if (totalDiff > 42) {
              activePoints++;
              sumX += x;
              sumY += y;
            }
          }
        }

        const now = Date.now();

        // 🛑 1. Open Palm Hold / Sudden Freeze Gesture -> Stop AI
        if (activePoints > 420 && now - lastActionTimeRef.current > 700) {
          lastActionTimeRef.current = now;
          setDetectedGesture("STOP");
          toast.info("🛑 Gesture: AI Response Stopped");
          actionsRef.current.onStop?.();
        } 
        // 🎯 2. Hand Motion Tracking (Filtered above sensor noise)
        else if (activePoints >= 38) {
          const cx = sumX / activePoints;
          const cy = sumY / activePoints;

          // Track motion over a brief window for smooth physics
          motionHistoryRef.current.push({ x: cx, y: cy, time: now });
          if (motionHistoryRef.current.length > 6) {
            motionHistoryRef.current.shift();
          }

          if (lastCentroidYRef.current !== null && lastCentroidXRef.current !== null) {
            const deltaY = cy - lastCentroidYRef.current;
            const deltaX = cx - lastCentroidXRef.current;

            // 🌊 Continuous Smooth Scroll
            if (Math.abs(deltaY) >= 1.2) {
              const scrollSpeed = deltaY * 22;
              actionsRef.current.onSmoothScroll?.(scrollSpeed);
            }

            // 🚀 Distinct Swipe / Wave Actions (450ms cooldown)
            if (now - lastActionTimeRef.current > 450) {
              // ⬆️ Hand Move Up -> Scroll Up
              if (deltaY < -11 && Math.abs(deltaX) < 18) {
                lastActionTimeRef.current = now;
                setDetectedGesture("SCROLL_UP");
                actionsRef.current.onScrollUp?.();
              }
              // ⬇️ Hand Move Down -> Scroll Down
              else if (deltaY > 11 && Math.abs(deltaX) < 18) {
                lastActionTimeRef.current = now;
                setDetectedGesture("SCROLL_DOWN");
                actionsRef.current.onScrollDown?.();
              }
              // ↔️ Hand Swipe Left or Right -> New Chat
              else if (Math.abs(deltaX) > 22 && Math.abs(deltaY) < 15) {
                lastActionTimeRef.current = now;
                setDetectedGesture("NEW_CHAT");
                actionsRef.current.onNewChat?.();
              }
            }
          }

          lastCentroidYRef.current = cy;
          lastCentroidXRef.current = cx;
        } else {
          // Hand resting / out of view
          lastCentroidYRef.current = null;
          lastCentroidXRef.current = null;
          motionHistoryRef.current = [];
        }
      }

      prevFrameRef.current = new Uint8ClampedArray(data);
      animFrameRef.current = requestAnimationFrame(processFrame);
    };

    animFrameRef.current = requestAnimationFrame(processFrame);

    return () => {
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };
  }, [isActive]);

  return {
    isActive,
    detectedGesture,
    cursorPos: null,
    isPinching: false,
    isHolding: false,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

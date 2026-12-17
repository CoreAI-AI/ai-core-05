import { useEffect, useRef, useState, useCallback } from "react";
import { toast } from "sonner";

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
  const [trackingStatus, setTrackingStatus] = useState("Initializing camera...");
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [landmarks, setLandmarks] = useState<Array<{ x: number; y: number; z?: number }> | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const handsInstanceRef = useRef<any>(null);
  const isProcessingFrameRef = useRef(false);

  // Smoothing & Calibration Refs
  const emaXRef = useRef<number | null>(null);
  const emaYRef = useRef<number | null>(null);
  const lastActionTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number | null>(null);
  const isPinchingRef = useRef(false);
  const lastPinchTimeRef = useRef<number>(0);

  // 🎯 Real Element-Under-Finger Click Trigger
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

      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target instanceof HTMLButtonElement
      ) {
        target.focus();
      }
    } catch {}
  }, []);

  // 🛑 Stop Kinetic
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
    if (handsInstanceRef.current) {
      try {
        handsInstanceRef.current.close();
      } catch {}
      handsInstanceRef.current = null;
    }

    emaXRef.current = null;
    emaYRef.current = null;
    lastScrollYRef.current = null;
    isPinchingRef.current = false;
    isProcessingFrameRef.current = false;

    setCursorPos(null);
    setLandmarks(null);
    setIsPinching(false);
    setDetectedGesture(null);
    setIsActive(false);
    toast.info("Kinetic Air Gesture turned off");
  }, []);

  // 🚀 Start Kinetic with MediaPipe Hands
  const startKinetic = useCallback(async () => {
    try {
      setTrackingStatus("Requesting camera...");

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } },
          audio: false,
        });
      } catch {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      }
      streamRef.current = stream;

      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;
      video.width = 640;
      video.height = 480;
      video.style.position = "fixed";
      video.style.top = "-9999px";
      video.style.left = "-9999px";
      video.style.opacity = "0";
      document.body.appendChild(video);
      videoRef.current = video;

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(() => resolve()).catch(() => resolve());
        };
      });

      setTrackingStatus("Loading hand tracking...");

      // Load MediaPipe scripts if not loaded
      if (!(window as any).Hands) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js";
          script.crossOrigin = "anonymous";
          script.onload = resolve;
          script.onerror = reject;
          document.head.appendChild(script);
        });
      }

      const HandsClass = (window as any).Hands;
      if (!HandsClass) {
        toast.error("Failed to initialize MediaPipe library.");
        stopKinetic();
        return;
      }

      const hands = new HandsClass({
        locateFile: (file: string) => `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
      });

      hands.setOptions({
        maxNumHands: 1,
        modelComplexity: 1,
        minDetectionConfidence: 0.55,
        minTrackingConfidence: 0.55,
      });

      hands.onResults((results: any) => {
        isProcessingFrameRef.current = false;

        if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
          setTrackingStatus("Searching for hand...");
          setCursorPos(null);
          setLandmarks(null);
          setIsPinching(false);
          lastScrollYRef.current = null;
          return;
        }

        setTrackingStatus("Tracking active");
        const lm = results.multiHandLandmarks[0];
        setLandmarks(lm);

        const now = Date.now();
        const thumbTip = lm[4];
        const indexTip = lm[8];
        const middleTip = lm[12];
        const ringTip = lm[16];
        const pinkyTip = lm[20];
        const wrist = lm[0];

        // 1. MIRRORED EXPONENTIAL SMOOTHING CURSOR (Index Fingertip)
        // Scaled to active comfortable hand interaction box (0.15 to 0.85 normalized)
        const normX = Math.min(Math.max((indexTip.x - 0.15) / 0.7, 0), 1);
        const normY = Math.min(Math.max((indexTip.y - 0.15) / 0.7, 0), 1);

        const targetScreenX = (1 - normX) * window.innerWidth;
        const targetScreenY = normY * window.innerHeight;

        const alpha = 0.35; // Responsive yet jitter-free smoothing
        const smoothX = emaXRef.current === null ? targetScreenX : emaXRef.current + alpha * (targetScreenX - emaXRef.current);
        const smoothY = emaYRef.current === null ? targetScreenY : emaYRef.current + alpha * (targetScreenY - emaYRef.current);
        emaXRef.current = smoothX;
        emaYRef.current = smoothY;

        setCursorPos({ x: smoothX, y: smoothY });

        // Hand scale reference (wrist to index MCP joint distance)
        const handScale = Math.hypot(lm[5].x - wrist.x, lm[5].y - wrist.y) || 0.2;

        // 2. CALIBRATED PINCH TO CLICK
        const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y) / handScale;
        const isPinchingNow = pinchDist < 0.32; // Scale-invariant pinch threshold

        if (isPinchingNow) {
          setIsPinching(true);
          if (!isPinchingRef.current && now - lastPinchTimeRef.current > 450) {
            isPinchingRef.current = true;
            lastPinchTimeRef.current = now;
            setDetectedGesture("Pinch Click");
            dispatchRealClick(smoothX, smoothY);
          }
        } else {
          isPinchingRef.current = false;
          setIsPinching(false);
        }

        // 3. TWO-FINGER SCROLL GESTURE
        const isTwoFingerScroll =
          indexTip.y < lm[6].y &&
          middleTip.y < lm[10].y &&
          ringTip.y > lm[14].y &&
          pinkyTip.y > lm[18].y;

        if (isTwoFingerScroll) {
          const currentY = (indexTip.y + middleTip.y) / 2;
          if (lastScrollYRef.current !== null) {
            const deltaY = (currentY - lastScrollYRef.current) * window.innerHeight;
            if (Math.abs(deltaY) > 3) {
              actionsRef.current.onSmoothScroll?.(deltaY * 2.2);
              setDetectedGesture("Two-Finger Scroll");
            }
          }
          lastScrollYRef.current = currentY;
        } else {
          lastScrollYRef.current = null;
        }

        // 4. OPEN PALM (STOP ACTION)
        const isOpenPalm =
          indexTip.y < lm[6].y &&
          middleTip.y < lm[10].y &&
          ringTip.y < lm[14].y &&
          pinkyTip.y < lm[18].y &&
          !isPinchingNow;

        if (isOpenPalm && now - lastActionTimeRef.current > 1200) {
          lastActionTimeRef.current = now;
          setDetectedGesture("Open Palm (Stop)");
          actionsRef.current.onStop?.();
        }
      });

      handsInstanceRef.current = hands;

      // Safe Non-Blocking Frame Pipeline
      const processCameraFrame = async () => {
        if (!streamRef.current || !videoRef.current || videoRef.current.readyState < 2) {
          animFrameRef.current = requestAnimationFrame(processCameraFrame);
          return;
        }

        if (!isProcessingFrameRef.current && handsInstanceRef.current) {
          isProcessingFrameRef.current = true;
          try {
            await handsInstanceRef.current.send({ image: videoRef.current });
          } catch {
            isProcessingFrameRef.current = false;
          }
        }

        animFrameRef.current = requestAnimationFrame(processCameraFrame);
      };

      animFrameRef.current = requestAnimationFrame(processCameraFrame);
      setIsActive(true);
      toast.success("Kinetic Air Gesture Active! Show hand to camera.");
    } catch (err: any) {
      console.error("Kinetic Camera Init Error:", err);
      toast.error("Could not start camera. Please check camera permissions.");
      stopKinetic();
    }
  }, [dispatchRealClick, stopKinetic]);

  useEffect(() => {
    return () => {
      stopKinetic();
    };
  }, [stopKinetic]);

  return {
    isActive,
    trackingStatus,
    detectedGesture,
    cursorPos,
    landmarks,
    isPinching,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

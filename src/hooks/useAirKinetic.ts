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
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const handsInstanceRef = useRef<any>(null);

  // Motion & Coordinate Smoothing Refs
  const emaXRef = useRef<number | null>(null);
  const emaYRef = useRef<number | null>(null);
  const lastActionTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number | null>(null);
  const lastPalmXRef = useRef<number | null>(null);

  // Pinch State Refs
  const isPinchingRef = useRef(false);
  const lastPinchTimeRef = useRef<number>(0);

  // 🎯 Native Real Click Simulation (Dispatched exactly at element beneath finger)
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
    } catch {
      // Safe fallback
    }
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
    lastPalmXRef.current = null;
    isPinchingRef.current = false;
    setCursorPos(null);
    setIsPinching(false);
    setIsHolding(false);
    setDetectedGesture(null);
    setIsActive(false);
  }, []);

  // 🚀 Helper: Load MediaPipe Hands Scripts Dynamically
  const loadMediaPipeScripts = async (): Promise<boolean> => {
    if ((window as any).Hands) return true;

    return new Promise((resolve) => {
      const script = document.createElement("script");
      script.src = "https://cdn.jsdelivr.net/npm/@mediapipe/hands/hands.js";
      script.crossOrigin = "anonymous";
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.head.appendChild(script);
    });
  };

  // 🚀 Start Kinetic with MediaPipe 21 Landmarks
  const startKinetic = useCallback(async () => {
    try {
            let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "user",
            width: { ideal: 640 },
            height: { ideal: 480 },
            frameRate: { ideal: 30 },
          },
          audio: false,
        });
      } catch {
        // Fallback: Agar kisi device ka webcam strict resolution support na kare
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      }
      streamRef.current = stream;

      const video = document.createElement("video");
      video.playsInline = true;
      video.muted = true;
      video.autoplay = true;
      video.srcObject = stream;
      video.style.position = "fixed";
      video.style.top = "-9999px";
      video.style.left = "-9999px";
      video.style.width = "1px";
      video.style.height = "1px";
      video.style.opacity = "0";
      document.body.appendChild(video);
      videoRef.current = video;

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(() => resolve()).catch(() => resolve());
        };
      });

      await loadMediaPipeScripts();

      const HandsClass = (window as any).Hands;
      if (HandsClass) {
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
          if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
            setCursorPos(null);
            setIsPinching(false);
            lastScrollYRef.current = null;
            lastPalmXRef.current = null;
            return;
          }

          const lm = results.multiHandLandmarks[0];
          const now = Date.now();

          // 21 Landmarks References:
          // 0: Wrist, 4: Thumb Tip, 8: Index Tip, 12: Middle Tip, 16: Ring Tip, 20: Pinky Tip
          const indexTip = lm[8];
          const thumbTip = lm[4];
          const middleTip = lm[12];
          const ringTip = lm[16];
          const pinkyTip = lm[20];
          const palmCenter = lm[9];

          // 1. Mirrored Normalized Screen Mapping (Horizontal Mirroring for Natural Hand Mirror)
          const targetScreenX = (1 - indexTip.x) * window.innerWidth;
          const targetScreenY = indexTip.y * window.innerHeight;

          // Jitter-Free Exponential Moving Average (EMA)
          const alpha = 0.32;
          const smoothX = emaXRef.current === null ? targetScreenX : emaXRef.current + alpha * (targetScreenX - emaXRef.current);
          const smoothY = emaYRef.current === null ? targetScreenY : emaYRef.current + alpha * (targetScreenY - emaYRef.current);
          emaXRef.current = smoothX;
          emaYRef.current = smoothY;

          setCursorPos({ x: smoothX, y: smoothY });

          // 2. PINCH TO CLICK DETECTION (Distance between Thumb Tip and Index Tip)
          const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y);
          const isPinchingNow = pinchDist < 0.065;

          if (isPinchingNow) {
            setIsPinching(true);
            if (!isPinchingRef.current && now - lastPinchTimeRef.current > 450) {
              isPinchingRef.current = true;
              lastPinchTimeRef.current = now;
              dispatchRealClick(smoothX, smoothY);
              setDetectedGesture("PINCH_CLICK");
            }
          } else {
            isPinchingRef.current = false;
            setIsPinching(false);
          }

          // 3. OPEN PALM DETECTION (All 5 fingertips higher than their knuckles)
          const isOpenPalm =
            indexTip.y < lm[6].y &&
            middleTip.y < lm[10].y &&
            ringTip.y < lm[14].y &&
            pinkyTip.y < lm[18].y &&
            thumbTip.y < lm[2].y;

          if (isOpenPalm && now - lastActionTimeRef.current > 800) {
            lastActionTimeRef.current = now;
            setDetectedGesture("OPEN_PALM");
            actionsRef.current.onStop?.();
            return;
          }

          // 4. TWO-FINGER SCROLL GESTURE (Index & Middle extended, Ring & Pinky curled)
          const isTwoFingerScroll =
            indexTip.y < lm[6].y &&
            middleTip.y < lm[10].y &&
            ringTip.y > lm[14].y &&
            pinkyTip.y > lm[18].y;

          if (isTwoFingerScroll) {
            const currentY = (indexTip.y + middleTip.y) / 2;
            if (lastScrollYRef.current !== null) {
              const deltaY = (currentY - lastScrollYRef.current) * window.innerHeight;
              if (Math.abs(deltaY) > 2) {
                actionsRef.current.onSmoothScroll?.(deltaY * 1.8);
                setDetectedGesture("SCROLL");
              }
            }
            lastScrollYRef.current = currentY;
          } else {
            lastScrollYRef.current = null;
          }

          // 5. SWIPE LEFT / RIGHT DETECTION (Deliberate horizontal palm velocity)
          if (lastPalmXRef.current !== null) {
            const deltaPalmX = (palmCenter.x - lastPalmXRef.current) * window.innerWidth;
            if (Math.abs(deltaPalmX) > 42 && now - lastActionTimeRef.current > 700) {
              lastActionTimeRef.current = now;
              setDetectedGesture(deltaPalmX > 0 ? "SWIPE_RIGHT" : "SWIPE_LEFT");
              actionsRef.current.onNewChat?.();
            }
          }
          lastPalmXRef.current = palmCenter.x;
        });

        handsInstanceRef.current = hands;

        // Continuous Processing Loop
        const processCameraFrame = async () => {
          if (!streamRef.current || !videoRef.current || videoRef.current.readyState < 2) {
            animFrameRef.current = requestAnimationFrame(processCameraFrame);
            return;
          }
          try {
            await hands.send({ image: videoRef.current });
          } catch {}
          animFrameRef.current = requestAnimationFrame(processCameraFrame);
        };

        animFrameRef.current = requestAnimationFrame(processCameraFrame);
      }

      setIsActive(true);
    } catch (err) {
      console.error("Kinetic Camera Init Error:", err);
      setIsActive(false);
    }
  }, [dispatchRealClick]);

  useEffect(() => {
    return () => {
      stopKinetic();
    };
  }, [stopKinetic]);

  return {
    isActive,
    detectedGesture,
    cursorPos,
    isPinching,
    isHolding,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

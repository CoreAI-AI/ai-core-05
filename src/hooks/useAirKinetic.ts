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

export type FingerScanStatus = {
  thumb: boolean;
  index: boolean;
  middle: boolean;
  ring: boolean;
  pinky: boolean;
};

// 🔊 Gentle Biometric Audio Chime
const playScanChime = (frequency = 587.33) => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.18);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {}
};

export function useAirKinetic(actions: KineticActions) {
  const [isActive, setIsActive] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState("Camera chalu ho raha hai...");
  const [detectedGesture, setDetectedGesture] = useState<string | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [landmarks, setLandmarks] = useState<Array<{ x: number; y: number; z?: number }> | null>(null);
  const [isPinching, setIsPinching] = useState(false);

  // 🖐️ Sequential 5-Finger Biometric States
  const [isCalibrated, setIsCalibrated] = useState(false);
  const [activeScanStep, setActiveScanStep] = useState<number>(1); // 1 = Thumb, 2 = Index, 3 = Middle, 4 = Ring, 5 = Pinky
  const [scanStepProgress, setScanStepProgress] = useState<number>(0); // 0 to 100%
  const [scanProgress, setScanProgress] = useState<FingerScanStatus>({
    thumb: false,
    index: false,
    middle: false,
    ring: false,
    pinky: false,
  });

  const actionsRef = useRef(actions);
  useEffect(() => {
    actionsRef.current = actions;
  });

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const handsInstanceRef = useRef<any>(null);
  const isProcessingFrameRef = useRef(false);

  // Tracking & Frame Stabilization
  const emaXRef = useRef<number | null>(null);
  const emaYRef = useRef<number | null>(null);
  const lastActionTimeRef = useRef<number>(0);
  const lastScrollYRef = useRef<number | null>(null);
  const isPinchingRef = useRef(false);
  const lastPinchTimeRef = useRef<number>(0);
  const stepFramesCountRef = useRef(0);
  const activeStepRef = useRef(1);

  // 🎯 Real Element Click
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
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.pause();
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
    stepFramesCountRef.current = 0;
    activeStepRef.current = 1;

    setCursorPos(null);
    setLandmarks(null);
    setIsPinching(false);
    setDetectedGesture(null);
    setIsCalibrated(false);
    setActiveScanStep(1);
    setScanStepProgress(0);
    setScanProgress({ thumb: false, index: false, middle: false, ring: false, pinky: false });
    setIsActive(false);
    toast.info("Kinetic Air Gesture band kar diya gaya");
  }, []);

  // 🚀 Start Kinetic
  const startKinetic = useCallback(async () => {
    try {
      setTrackingStatus("Camera access maang rahe hain...");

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
      video.style.bottom = "0";
      video.style.right = "0";
      video.style.width = "2px";
      video.style.height = "2px";
      video.style.opacity = "0.01";
      video.style.pointerEvents = "none";
      video.style.zIndex = "-1";
      document.body.appendChild(video);
      videoRef.current = video;

      await new Promise<void>((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(() => resolve()).catch(() => resolve());
        };
      });

      setTrackingStatus("MediaPipe AI load ho raha hai...");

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
        toast.error("MediaPipe load nahi ho paya. Internet connection check karein.");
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
          setTrackingStatus("Right hand camera ke aage layein...");
          setCursorPos(null);
          setLandmarks(null);
          setIsPinching(false);
          lastScrollYRef.current = null;
          return;
        }

        const lm = results.multiHandLandmarks[0];
        setLandmarks(lm);

        const now = Date.now();
        const wrist = lm[0];
        const thumbTip = lm[4];
        const indexTip = lm[8];
        const middleTip = lm[12];
        const ringTip = lm[16];
        const pinkyTip = lm[20];

        // 🖐️ STEP-BY-STEP SEQUENTIAL 1ST TO 5TH FINGER BIOMETRIC SCAN
        if (activeStepRef.current <= 5) {
          const REQUIRED_FRAMES = 18; // ~0.6 second continuous stable detection
          const curStep = activeStepRef.current;

          let isCurrentFingerDetected = false;

          if (curStep === 1) {
            // 1st Finger: Thumb (Thumb tip extended outward from palm base)
            const thumbSpread = Math.hypot(thumbTip.x - lm[2].x, thumbTip.y - lm[2].y);
            isCurrentFingerDetected = thumbSpread > 0.12 && thumbTip.y < wrist.y + 0.15;
            setTrackingStatus("Step 1/5: 1st Finger (Angutha/Thumb 👍) scan ho raha hai...");
          } else if (curStep === 2) {
            // 2nd Finger: Index (Index tip above joint 6)
            isCurrentFingerDetected = indexTip.y < lm[6].y - 0.02;
            setTrackingStatus("Step 2/5: 2nd Finger (Pehli Ungli/Index ☝️) scan ho raha hai...");
          } else if (curStep === 3) {
            // 3rd Finger: Middle (Middle tip above joint 10)
            isCurrentFingerDetected = middleTip.y < lm[10].y - 0.02;
            setTrackingStatus("Step 3/5: 3rd Finger (Beech ki/Middle 🖕) scan ho raha hai...");
          } else if (curStep === 4) {
            // 4th Finger: Ring (Ring tip above joint 14)
            isCurrentFingerDetected = ringTip.y < lm[14].y - 0.02;
            setTrackingStatus("Step 4/5: 4th Finger (Teesri/Ring 💍) scan ho raha hai...");
          } else if (curStep === 5) {
            // 5th Finger: Pinky (Pinky tip above joint 18)
            isCurrentFingerDetected = pinkyTip.y < lm[18].y - 0.02;
            setTrackingStatus("Step 5/5: 5th Finger (Chhoti/Pinky 🤙) scan ho raha hai...");
          }

          if (isCurrentFingerDetected) {
            stepFramesCountRef.current += 1;
            const pct = Math.min(Math.round((stepFramesCountRef.current / REQUIRED_FRAMES) * 100), 100);
            setScanStepProgress(pct);

            if (stepFramesCountRef.current >= REQUIRED_FRAMES) {
              // Confirm current finger
              playScanChime(440 + curStep * 70); // Chime pitch badhega har finger ke sath
              setScanProgress((prev) => ({
                ...prev,
                ...(curStep === 1 && { thumb: true }),
                ...(curStep === 2 && { index: true }),
                ...(curStep === 3 && { middle: true }),
                ...(curStep === 4 && { ring: true }),
                ...(curStep === 5 && { pinky: true }),
              }));

              stepFramesCountRef.current = 0;
              setScanStepProgress(0);

              if (curStep < 5) {
                activeStepRef.current = curStep + 1;
                setActiveScanStep(curStep + 1);
              } else {
                activeStepRef.current = 6;
                setActiveScanStep(6);
                setIsCalibrated(true);
                playScanChime(880); // Final success chime
                toast.success("Right Hand Successfully Calibrated! Air Control ON ✓");
              }
            }
          } else {
            // Decay progress if finger lost
            stepFramesCountRef.current = Math.max(0, stepFramesCountRef.current - 1);
            setScanStepProgress(Math.round((stepFramesCountRef.current / REQUIRED_FRAMES) * 100));
          }

          return; // Calibration chalte waqt cursor move nahi hoga
        }

        // 🎯 CALIBRATION COMPLETE: AIR CONTROL ACTIVE
        setTrackingStatus("Air Control Active ✓");

        // Cursor coordinates (Index Tip landmark 8)
        const normX = Math.min(Math.max((indexTip.x - 0.15) / 0.7, 0), 1);
        const normY = Math.min(Math.max((indexTip.y - 0.15) / 0.7, 0), 1);

        const targetScreenX = (1 - normX) * window.innerWidth;
        const targetScreenY = normY * window.innerHeight;

        const alpha = 0.35;
        const smoothX = emaXRef.current === null ? targetScreenX : emaXRef.current + alpha * (targetScreenX - emaXRef.current);
        const smoothY = emaYRef.current === null ? targetScreenY : emaYRef.current + alpha * (targetScreenY - emaYRef.current);
        emaXRef.current = smoothX;
        emaYRef.current = smoothY;

        setCursorPos({ x: smoothX, y: smoothY });

        // Hand scale (wrist to index joint)
        const handScale = Math.hypot(lm[5].x - wrist.x, lm[5].y - wrist.y) || 0.2;

        // 🤏 PINCH CLICK (Thumb Tip + Index Tip)
        const pinchDist = Math.hypot(thumbTip.x - indexTip.x, thumbTip.y - indexTip.y) / handScale;
        const isPinchingNow = pinchDist < 0.32;

        if (isPinchingNow) {
          setIsPinching(true);
          if (!isPinchingRef.current && now - lastPinchTimeRef.current > 450) {
            isPinchingRef.current = true;
            lastPinchTimeRef.current = now;
            setDetectedGesture("Pinch Click");
            playScanChime(660);
            dispatchRealClick(smoothX, smoothY);
          }
        } else {
          isPinchingRef.current = false;
          setIsPinching(false);
        }

        // ✌️ TWO-FINGER SCROLL
        const isTwoFingerScroll =
          indexTip.y < lm[6].y &&
          middleTip.y < lm[10].y &&
          ringTip.y > lm[14].y &&
          pinkyTip.y > lm[18].y &&
          !isPinchingNow;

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

        // ✋ OPEN PALM STOP
        const isOpenPalm =
          indexTip.y < lm[6].y &&
          middleTip.y < lm[10].y &&
          ringTip.y < lm[14].y &&
          pinkyTip.y < lm[18].y &&
          !isPinchingNow;

        if (isOpenPalm && now - lastActionTimeRef.current > 1500) {
          lastActionTimeRef.current = now;
          setDetectedGesture("Open Palm (Stop)");
          actionsRef.current.onStop?.();
        }
      });

      handsInstanceRef.current = hands;

      const processCameraFrame = async () => {
        if (!streamRef.current || !videoRef.current || videoRef.current.readyState < 2) {
          animFrameRef.current = requestAnimationFrame(processCameraFrame);
          return;
        }

        if (handsInstanceRef.current && !isProcessingFrameRef.current) {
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
      toast.success("Kinetic Active! Camera ke aage Right hand layein.");
    } catch (err: any) {
      console.error("Kinetic Camera Init Error:", err);
      toast.error("Camera chalu nahi ho paya. Camera permissions allow karein.");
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
    isCalibrated,
    activeScanStep,
    scanStepProgress,
    scanProgress,
    toggleKinetic: isActive ? stopKinetic : startKinetic,
  };
}

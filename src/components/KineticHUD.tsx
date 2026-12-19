import React, { useEffect, useRef } from "react";
import { Hand, CheckCircle2, ShieldCheck, Sparkles } from "lucide-react";

export interface KineticHUDProps {
  isActive?: boolean;
  cursorPos?: { x: number; y: number } | null;
  isPinching?: boolean;
  detectedGesture?: string | null;
  landmarks?: Array<{ x: number; y: number; z?: number }> | null;
  trackingStatus?: string;
  isCalibrated?: boolean;
  scanProgress?: {
    thumb: boolean;
    index: boolean;
    middle: boolean;
    ring: boolean;
    pinky: boolean;
  };
  isJarvisActive?: boolean;
  liveTranscript?: string;
  onToggle?: () => void;
}

export function KineticHUD({
  isActive = false,
  cursorPos = null,
  isPinching = false,
  detectedGesture = null,
  landmarks = null,
  trackingStatus = "Searching for hand...",
  isCalibrated = false,
  scanProgress = { thumb: false, index: false, middle: false, ring: false, pinky: false },
  isJarvisActive = false,
  liveTranscript = "",
}: KineticHUDProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 🖐️ Draw 21 Hand Landmarks Skeleton
  useEffect(() => {
    if (!isActive || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!landmarks || landmarks.length < 21) {
      ctx.fillStyle = "rgba(14, 165, 233, 0.12)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],
      [0, 5], [5, 6], [6, 7], [7, 8],
      [0, 9], [9, 10], [10, 11], [11, 12],
      [0, 13], [13, 14], [14, 15], [15, 16],
      [0, 17], [17, 18], [18, 19], [19, 20],
      [5, 9], [9, 13], [13, 17],
    ];

    ctx.lineWidth = 2;
    ctx.strokeStyle = isPinching ? "#10b981" : isCalibrated ? "#06b6d4" : "rgba(245, 158, 11, 0.8)";

    connections.forEach(([i, j]) => {
      const p1 = landmarks[i];
      const p2 = landmarks[j];
      ctx.beginPath();
      ctx.moveTo((1 - p1.x) * canvas.width, p1.y * canvas.height);
      ctx.lineTo((1 - p2.x) * canvas.width, p2.y * canvas.height);
      ctx.stroke();
    });

    landmarks.forEach((pt, idx) => {
      ctx.beginPath();
      const x = (1 - pt.x) * canvas.width;
      const y = pt.y * canvas.height;
      ctx.arc(x, y, idx === 8 ? 4.5 : 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = idx === 8 ? "#38bdf8" : idx === 4 ? "#10b981" : "#ffffff";
      ctx.fill();
    });
  }, [landmarks, isActive, isPinching, isCalibrated]);

  return (
    <>
      {/* 🎯 1. VIRTUAL AIR CURSOR (Only after 5-Finger Calibration) */}
      {isActive && isCalibrated && cursorPos && (
        <div
          className="fixed pointer-events-none z-[99999] -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out"
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
          }}
        >
          <div
            className={`absolute -inset-3 rounded-full transition-all duration-150 ${
              isPinching
                ? "bg-emerald-500/40 scale-125 border border-emerald-400"
                : "bg-cyan-500/20 scale-100 border border-cyan-400/50"
            }`}
          />
          <div
            className={`w-4 h-4 rounded-full border-2 border-white shadow-[0_0_14px_rgba(14,165,233,0.9)] flex items-center justify-center ${
              isPinching ? "bg-emerald-400" : "bg-cyan-500"
            }`}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* 🖐️ 2. 5-FINGER BIOMETRIC SCANNING OVERLAY */}
      {isActive && (
        <div className="fixed bottom-20 right-4 z-[99990] bg-black/95 border border-cyan-500/40 rounded-2xl p-3 shadow-[0_8px_32px_rgba(0,0,0,0.8)] backdrop-blur-xl flex flex-col gap-2 animate-in fade-in slide-in-from-bottom-3 duration-200 w-52 sm:w-56">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-mono">
            <span className="flex items-center gap-1.5 font-semibold">
              <span className={`w-2 h-2 rounded-full ${landmarks ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
              {isCalibrated ? "Calibrated ✓" : "Scanning..."}
            </span>
            {detectedGesture && (
              <span className="text-[10px] bg-cyan-950/80 border border-cyan-500/30 px-1.5 py-0.5 rounded text-cyan-200">
                {detectedGesture}
              </span>
            )}
          </div>

          {/* Mini Skeleton Canvas */}
          <div className="relative w-full h-28 bg-zinc-950 rounded-xl overflow-hidden border border-white/10 flex items-center justify-center">
            <canvas ref={canvasRef} width={200} height={112} className="w-full h-full object-cover" />
            {!landmarks && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 text-zinc-400 text-[11px] gap-1">
                <Hand className="w-6 h-6 text-cyan-400 animate-bounce" />
                <span>Haath camera ke samne layein</span>
              </div>
            )}
          </div>

          {/* 5-Finger Scan Status Badges */}
          <div className="flex flex-col gap-1 pt-1 border-t border-white/10 text-[11px]">
            <div className="flex justify-between items-center text-zinc-300">
              <span>👍 Angutha (Thumb):</span>
              {scanProgress.thumb ? <span className="text-emerald-400 font-bold flex items-center gap-0.5">Scanned <CheckCircle2 className="w-3 h-3" /></span> : <span className="text-amber-400">Waiting...</span>}
            </div>
            <div className="flex justify-between items-center text-zinc-300">
              <span>☝️ Pehli Ungli (Index):</span>
              {scanProgress.index ? <span className="text-emerald-400 font-bold flex items-center gap-0.5">Scanned <CheckCircle2 className="w-3 h-3" /></span> : <span className="text-amber-400">Waiting...</span>}
            </div>
            <div className="flex justify-between items-center text-zinc-300">
              <span>🖕 Beech ki (Middle):</span>
              {scanProgress.middle ? <span className="text-emerald-400 font-bold flex items-center gap-0.5">Scanned <CheckCircle2 className="w-3 h-3" /></span> : <span className="text-amber-400">Waiting...</span>}
            </div>
            <div className="flex justify-between items-center text-zinc-300">
              <span>💍 Teesri (Ring):</span>
              {scanProgress.ring ? <span className="text-emerald-400 font-bold flex items-center gap-0.5">Scanned <CheckCircle2 className="w-3 h-3" /></span> : <span className="text-amber-400">Waiting...</span>}
            </div>
            <div className="flex justify-between items-center text-zinc-300">
              <span>🤙 Chhoti (Pinky):</span>
              {scanProgress.pinky ? <span className="text-emerald-400 font-bold flex items-center gap-0.5">Scanned <CheckCircle2 className="w-3 h-3" /></span> : <span className="text-amber-400">Waiting...</span>}
            </div>
          </div>

          {isCalibrated && (
            <div className="bg-emerald-950/80 border border-emerald-500/40 rounded-lg py-1 px-2 text-center text-emerald-300 text-[10px] font-medium flex items-center justify-center gap-1.5 animate-in zoom-in-95">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              <span>Air Cursor Ready! Move Index finger.</span>
            </div>
          )}
        </div>
      )}

      {/* 🎙️ 3. JARVIS LIVE SPEECH HUD */}
      {isJarvisActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[99998] pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/90 border border-emerald-500/40 text-emerald-300 shadow-[0_4px_20px_rgba(16,185,129,0.25)] backdrop-blur-md max-w-[88vw] sm:max-w-md">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-medium text-white/90 truncate">
              {liveTranscript ? `"${liveTranscript}"` : "Jarvis listening..."}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

import React, { useEffect, useRef } from "react";
import { Camera, Sparkles, EyeOff, Hand } from "lucide-react";

export interface KineticHUDProps {
  isActive?: boolean;
  cursorPos?: { x: number; y: number } | null;
  isPinching?: boolean;
  detectedGesture?: string | null;
  landmarks?: Array<{ x: number; y: number; z?: number }> | null;
  trackingStatus?: string;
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
  isJarvisActive = false,
  liveTranscript = "",
  onToggle,
}: KineticHUDProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 🖐️ Draw 21 Hand Landmarks Mesh on Mini PIP Canvas
  useEffect(() => {
    if (!isActive || !canvasRef.current) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    if (!landmarks || landmarks.length < 21) {
      // Draw radar scanning line when searching
      ctx.fillStyle = "rgba(14, 165, 233, 0.15)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Connect hand skeleton joints
    const connections = [
      [0, 1], [1, 2], [2, 3], [3, 4],       // Thumb
      [0, 5], [5, 6], [6, 7], [7, 8],       // Index
      [0, 9], [9, 10], [10, 11], [11, 12],   // Middle
      [0, 13], [13, 14], [14, 15], [15, 16], // Ring
      [0, 17], [17, 18], [18, 19], [19, 20], // Pinky
      [5, 9], [9, 13], [13, 17]              // Palm base
    ];

    ctx.lineWidth = 2;
    ctx.strokeStyle = isPinching ? "#10b981" : "rgba(14, 165, 233, 0.75)";

    connections.forEach(([i, j]) => {
      const p1 = landmarks[i];
      const p2 = landmarks[j];
      ctx.beginPath();
      // Mirror X coordinates on preview
      ctx.moveTo((1 - p1.x) * canvas.width, p1.y * canvas.height);
      ctx.lineTo((1 - p2.x) * canvas.width, p2.y * canvas.height);
      ctx.stroke();
    });

    // Draw landmark joints
    landmarks.forEach((pt, idx) => {
      ctx.beginPath();
      const x = (1 - pt.x) * canvas.width;
      const y = pt.y * canvas.height;
      ctx.arc(x, y, idx === 8 ? 4 : 2.5, 0, 2 * Math.PI);
      ctx.fillStyle = idx === 8 ? "#38bdf8" : idx === 4 ? "#10b981" : "#ffffff";
      ctx.fill();
    });
  }, [landmarks, isActive, isPinching]);

  return (
    <>
      {/* 🎯 1. VIRTUAL PRECISION AIR CURSOR */}
      {isActive && cursorPos && (
        <div
          className="fixed pointer-events-none z-[99999] -translate-x-1/2 -translate-y-1/2 transition-transform duration-75 ease-out"
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
          }}
        >
          {/* Outer Pulse Ring when Pinching */}
          <div
            className={`absolute -inset-3 rounded-full transition-all duration-150 ${
              isPinching
                ? "bg-emerald-500/40 scale-125 border border-emerald-400"
                : "bg-cyan-500/20 scale-100 border border-cyan-400/50"
            }`}
          />
          {/* Center Precision Aim Pointer */}
          <div
            className={`w-4 h-4 rounded-full border-2 border-white shadow-[0_0_14px_rgba(14,165,233,0.9)] flex items-center justify-center ${
              isPinching ? "bg-emerald-400" : "bg-cyan-500"
            }`}
          >
            <div className="w-1.5 h-1.5 rounded-full bg-white" />
          </div>
        </div>
      )}

      {/* 📹 2. MINI SKELETON CAMERA PIP PREVIEW (Bottom-Right) */}
      {isActive && (
        <div className="fixed bottom-24 right-4 z-[99990] bg-black/90 border border-cyan-500/40 rounded-xl p-2 shadow-[0_8px_32px_rgba(0,0,0,0.6)] backdrop-blur-md flex flex-col gap-1.5 animate-in fade-in slide-in-from-bottom-3 duration-200">
          <div className="flex items-center justify-between text-[11px] px-1 text-cyan-300 font-mono">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${landmarks ? "bg-emerald-400 animate-pulse" : "bg-amber-400"}`} />
              {trackingStatus}
            </span>
            {detectedGesture && (
              <span className="text-[10px] bg-cyan-950/80 border border-cyan-500/30 px-1.5 py-0.5 rounded text-cyan-200">
                {detectedGesture}
              </span>
            )}
          </div>

          <div className="relative w-36 h-28 bg-zinc-950 rounded-lg overflow-hidden border border-white/10 flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={144}
              height={112}
              className="w-full h-full object-cover"
            />
            {!landmarks && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-2 text-zinc-400 text-[10px]">
                <Hand className="w-5 h-5 text-cyan-400 mb-1 animate-bounce" />
                <span>Show hand to camera</span>
              </div>
            )}
          </div>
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
              {liveTranscript ? `"${liveTranscript}"` : "Jarvis listening... (speak softly or naturally)"}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

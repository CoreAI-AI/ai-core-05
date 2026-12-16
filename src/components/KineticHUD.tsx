import React from "react";

export interface KineticHUDProps {
  isActive?: boolean;
  cursorPos?: { x: number; y: number } | null;
  isPinching?: boolean;
  detectedGesture?: string | null;
  isJarvisActive?: boolean;
  liveTranscript?: string;
  onToggle?: () => void;
}

export function KineticHUD({
  isActive = false,
  cursorPos = null,
  isPinching = false,
  detectedGesture = null,
  isJarvisActive = false,
  liveTranscript = "",
}: KineticHUDProps) {
  return (
    <>
      {/* ✋ 1. KINETIC: Non-intrusive Magnetic Ring Cursor */}
      {isActive && cursorPos && (
        <div
          className="fixed pointer-events-none z-[99999] transition-transform duration-75 ease-out"
          style={{
            left: `${cursorPos.x}px`,
            top: `${cursorPos.y}px`,
            transform: "translate(-50%, -50%)",
          }}
        >
          {/* Outer Smooth Ring */}
          <div
            className={`rounded-full border-2 transition-all duration-150 flex items-center justify-center ${
              isPinching
                ? "w-7 h-7 border-emerald-400 bg-emerald-400/20 scale-90 shadow-[0_0_15px_rgba(52,211,153,0.8)]"
                : "w-9 h-9 border-cyan-400/90 bg-cyan-500/10 shadow-[0_0_12px_rgba(34,211,238,0.5)]"
            }`}
          >
            {/* Center Core Dot */}
            <div
              className={`rounded-full transition-all duration-150 ${
                isPinching ? "w-2.5 h-2.5 bg-emerald-400" : "w-1.5 h-1.5 bg-cyan-400"
              }`}
            />
          </div>

          {/* Gesture Notification Label */}
          {detectedGesture && (
            <div className="absolute top-10 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded bg-black/80 text-[10px] font-mono text-cyan-300 border border-cyan-500/30 whitespace-nowrap backdrop-blur-sm">
              {detectedGesture}
            </div>
          )}
        </div>
      )}

      {/* 🎙️ 2. JARVIS: Live Speech Transcript Pill (Shows what Jarvis hears in real time) */}
      {isJarvisActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[99998] pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/85 border border-emerald-500/40 text-emerald-300 shadow-[0_4px_20px_rgba(16,185,129,0.25)] backdrop-blur-md max-w-[85vw] sm:max-w-md">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span className="text-xs font-medium text-white/90 truncate">
              {liveTranscript ? (
                <span>"{liveTranscript}"</span>
              ) : (
                <span className="text-white/60">Jarvis listening... (speak softly or naturally)</span>
              )}
            </span>
          </div>
        </div>
      )}
    </>
  );
}

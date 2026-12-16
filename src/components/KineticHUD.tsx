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
  isJarvisActive = false,
  liveTranscript = "",
}: KineticHUDProps) {
  return (
    <>
      {/* ✋ Kinetic: Zero visual clutter on screen (no rings, no text) */}

      {/* 🎙️ Jarvis: Sirf live speech transcript pill jab Jarvis sun raha ho */}
      {isJarvisActive && (
        <div className="fixed top-3 left-1/2 -translate-x-1/2 z-[99998] pointer-events-none animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-black/90 border border-emerald-500/40 text-emerald-300 shadow-[0_4px_20px_rgba(16,185,129,0.25)] backdrop-blur-md max-w-[88vw] sm:max-w-md">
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

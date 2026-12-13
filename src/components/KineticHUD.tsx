import React from "react";
import { Eye, Hand, Sparkles } from "lucide-react";

interface KineticHUDProps {
  isActive: boolean;
  detectedGesture: string | null;
  onToggle: () => void;
}

export function KineticHUD({ isActive, detectedGesture, onToggle }: KineticHUDProps) {
  if (!isActive) return null;

  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col items-end gap-2 pointer-events-none select-none">
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/85 border border-cyan-500/60 shadow-[0_0_20px_rgba(6,182,212,0.4)] backdrop-blur-md">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500" />
        </span>
        <Eye className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
        <Hand className="h-3.5 w-3.5 text-cyan-400" />
        <span className="text-[11px] font-mono tracking-wider text-cyan-300 font-semibold uppercase">
          KINETIC GOD MODE
        </span>
      </div>

      {detectedGesture && (
        <div className="px-3 py-1 rounded-lg bg-cyan-950/90 border border-cyan-400/80 text-cyan-200 text-xs font-mono font-bold animate-bounce shadow-lg">
          {detectedGesture}
        </div>
      )}
    </div>
  );
}

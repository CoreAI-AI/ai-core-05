import React from "react";

interface KineticHUDProps {
  isActive: boolean;
  detectedGesture?: string | null;
  onToggle?: () => void;
  cursorPos?: { x: number; y: number } | null;
  isPinching?: boolean;
  isHolding?: boolean;
}

export function KineticHUD({
  isActive,
  cursorPos,
  isPinching = false,
  isHolding = false,
}: KineticHUDProps) {
  if (!isActive || !cursorPos) return null;

  return (
    <div
      className="pointer-events-none fixed z-[99999] transition-transform duration-75 ease-out"
      style={{
        left: `${cursorPos.x}px`,
        top: `${cursorPos.y}px`,
        transform: "translate(-2px, -2px)",
      }}
    >
      {/* 🎯 Futuristic Glowing Cyber Arrow Cursor */}
      <div className="relative">
        <svg
          className={`h-7 w-7 filter drop-shadow-[0_0_10px_hsl(var(--primary))] transition-transform duration-150 ${
            isPinching ? "scale-90" : isHolding ? "scale-110" : "scale-100"
          }`}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Arrow Body */}
          <path
            d="M3 3L10.07 20.97L12.58 13.42L20.13 10.91L3 3Z"
            className="fill-cyan-400/90 stroke-cyan-200 stroke-[1.5]"
          />
          {/* Core Accent Dot */}
          <circle cx="11.5" cy="11.5" r="1.5" className="fill-white animate-pulse" />
        </svg>

        {/* 💥 Expanding Tap/Click Ripple Ring on Pinch */}
        {isPinching && (
          <span className="absolute -left-2 -top-2 h-11 w-11 rounded-full border-2 border-cyan-400 bg-cyan-400/20 animate-ping" />
        )}

        {/* ⏳ Long Press Hold Indicator */}
        {isHolding && (
          <span className="absolute -left-3 -top-3 h-14 w-14 rounded-full border-2 border-dashed border-primary animate-spin" />
        )}
      </div>
    </div>
  );
}

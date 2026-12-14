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
        transform: "translate(-1px, -1px)",
      }}
    >
      {/* 🎯 Clean Standard OS Mouse Pointer (No Neon Glow, No Glitch) */}
      <div className="relative">
        <svg
          className={`h-6 w-6 transition-transform duration-100 select-none ${
            isPinching ? "scale-90" : "scale-100"
          }`}
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Crisp Classic OS Arrow Pointer */}
          <path
            d="M3 3L10.5 21L13.5 13.5L21 10.5L3 3Z"
            className="fill-white stroke-black stroke-[1.5]"
            strokeLinejoin="round"
          />
        </svg>

        {/* Click Feedback: Clean Minimal Press Dot (No Glow Ring) */}
        {isPinching && (
          <span className="absolute top-0.5 left-0.5 h-2 w-2 rounded-full bg-black/80 dark:bg-white/80" />
        )}
      </div>
    </div>
  );
}

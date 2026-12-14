import React from "react";

interface KineticHUDProps {
  isActive: boolean;
  detectedGesture: string | null;
  onToggle: () => void;
}

// 🔇 Completely silent & invisible — no texts or bouncing badges on screen
export function KineticHUD(_props: KineticHUDProps) {
  return null;
}

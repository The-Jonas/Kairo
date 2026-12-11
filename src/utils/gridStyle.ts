import type React from "react";
import type { KairoPreferences } from "../types/kairo";
import { isDarkColor } from "./appHelpers";

export function buildGridStyle(
  prefs: Pick<KairoPreferences, "gridStyle" | "gridSize" | "backgroundColor">,
  viewport: { scrollX: number; scrollY: number; zoom: number }
): React.CSSProperties | null {
  if (prefs.gridStyle === "none") return null;
  const dark = isDarkColor(prefs.backgroundColor);
  const baseSize = prefs.gridSize || 28;
  const SUBDIV = 5;
  const minStep = Math.max(12, baseSize * 0.5);

  // Adaptive infinite multi-scale grid (Miro-style):
  // Keep minorStep in [minStep, minStep * SUBDIV) across all zoom levels (1% -> 2000%+)
  let minorStep = baseSize * viewport.zoom;
  while (minorStep < minStep) minorStep *= SUBDIV;
  while (minorStep >= minStep * SUBDIV) minorStep /= SUBDIV;
  const majorStep = minorStep * SUBDIV;

  // Smooth fade progress [0..1] for seamless octave transitions with zero pop
  const progress = Math.max(
    0,
    Math.min(1, (minorStep - minStep) / (minStep * (SUBDIV - 1)))
  );

  const offsetX =
    (((viewport.scrollX * viewport.zoom) % majorStep) + majorStep) % majorStep;
  const offsetY =
    (((viewport.scrollY * viewport.zoom) % majorStep) + majorStep) % majorStep;

  if (prefs.gridStyle === "lines") {
    const rgb = dark ? "255, 255, 255" : "15, 23, 42";
    const majorAlpha = dark ? 0.12 : 0.095;
    const minorAlpha = majorAlpha * progress;
    const majorColor = `rgba(${rgb}, ${majorAlpha.toFixed(3)})`;
    const minorColor = `rgba(${rgb}, ${minorAlpha.toFixed(3)})`;

    return {
      backgroundImage: [
        `linear-gradient(to right, ${majorColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, ${majorColor} 1px, transparent 1px)`,
        `linear-gradient(to right, ${minorColor} 1px, transparent 1px)`,
        `linear-gradient(to bottom, ${minorColor} 1px, transparent 1px)`,
      ].join(", "),
      backgroundSize: `${majorStep}px ${majorStep}px, ${majorStep}px ${majorStep}px, ${minorStep}px ${minorStep}px, ${minorStep}px ${minorStep}px`,
      backgroundPosition: `${offsetX}px ${offsetY}px`,
    };
  }

  const rgb = dark ? "255, 255, 255" : "15, 23, 42";
  const majorAlpha = dark ? 0.26 : 0.22;
  const minorAlpha = majorAlpha * progress;
  const majorDot = `rgba(${rgb}, ${majorAlpha.toFixed(3)})`;
  const minorDot = `rgba(${rgb}, ${minorAlpha.toFixed(3)})`;
  const dotRadius = Math.max(1.2, Math.min(2.3, 1.35 + (baseSize - 28) * 0.014));

  return {
    backgroundImage: [
      `radial-gradient(circle, ${majorDot} ${dotRadius.toFixed(2)}px, transparent ${dotRadius.toFixed(2)}px)`,
      `radial-gradient(circle, ${minorDot} ${dotRadius.toFixed(2)}px, transparent ${dotRadius.toFixed(2)}px)`,
    ].join(", "),
    backgroundSize: `${majorStep}px ${majorStep}px, ${minorStep}px ${minorStep}px`,
    backgroundPosition: `${offsetX}px ${offsetY}px`,
  };
}

import React from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";

export type AnyElement = {
  id: string;
  type: string;
  isDeleted?: boolean;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: string;
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed" | "dotted";
  opacity?: number;
  fontSize?: number;
  fontFamily?: number;
  lineHeight?: number;
  text?: string;
  originalText?: string;
  link?: string | null;
  textAlign?: "left" | "center" | "right";
  verticalAlign?: "top" | "middle" | "bottom";
  containerId?: string | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  groupIds?: readonly string[];
  locked?: boolean;
  startArrowhead?: string | null;
  endArrowhead?: string | null;
  roundness?: { type: number; value?: number } | null;
  elbowed?: boolean;
  points?: readonly [number, number][];
  fileId?: string;
  scale?: [number, number];
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  version: number;
  versionNonce: number;
  updated?: number;
  customData?: Record<string, unknown>;
};

export const TEXT_AND_STROKE_COLORS = [
  // Row 1: Yellows, gold, white, peach
  "#fef08a",
  "#facc15",
  "#a16207",
  "#ffffff",
  "#fed7aa",
  // Row 2: Oranges, brown, light gray, pinks/corals
  "#fb923c",
  "#9a3412",
  "#e2e8f0",
  "#fecaca",
  "#f87171",
  // Row 3: Deep red, gray, greens
  "#b91c1c",
  "#94a3b8",
  "#a7f3d0",
  "#22c55e",
  "#15803d",
  // Row 4: Slate, blues, near-black
  "#475569",
  "#bfdbfe",
  "#60a5fa",
  "#2563eb",
  "#0f172a",
  // Row 5: Purples, pink, cyan
  "#ddd6fe",
  "#818cf8",
  "#6d28d9",
  "#f472b6",
  "#06b6d4",
];

export const FILL_COLORS = [
  "#ffffff",
  "#fef08a",
  "#facc15",
  "#fed7aa",
  "#fecaca",
  "#fbcfe8",
  "#ddd6fe",
  "#bfdbfe",
  "#a7f3d0",
  "#e2e8f0",
  "#fb923c",
  "#f87171",
  "#a855f7",
  "#60a5fa",
  "#22c55e",
  "#94a3b8",
  "#475569",
  "#1e293b",
  "#0f172a",
];

export const isLightHex = (hex: string): boolean => {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
};

export const ArrowheadIcon: React.FC<{
  value: string | null;
  side: "start" | "end";
  size?: "sm" | "lg";
}> = ({ value, side, size = "sm" }) => {
  const flip = side === "start";
  const w = size === "lg" ? 44 : 28;
  const h = size === "lg" ? 22 : 16;
  return (
    <svg
      width={w}
      height={h}
      viewBox="0 0 44 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    >
      {value === null && <line x1="6" y1="10" x2="38" y2="10" />}
      {value === "arrow" && (
        <>
          <line x1="6" y1="10" x2="36" y2="10" />
          <polyline points="27,4 36,10 27,16" />
        </>
      )}
      {value === "triangle" && (
        <>
          <line x1="6" y1="10" x2="26" y2="10" />
          <polygon points="26,4 37,10 26,16" fill="currentColor" />
        </>
      )}
      {value === "triangle_outline" && (
        <>
          <line x1="6" y1="10" x2="26" y2="10" />
          <polygon points="26,4 37,10 26,16" fill="none" />
        </>
      )}
      {(value === "circle" || value === "dot") && (
        <>
          <line x1="6" y1="10" x2="28" y2="10" />
          <circle cx="33" cy="10" r="4.5" fill="currentColor" />
        </>
      )}
      {value === "circle_outline" && (
        <>
          <line x1="6" y1="10" x2="28" y2="10" />
          <circle cx="33" cy="10" r="4.5" fill="none" />
        </>
      )}
      {value === "diamond" && (
        <>
          <line x1="6" y1="10" x2="24" y2="10" />
          <polygon points="24,10 31,4.5 38,10 31,15.5" fill="currentColor" />
        </>
      )}
      {value === "diamond_outline" && (
        <>
          <line x1="6" y1="10" x2="24" y2="10" />
          <polygon points="24,10 31,4.5 38,10 31,15.5" fill="none" />
        </>
      )}
      {value === "bar" && (
        <>
          <line x1="6" y1="10" x2="38" y2="10" />
          <line x1="30" y1="4" x2="30" y2="16" />
        </>
      )}
      {value === "crowfoot_many" && (
        <>
          <line x1="6" y1="10" x2="37" y2="10" />
          <polyline points="37,4.5 27,10 37,15.5" />
        </>
      )}
      {value === "crowfoot_one_or_many" && (
        <>
          <line x1="6" y1="10" x2="37" y2="10" />
          <line x1="25" y1="4.5" x2="25" y2="15.5" />
          <polyline points="37,4.5 28,10 37,15.5" />
        </>
      )}
      {value === "crowfoot_one" && (
        <>
          <line x1="6" y1="10" x2="38" y2="10" />
          <line x1="28" y1="4.5" x2="28" y2="15.5" />
          <line x1="33" y1="4.5" x2="33" y2="15.5" />
        </>
      )}
    </svg>
  );
};

export const StrokeStyleIcon: React.FC<{ styleType: "solid" | "dashed" | "dotted" }> = ({
  styleType,
}) => (
  <svg
    width="36"
    height="12"
    viewBox="0 0 38 12"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
  >
    {styleType === "solid" && <line x1="3" y1="6" x2="35" y2="6" />}
    {styleType === "dashed" && (
      <line x1="3" y1="6" x2="35" y2="6" strokeDasharray="6.5 5" />
    )}
    {styleType === "dotted" && (
      <line x1="3" y1="6" x2="35" y2="6" strokeDasharray="1.5 5.5" />
    )}
  </svg>
);

export interface ElementToolbarProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
  toolbarAtTop: boolean;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
  onStartCropImage?: (imageId: string) => void;
  onAddCommentAt?: (sceneX: number, sceneY: number) => void;
  onOpenCardDetails?: (cardId: string) => void;
  onFocusConnections?: (elementId: string) => void;
  focusActive?: boolean;
  extraSelectedCount?: number;
  onGroupRichTexts?: (groupId: string) => void;
  onUngroupRichTexts?: (groupIds: string[]) => void;
  onSyncRichTextLayers?: (direction: "back" | "backward" | "forward" | "front", ids: readonly string[]) => void;
}

export type OpenPopover =
  | "convert" | "arrowStart" | "arrowEnd" | "lineType" | "textFontSize" | "textColor" | "textAlign"
  | "textLists" | "textLineHeight" | "textHighlight" | "textBorder" | "strokeColor"
  | "fillColor" | "imageReplace" | "imageInfo" | "more" | null;

export interface ToolbarUi {
  openPopover: OpenPopover;
  setOpenPopover: React.Dispatch<React.SetStateAction<OpenPopover>>;
  naturalDims: { w: number; h: number } | null;
  setNaturalDims: React.Dispatch<React.SetStateAction<{ w: number; h: number } | null>>;
  replaceImgInputRef: React.RefObject<HTMLInputElement>;
}

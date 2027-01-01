import React from "react";

type IconProps = { size?: number };

const base = (size: number) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
});

/** Miro-style large geometric pointer cursor */
export const SelectToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M4.5 3.8 19.6 10.6l-6.4 2.1-2.5 6.8L4.5 3.8Z" />
  </svg>
);

/** Crisp full-bleed open hand / pan tool */
export const HandToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M18.5 11.2V6.4a1.5 1.5 0 0 0-3 0V11" />
    <path d="M15.5 10.5V4.6a1.5 1.5 0 0 0-3 0v5.9" />
    <path d="M12.5 10V5.6a1.5 1.5 0 0 0-3 0v7.8" />
    <path d="M9.5 13.4 7.6 11a1.55 1.55 0 0 0-2.5 1.85l3 5.25A5.8 5.8 0 0 0 13.1 21h1.1a5.3 5.3 0 0 0 5.3-5.3v-4.5a1.5 1.5 0 0 0-3 0" />
  </svg>
);

/** Miro-style "Formatos e Fluxos" (rounded doc with lines + crisp '+' badge) */
export const InsertBlocksToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M13 4.2H6.4A2.4 2.4 0 0 0 4 6.6v11A2.4 2.4 0 0 0 6.4 20h10.8a2.4 2.4 0 0 0 2.4-2.4v-6.4" />
    <path d="M8 9.6h5" />
    <path d="M8 13.1h7.6" />
    <path d="M8 16.6h5.5" />
    <path d="M18.5 3.2v5.4" />
    <path d="M15.8 5.9h5.4" />
  </svg>
);

/** Miro-style Templates bento grid */
export const TemplatesToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <rect x="3.5" y="4" width="17" height="16" rx="2.6" />
    <path d="M3.5 9.6h17" />
    <path d="M10.4 9.6V20" />
  </svg>
);

/** Miro-style Sticky Note with smooth curled bottom-right corner */
export const StickyNoteToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M5.8 3.6h12.4A2.2 2.2 0 0 1 20.4 5.8v8.4c0 .6-.25 1.2-.68 1.62l-3.9 3.9c-.42.43-1.02.68-1.62.68H5.8a2.2 2.2 0 0 1-2.2-2.2V5.8a2.2 2.2 0 0 1 2.2-2.2Z" />
    <path d="M14.2 20.2v-4.2a1.8 1.8 0 0 1 1.8-1.8h4.2" />
  </svg>
);

/** Miro-style classic serif T */
export const TextToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M4.5 7.4V4.5h15v2.9" />
    <path d="M12 4.5v15" />
    <path d="M8.5 19.5h7" />
  </svg>
);

/** Miro-style "Formas e linhas" (square, circle, triangle, diagonal arrow) */
export const ShapesToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <rect x="3.6" y="3.8" width="6.6" height="6.6" rx="1.2" />
    <circle cx="16.9" cy="7.1" r="3.4" />
    <path d="M6.9 13.4 10.6 20H3.2l3.7-6.6Z" />
    <path d="M13.6 19.8 19.8 13.6" />
    <path d="M15.4 13.6h4.4V18" />
  </svg>
);

/** Miro-style bold open-ended Pen nib (fills the button cleanly) */
export const PenToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M13.8 3.2 6.8 10.6c-.85.9-1.45 2-1.75 3.2L3.7 19.8l6-1.35c1.2-.3 2.3-.9 3.2-1.75l7.4-7" />
    <path d="M7.2 10.4 13.1 16.3" />
    <path d="M4.1 19.4 7.5 16" />
  </svg>
);

/** Miro-style bold open-ended chisel Highlighter */
export const HighlighterToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M14.2 3.2 8.8 8.6" />
    <path d="M20.6 9.6 15.2 15" />
    <path d="M8.3 8.1 15.7 15.5" />
    <path d="M9.1 9.1 6.2 12l5.6 5.6 2.9-2.9" />
    <path d="M6.6 12.4 3.6 17.8l2.5 2.5 5.3-3" />
  </svg>
);

/** Miro-style Smart Drawing (overlapping circle + rounded square + 4-point sparkle) */
export const SmartDrawingToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M13.6 8.2A5.8 5.8 0 1 0 8.2 15.8" />
    <rect x="10.2" y="10.2" width="10" height="10" rx="2.2" />
    <path d="M18.6 3.2v4.4" />
    <path d="M16.4 5.4h4.4" />
  </svg>
);

/** Faber-Castell style sleeve Eraser (center sleeve + rounded rubber ends) */
export const EraserToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <g transform="rotate(38 12 12)">
      <rect x="3.5" y="7.2" width="17" height="9.6" rx="4.5" />
      <path d="M8.5 7.2v9.6" />
      <path d="M15.5 7.2v9.6" />
    </g>
  </svg>
);

/** Faber-Castell style Precision Eraser + 3 crisp crumb dots */
export const PrecisionEraserToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <g transform="translate(-1.2 -1.6) rotate(38 12 12) scale(0.86)">
      <rect x="3.5" y="7.2" width="17" height="9.6" rx="4.5" />
      <path d="M8.5 7.2v9.6" />
      <path d="M15.5 7.2v9.6" />
    </g>
    <circle cx="15.8" cy="19.6" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="19.8" cy="19.6" r="1.15" fill="currentColor" stroke="none" />
    <circle cx="19.8" cy="15.8" r="1.15" fill="currentColor" stroke="none" />
  </svg>
);

/** Faber-Castell style Stroke Eraser passing over a wavy pen line */
export const StrokeEraserToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <g transform="translate(0.5 -2.4) rotate(36 12 11) scale(0.82)">
      <rect x="3.5" y="6.8" width="17" height="9.4" rx="4.4" />
      <path d="M8.5 6.8v9.4" />
      <path d="M15.5 6.8v9.4" />
    </g>
    <path d="M3 18.8c2.2-2.2 4.4-2.1 5 .2.6 2.2 3.4 1.6 6.5.1 2.5-1.2 4.8-1 6.3 1" />
  </svg>
);

/** Miro-style dashed Lasso loop with knot */
export const LassoToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <ellipse cx="12" cy="11" rx="8" ry="6.4" strokeDasharray="3.6 2.8" />
    <circle cx="7.8" cy="16.8" r="2" />
    <path d="M7.8 18.8v2.4" />
  </svg>
);

/** Miro-style Frame / Quadro with crisp extended corner ticks */
export const FrameToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M6.8 3.2v17.6" />
    <path d="M17.2 3.2v17.6" />
    <path d="M3.2 6.8h17.6" />
    <path d="M3.2 17.2h17.6" />
  </svg>
);

/** Miro-style Sticker circle with smooth peeled bottom-right corner & happy face */
export const StickersToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M12 20.6a8.6 8.6 0 1 1 8.6-8.6c0 1.8-.55 3.45-1.5 4.82l-2.28 2.28A8.55 8.55 0 0 1 12 20.6Z" />
    <path d="M20.2 14.2h-4a2 2 0 0 0-2 2v4" />
    <circle cx="9.1" cy="10" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="14.5" cy="10" r="1.05" fill="currentColor" stroke="none" />
    <path d="M9 13.6c.95 1.15 2.2 1.55 3.5 1.2" />
  </svg>
);

/** Miro-style Comment speech bubble with 3 centered dots */
export const CommentToolIcon: React.FC<IconProps> = ({ size = 23 }) => (
  <svg {...base(size)}>
    <path d="M12 3.8c4.75 0 8.6 3.45 8.6 7.7 0 4.25-3.85 7.7-8.6 7.7-1.2 0-2.35-.22-3.4-.65L4 20.2l1.35-3.85A7.25 7.25 0 0 1 3.4 11.5c0-4.25 3.85-7.7 8.6-7.7Z" />
    <circle cx="8.5" cy="11.5" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="12" cy="11.5" r="1.05" fill="currentColor" stroke="none" />
    <circle cx="15.5" cy="11.5" r="1.05" fill="currentColor" stroke="none" />
  </svg>
);

/** Miro-style smooth curved Undo arrow */
export const UndoToolIcon: React.FC<IconProps> = ({ size = 21 }) => (
  <svg {...base(size)}>
    <path d="M7.5 8 3.8 11.7l3.7 3.7" />
    <path d="M4.2 11.7h10.2a4.6 4.6 0 1 1 0 9.2h-2.2" />
  </svg>
);

/** Miro-style smooth curved Redo arrow */
export const RedoToolIcon: React.FC<IconProps> = ({ size = 21 }) => (
  <svg {...base(size)}>
    <path d="M16.5 8 20.2 11.7l-3.7 3.7" />
    <path d="M19.8 11.7H9.6a4.6 4.6 0 1 0 0 9.2h2.2" />
  </svg>
);

import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import { isLightHex } from "../element-toolbar/shared";

export type NoteSize = "S" | "M" | "L";
export type NoteShape = "square" | "rect";

export const NOTE_SIZES: Record<NoteSize, number> = { S: 150, M: 220, L: 310 };
export const NOTE_RECT_RATIO = 1.65;

export function noteDimensions(size: NoteSize, shape: NoteShape = "square") {
  const h = NOTE_SIZES[size];
  const w = shape === "rect" ? Math.round(h * NOTE_RECT_RATIO) : h;
  return { w, h };
}

/** Miro-inspired 4×5 sticky note color palette (pastels, vibrant tones, neutrals & charcoal). */
export const NOTE_COLORS = [
  "#fef08a", "#fde047", "#fed7aa", "#fb923c",
  "#fbcfe8", "#f472b6", "#fecaca", "#f87171",
  "#ddd6fe", "#a78bfa", "#bfdbfe", "#60a5fa",
  "#a5f3fc", "#22d3ee", "#bbf7d0", "#4ade80",
  "#f8fafc", "#cbd5e1", "#94a3b8", "#1e293b",
];

const CUSTOM_COLORS_KEY = "kairo_note_custom_colors";

export function loadCustomNoteColors(): string[] {
  try {
    const raw = localStorage.getItem(CUSTOM_COLORS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((c): c is string => typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c))
      : [];
  } catch {
    return [];
  }
}

export function saveCustomNoteColors(colors: string[]) {
  try {
    localStorage.setItem(CUSTOM_COLORS_KEY, JSON.stringify(colors.slice(-12)));
  } catch {
    // ignore storage quota
  }
}

export type NoteTag = { text: string; color: string };
type NoteKind = "sticky" | "pad";
export type NoteEl = {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  locked?: boolean;
  link?: string | null;
  backgroundColor?: string;
  strokeColor?: string;
  textAlign?: string;
  fontFamily?: number;
  fontSize?: number;
  lineHeight?: number;
  text?: string;
  originalText?: string;
  containerId?: string | null;
  groupIds?: readonly string[];
  version: number;
  versionNonce: number;
  boundElements?: readonly { id: string; type: string }[] | null;
  roundness?: { type: number } | null;
  fileId?: string;
  customData?: {
    kairoNote?: NoteKind;
    size?: NoteSize;
    shape?: NoteShape;
    color?: string;
    round?: boolean;
    fontMode?: "auto" | number;
    author?: boolean;
    tags?: NoteTag[];
    reactions?: Record<string, number>;
    title?: string;
    titleH?: number;
    [k: string]: unknown;
  };
};

export const noteKind = (el: NoteEl) => el.customData?.kairoNote;

/** Auto-contrast ink color for any sticky note background hex (including custom colors). */
export function noteTextColor(bgHex: string): string {
  return isLightHex(bgHex) ? "#0f172a" : "#f8fafc";
}

export function createStickyElements(
  x: number,
  y: number,
  color: string,
  size: NoteSize,
  placeholder: string,
  shape: NoteShape = "square",
  tags: NoteTag[] = [],
  round = false,
  customDims?: { w: number; h: number }
) {
  const { w, h } = customDims ?? noteDimensions(size, shape);
  const initialFontSize = Math.max(20, Math.floor(h * 0.44));
  return convertToExcalidrawElements([
    {
      type: "rectangle",
      x: x - w / 2,
      y: y - h / 2,
      width: w,
      height: h,
      backgroundColor: color,
      strokeColor: "transparent",
      strokeWidth: 1,
      fillStyle: "solid",
      roughness: 0,
      roundness: round ? { type: 3 } : null,
      customData: {
        kairoNote: "sticky",
        size,
        shape,
        fontMode: "auto",
        ...(tags.length > 0 ? { tags: tags.map((t) => ({ ...t })) } : {}),
      },
      label: {
        text: placeholder,
        fontSize: initialFontSize,
        fontFamily: FONT_FAMILY.Nunito,
        strokeColor: noteTextColor(color),
      },
    } as never,
  ]);
}

/** Notes (or a pad) in the current selection; null when the selection is something else. */
export function getNoteSelection(elements: readonly NoteEl[], selectedIds: readonly string[]) {
  const sel = new Set(selectedIds);
  const live = elements.filter((e) => !e.isDeleted);
  const picked = live.filter((e) => sel.has(e.id));
  if (picked.length === 0) return null;
  const stickies = picked.filter((e) => noteKind(e) === "sticky");
  if (stickies.length && stickies.length === picked.filter((e) => e.type !== "text").length) {
    return { kind: "sticky" as const, targets: stickies };
  }
  const groups = new Set(picked.flatMap((e) => e.groupIds ?? []));
  const pads = live.filter(
    (e) => noteKind(e) === "pad" && (sel.has(e.id) || e.groupIds?.some((g) => groups.has(g)))
  );
  if (
    pads.length === 1 &&
    picked.every((p) => p.id === pads[0].id || p.groupIds?.some((g) => pads[0].groupIds?.includes(g)))
  ) {
    return { kind: "pad" as const, targets: pads };
  }
  return null;
}

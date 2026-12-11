import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";

export type NoteSize = "S" | "M" | "L";
export const NOTE_SIZES: Record<NoteSize, number> = { S: 140, M: 220, L: 320 };
export const NOTE_COLORS = [
  "#fef08a", "#fde047", "#fed7aa", "#fb923c", "#fecaca", "#fda4af",
  "#fbcfe8", "#f0abfc", "#ddd6fe", "#bfdbfe", "#93c5fd", "#a5f3fc",
  "#bbf7d0", "#86efac", "#e2e8f0", "#1e293b",
];

export type NoteTag = { text: string; color: string };
type NoteKind = "sticky" | "pad";
export type NoteEl = {
  id: string; type: string; x: number; y: number; width: number; height: number;
  isDeleted?: boolean; locked?: boolean; link?: string | null;
  backgroundColor?: string; textAlign?: string; fontFamily?: number; fontSize?: number;
  lineHeight?: number; text?: string; originalText?: string; containerId?: string | null;
  groupIds?: readonly string[]; version: number; versionNonce: number;
  boundElements?: readonly { id: string; type: string }[] | null;
  roundness?: { type: number } | null; fileId?: string;
  customData?: { kairoNote?: NoteKind; size?: NoteSize; color?: string; round?: boolean;
    author?: boolean; tags?: NoteTag[]; reactions?: Record<string, number>; [k: string]: unknown };
};

export const noteKind = (el: NoteEl) => el.customData?.kairoNote;
const darkText = (c: string) => (c === "#1e293b" ? "#f8fafc" : "#0f172a");

export function createStickyElements(
  x: number, y: number, color: string, size: NoteSize, placeholder: string, round = true
) {
  const s = NOTE_SIZES[size];
  return convertToExcalidrawElements([
    {
      type: "rectangle", x: x - s / 2, y: y - s / 2, width: s, height: s,
      backgroundColor: color, strokeColor: "transparent", strokeWidth: 1,
      fillStyle: "solid", roughness: 0, roundness: round ? { type: 3 } : null,
      customData: { kairoNote: "sticky", size },
      label: { text: placeholder, fontSize: 18, fontFamily: FONT_FAMILY.Nunito, strokeColor: darkText(color) },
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
  const pads = live.filter((e) => noteKind(e) === "pad" && (sel.has(e.id) || e.groupIds?.some((g) => groups.has(g))));
  if (pads.length === 1 && picked.every((p) => p.id === pads[0].id || p.groupIds?.some((g) => pads[0].groupIds?.includes(g)))) {
    return { kind: "pad" as const, targets: pads };
  }
  return null;
}

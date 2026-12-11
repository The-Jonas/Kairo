import type { NoteEl } from "./noteModel";

const U = "̲"; // combining low line
const S = "̶"; // combining long stroke overlay
// shortcut: Excalidraw text has a single style; underline/strike are Unicode combining marks, upgrade needs a custom text layer.

export type MarkKind = "underline" | "strike";
const MARK: Record<MarkKind, string> = { underline: U, strike: S };

export const hasMark = (text: string, k: MarkKind) => text.includes(MARK[k]);

export function toggleMark(text: string, k: MarkKind) {
  const m = MARK[k];
  if (text.includes(m)) return text.split(m).join("");
  return Array.from(text).map((c) => (/\s/.test(c) ? c : c + m)).join("");
}

export type ListMode = "bullet" | "numbered";
const LIST_RE = /^\s*(?:•|\d+\.)\s+/;

export function currentList(text: string): ListMode | null {
  if (/^•\s/.test(text)) return "bullet";
  if (/^\d+\.\s/.test(text)) return "numbered";
  return null;
}

/** Applies the list style, or removes it when the text already has that style. */
export function toggleList(text: string, mode: ListMode) {
  const same = currentList(text) === mode;
  return text
    .split("\n")
    .map((l, i) => {
      const clean = l.replace(LIST_RE, "");
      if (same) return clean;
      return mode === "bullet" ? `• ${clean}` : `${i + 1}. ${clean}`;
    })
    .join("\n");
}

export const textPatch = (t: string): Partial<NoteEl> => ({ text: t, originalText: t });

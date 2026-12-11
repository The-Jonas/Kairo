import { CaptureUpdateAction, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { noteKind, type NoteEl } from "./noteModel";

const ctx = document.createElement("canvas").getContext("2d")!;
const PAD = 12;
const MIN = 12;
const lastKey = new Map<string, string>();
// Box geometry before an edit starts: Excalidraw grows the container while typing, Miro shrinks the font instead.
const restBox = new Map<string, { x: number; y: number; width: number; height: number }>();

function wrap(raw: string, size: number, family: string, maxW: number): string[] {
  ctx.font = `${size}px ${family}`;
  const w = (s: string) => ctx.measureText(s).width;
  const out: string[] = [];
  for (const para of raw.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (w(test) <= maxW) { line = test; continue; }
      if (line) out.push(line);
      let rest = word;
      while (w(rest) > maxW && rest.length > 1) {
        let i = rest.length - 1;
        while (i > 1 && w(rest.slice(0, i)) > maxW) i--;
        out.push(rest.slice(0, i));
        rest = rest.slice(i);
      }
      line = rest;
    }
    out.push(line);
  }
  return out;
}

/** Largest font size (MIN..30% of height) whose wrapped text fits inside the note. */
function bestFit(raw: string, family: string, lh: number, boxW: number, boxH: number) {
  const availW = boxW - PAD * 2, availH = boxH - PAD * 2;
  let lo = MIN, hi = Math.max(MIN, Math.floor(boxH * 0.3));
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (wrap(raw, mid, family, availW).length * mid * lh <= availH) lo = mid; else hi = mid - 1;
  }
  return { size: lo, lines: wrap(raw, lo, family, availW) };
}

/** Auto-shrink/grow the text of every sticky note to fill it, like Miro. Not recorded in undo history. */
export function fitStickyNotes(api: ExcalidrawImperativeAPI) {
  const els = api.getSceneElements() as unknown as NoteEl[];
  if (!els.some((e) => noteKind(e) === "sticky")) return;
  const editingId = api.getAppState().editingTextElement?.id;
  const byId = new Map(els.map((e) => [e.id, e]));
  const patches = new Map<string, Partial<NoteEl>>();

  for (const box of els) {
    if (box.isDeleted || noteKind(box) !== "sticky") continue;
    const ref = box.boundElements?.find((b) => b.type === "text");
    const tx = ref && byId.get(ref.id);
    if (!tx || tx.isDeleted) continue;
    const raw = tx.originalText ?? tx.text ?? "";
    const editing = tx.id === editingId;
    if (!editing) restBox.set(box.id, { x: box.x, y: box.y, width: box.width, height: box.height });
    const rest = editing ? restBox.get(box.id) : undefined;
    if (rest && (rest.width !== box.width || rest.height !== box.height)) patches.set(box.id, rest);
    const bw = rest?.width ?? box.width, bh = rest?.height ?? box.height;
    const va = (tx as { verticalAlign?: string }).verticalAlign ?? "middle";
    const key = `${raw}|${bw}|${bh}|${tx.fontFamily}|${va}`;
    if (!editing && lastKey.get(tx.id) === key) continue;
    const family = Object.entries(FONT_FAMILY).find(([, v]) => v === tx.fontFamily)?.[0] ?? "Nunito";
    const lh = tx.lineHeight || 1.25;
    const { size, lines } = bestFit(raw, family, lh, bw, bh);
    if (editing) {
      // Excalidraw doesn't restyle the open editor when fontSize changes, so do it by hand.
      const ta = document.querySelector<HTMLTextAreaElement>("textarea.excalidraw-wysiwyg");
      if (ta) ta.style.fontSize = `${size * api.getAppState().zoom.value}px`;
      if (tx.fontSize !== size) patches.set(tx.id, { fontSize: size });
      continue;
    }
    lastKey.set(tx.id, key);
    const h = lines.length * size * lh;
    patches.set(tx.id, {
      fontSize: size, text: lines.join("\n"), originalText: raw, width: box.width - 10, height: h,
      x: box.x + 5,
      y: va === "top" ? box.y + PAD : va === "bottom" ? box.y + box.height - h - PAD : box.y + (box.height - h) / 2,
    });
  }
  if (!patches.size) return;
  api.updateScene({
    elements: els.map((e) => {
      const p = patches.get(e.id);
      return p ? { ...e, ...p, version: e.version + 1, versionNonce: Math.floor(Math.random() * 2e9) } : e;
    }) as never,
    captureUpdate: CaptureUpdateAction.NEVER,
  });
}

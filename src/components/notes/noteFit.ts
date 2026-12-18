import { CaptureUpdateAction, FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { noteKind, type NoteEl } from "./noteModel";

const ctx = document.createElement("canvas").getContext("2d")!;
const PAD = 14;
const MIN = 11;
const lastKey = new Map<string, string>();
// Box geometry before an edit starts: Excalidraw grows the container while typing, Miro shrinks the font instead.
const restBox = new Map<string, { x: number; y: number; width: number; height: number }>();

function wrap(raw: string, size: number, family: string, maxW: number): { lines: string[]; splitWord: boolean } {
  ctx.font = `${size}px ${family}`;
  const w = (s: string) => ctx.measureText(s).width;
  const out: string[] = [];
  let splitWord = false;
  for (const para of raw.split("\n")) {
    let line = "";
    for (const word of para.split(" ")) {
      const test = line ? `${line} ${word}` : word;
      if (w(test) <= maxW) {
        line = test;
        continue;
      }
      if (line) out.push(line);
      let rest = word;
      if (w(rest) > maxW && rest.length > 1) splitWord = true;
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
  return { lines: out, splitWord };
}

/**
 * Largest font size (MIN..48% of box height, no artificial 60px cap!) whose wrapped text
 * fits cleanly inside the note without mid-word breaks — just like Miro.
 */
function bestFit(
  raw: string,
  family: string,
  lh: number,
  boxW: number,
  boxH: number,
  bottomPad: number
) {
  const availW = Math.max(24, boxW - PAD * 2);
  const availH = Math.max(24, boxH - PAD - bottomPad);
  let lo = MIN;
  // Scale maximum font size directly with note height (like Miro: short words fill big notes boldly!)
  let hi = Math.max(MIN, Math.floor(Math.min(availH / lh, boxH * 0.46)));
  const sample = raw.trim().length > 0 ? raw : "Ag";
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    const { lines, splitWord } = wrap(sample, mid, family, availW);
    if (!splitWord && lines.length * mid * lh <= availH) lo = mid;
    else hi = mid - 1;
  }
  return { size: lo, lines: wrap(raw, lo, family, availW).lines };
}

function applyTextareaLayout(
  ta: HTMLTextAreaElement,
  size: number,
  lh: number,
  linesCount: number,
  box: { x: number; y: number; width: number; height: number },
  va: string,
  textAlign: string,
  bottomPad: number,
  st: { zoom: { value: number }; scrollX: number; scrollY: number; offsetLeft: number; offsetTop: number }
) {
  const z = st.zoom.value;
  const h = Math.max(size * lh, linesCount * size * lh);
  const topY =
    va === "top"
      ? box.y + PAD
      : va === "bottom"
        ? box.y + box.height - h - bottomPad
        : box.y + (box.height - bottomPad + PAD - h) / 2;
  const wScene = Math.max(20, box.width - PAD * 1.4);
  const parentRect = ta.offsetParent?.getBoundingClientRect();
  const screenLeft = st.offsetLeft + (box.x + PAD * 0.7 + st.scrollX) * z;
  const screenTop = st.offsetTop + (topY + st.scrollY) * z;

  ta.style.transform = "none";
  ta.style.fontSize = `${size * z}px`;
  ta.style.lineHeight = `${size * z * lh}px`;
  ta.style.width = `${wScene * z}px`;
  ta.style.maxWidth = `${wScene * z}px`;
  ta.style.height = `${(h + 10) * z}px`;
  ta.style.maxHeight = `${Math.max(24, box.height - bottomPad) * z}px`;
  ta.style.left = `${screenLeft - (parentRect?.left ?? 0)}px`;
  ta.style.top = `${screenTop - (parentRect?.top ?? 0)}px`;
  ta.style.textAlign = textAlign || "center";
  ta.style.whiteSpace = "pre-wrap";
  ta.style.wordBreak = "break-word";
  ta.style.overflow = "hidden";
}

/**
 * Auto-shrink/grow the text of every sticky note in "auto" fontMode so it always occupies
 * maximum space and shrinks live as you type — even on brand-new empty notes before commit!
 */
export function fitStickyNotes(api: ExcalidrawImperativeAPI, liveText?: string) {
  const els = api.getSceneElements() as unknown as NoteEl[];
  if (!els.some((e) => !e.isDeleted && noteKind(e) === "sticky")) return;
  const st = api.getAppState();
  const editingEl = st.editingTextElement as unknown as NoteEl | null;
  const editingId = editingEl?.id;
  const byId = new Map(els.map((e) => [e.id, e]));
  const patches = new Map<string, Partial<NoteEl>>();

  for (const box of els) {
    if (box.isDeleted || noteKind(box) !== "sticky") continue;
    const fontMode = box.customData?.fontMode ?? "auto";
    if (fontMode !== "auto") continue;

    // Also match `editingEl` directly by `containerId` so brand-new empty sticky notes
    // (whose boundElements aren't committed yet during first edit) auto-size live too!
    const ref = box.boundElements?.find((b) => b.type === "text");
    const boundTx = ref ? byId.get(ref.id) : undefined;
    const isNewEditingForBox = Boolean(editingEl && editingEl.containerId === box.id);
    const tx = (boundTx && !boundTx.isDeleted ? boundTx : undefined) ?? (isNewEditingForBox ? editingEl! : undefined);
    if (!tx || tx.isDeleted) continue;

    const editing = tx.id === editingId || isNewEditingForBox;
    const ta = editing
      ? document.querySelector<HTMLTextAreaElement>("textarea.excalidraw-wysiwyg")
      : null;

    const raw =
      editing && typeof liveText === "string"
        ? liveText
        : editing && ta
          ? ta.value
          : (tx.originalText ?? tx.text ?? "");

    if (!editing) {
      restBox.set(box.id, { x: box.x, y: box.y, width: box.width, height: box.height });
    }
    const rest = editing ? restBox.get(box.id) : undefined;
    if (rest && (rest.width !== box.width || rest.height !== box.height)) {
      patches.set(box.id, rest);
    }

    const geom = rest ?? { x: box.x, y: box.y, width: box.width, height: box.height };
    const hasChips = Boolean(box.customData?.author || box.customData?.tags?.length);
    const bottomPad = hasChips ? 32 : PAD;
    const va = (tx as { verticalAlign?: string }).verticalAlign ?? "middle";
    const key = `${raw}|${geom.width}|${geom.height}|${tx.fontFamily}|${va}|${bottomPad}`;
    if (!editing && lastKey.get(tx.id) === key) continue;

    const family =
      Object.entries(FONT_FAMILY).find(([, v]) => v === tx.fontFamily)?.[0] ?? "Nunito";
    const lh = tx.lineHeight || 1.25;
    const { size, lines } = bestFit(raw, family, lh, geom.width, geom.height, bottomPad);

    if (editing) {
      if (ta) {
        const align = tx.textAlign ?? "center";
        applyTextareaLayout(ta, size, lh, lines.length, geom, va, align, bottomPad, st);
        requestAnimationFrame(() => {
          const liveTa = document.querySelector<HTMLTextAreaElement>("textarea.excalidraw-wysiwyg");
          if (!liveTa) return;
          const freshSt = api.getAppState();
          applyTextareaLayout(liveTa, size, lh, lines.length, geom, va, align, bottomPad, freshSt);
        });
      }
      if (byId.has(tx.id) && tx.fontSize !== size) {
        patches.set(tx.id, { fontSize: size });
      }
      continue;
    }

    lastKey.set(tx.id, key);
    const h = Math.max(size * lh, lines.length * size * lh);
    const topY =
      va === "top"
        ? geom.y + PAD
        : va === "bottom"
          ? geom.y + geom.height - h - bottomPad
          : geom.y + (geom.height - bottomPad + PAD - h) / 2;

    patches.set(tx.id, {
      fontSize: size,
      text: lines.join("\n"),
      originalText: raw,
      width: Math.max(20, geom.width - PAD * 1.4),
      height: h,
      x: geom.x + PAD * 0.7,
      y: topY,
    });
  }

  if (!patches.size) return;
  api.updateScene({
    elements: els.map((e) => {
      const p = patches.get(e.id);
      return p
        ? { ...e, ...p, version: e.version + 1, versionNonce: Math.floor(Math.random() * 2e9) }
        : e;
    }) as never,
    captureUpdate: CaptureUpdateAction.NEVER,
  });
}

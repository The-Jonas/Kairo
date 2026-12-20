import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Ban,
  Bold,
  Check,
  ChevronDown,
  Copy,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  MoveVertical,
  PaintBucket,
  RotateCw,
  Square,
  Strikethrough,
  Trash2,
  Underline,
} from "lucide-react";
import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { KairoRichText } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";
import { computeSnap, type SnapBox, type SnapGuideLine } from "../utils/snapGuides";
import { computeFloatingBarPosition, getElementsScreenBox } from "../utils/floatingBarPosition";
import {
  getAttachableCenter,
  transformExcalidrawElWithImage,
  type AttachableExcalidrawEl,
  type ImageRect,
} from "../utils/imageAttachment";
import {
  isCardinalAngle,
  normalizeDegrees,
  rotatePointAround,
  snapAngleDegrees,
} from "../utils/rotation";

export const KAIRO_FONTS = [
  "Inter",
  "Noto Sans",
  "Roboto",
  "Open Sans",
  "Poppins",
  "Montserrat",
  "Fredoka",
  "Playfair Display",
  "Merriweather",
  "Lora",
  "Abril Fatface",
  "JetBrains Mono",
  "Fira Code",
  "Caveat",
  "Patrick Hand",
  "Permanent Marker",
];

export const MIRO_FONT_SIZES = [10, 12, 14, 18, 24, 36, 48, 64, 80, 144, 288] as const;

const TEXT_COLORS = [
  "#fef08a", "#facc15", "#a16207", "#ffffff", "#fed7aa",
  "#fb923c", "#9a3412", "#e2e8f0", "#fecaca", "#f87171",
  "#b91c1c", "#94a3b8", "#a7f3d0", "#22c55e", "#15803d",
  "#475569", "#bfdbfe", "#60a5fa", "#2563eb", "#0f172a",
  "#ddd6fe", "#818cf8", "#a855f7", "#f472b6", "#06b6d4",
];

const HIGHLIGHT_COLORS = [
  "#fef08a", "#fed7aa", "#fecaca", "#fbcfe8", "#ddd6fe",
  "#bfdbfe", "#bbf7d0", "#99f6e4", "#e2e8f0", "#1e293b",
];

interface RichTextLayerProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  items: KairoRichText[];
  selectedId: string | null;
  multiSelectedIds?: string[];
  autoEditId?: string | null;
  onAutoEditConsumed?: () => void;
  interactive?: boolean;
  darkBg?: boolean;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  toolbarAtTop: boolean;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<KairoRichText>) => void;
  onDuplicate: (id: string, at?: { x: number; y: number }) => string | void;
  onDelete: (id: string) => void;
}

function isHtmlEmpty(html: string): boolean {
  const plain = html
    .replace(/<br\s*\/?>/gi, "")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
  return plain.length === 0;
}

function rgbToHex(rgb: string): string | null {
  const m = rgb.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!m) return rgb.startsWith("#") ? rgb : null;
  return (
    "#" +
    [Number(m[1]), Number(m[2]), Number(m[3])]
      .map((n) => n.toString(16).padStart(2, "0"))
      .join("")
  );
}

type ConnectorSide = "top" | "right" | "bottom" | "left";

type ExEl = {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  backgroundColor?: string;
  isDeleted?: boolean;
  containerId?: string | null;
  boundElements?: readonly { id: string; type: string }[] | null;
  points?: readonly [number, number][];
  endBinding?: unknown;
  version?: number;
  versionNonce?: number;
  updated?: number;
  customData?: Record<string, unknown>;
};

/** True if an opaque Excalidraw element (image, filled shape, or native text) covers (sx, sy). */
function isPointCoveredByOpaqueExcalidraw(
  api: ExcalidrawImperativeAPI | null,
  sx: number,
  sy: number
): boolean {
  if (!api) return false;
  const els = api.getSceneElements() as unknown as ExEl[];
  for (let i = els.length - 1; i >= 0; i--) {
    const el = els[i];
    if (el.isDeleted || el.containerId) continue;
    const isOpaque =
      el.type === "image" ||
      el.type === "text" ||
      ((el.type === "rectangle" || el.type === "ellipse" || el.type === "diamond") &&
        Boolean(el.backgroundColor) &&
        el.backgroundColor !== "transparent");
    if (!isOpaque) continue;

    let lx = sx;
    let ly = sy;
    if (el.angle) {
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      const cos = Math.cos(-el.angle);
      const sin = Math.sin(-el.angle);
      const dx = sx - cx;
      const dy = sy - cy;
      lx = cx + dx * cos - dy * sin;
      ly = cy + dx * sin + dy * cos;
    }
    if (lx >= el.x && lx <= el.x + el.width && ly >= el.y && ly <= el.y + el.height) {
      return true;
    }
  }
  return false;
}

function getSideAnchorScene(
  x: number,
  y: number,
  w: number,
  h: number,
  rot: number,
  side: ConnectorSide
): [number, number] {
  const cx = x + w / 2;
  const cy = y + h / 2;
  const raw: [number, number] =
    side === "top"
      ? [cx, y]
      : side === "right"
        ? [x + w, cy]
        : side === "bottom"
          ? [cx, y + h]
          : [x, cy];
  return rotatePointAround(raw[0], raw[1], cx, cy, rot);
}

function getNearestEdgeOnBox(
  el: { x: number; y: number; width: number; height: number },
  px: number,
  py: number
): { point: [number, number]; fixedPoint: [number, number] } {
  const candidates: { point: [number, number]; fixedPoint: [number, number] }[] = [
    { point: [el.x + el.width / 2, el.y], fixedPoint: [0.5, 0] },
    { point: [el.x + el.width, el.y + el.height / 2], fixedPoint: [1, 0.5] },
    { point: [el.x + el.width / 2, el.y + el.height], fixedPoint: [0.5, 1] },
    { point: [el.x, el.y + el.height / 2], fixedPoint: [0, 0.5] },
  ];
  let best = candidates[0];
  let bestDist = Infinity;
  for (const c of candidates) {
    const d = Math.hypot(c.point[0] - px, c.point[1] - py);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export const RichTextLayer: React.FC<RichTextLayerProps> = ({
  t,
  api,
  items,
  selectedId,
  multiSelectedIds = [],
  autoEditId,
  onAutoEditConsumed,
  interactive = true,
  darkBg = false,
  viewport,
  toolbarAtTop,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [spacePanning, setSpacePanning] = useState(false);
  const [guides, setGuides] = useState<SnapGuideLine[]>([]);
  const [rotationHud, setRotationHud] = useState<{
    x: number;
    y: number;
    deg: number;
  } | null>(null);
  const [arrowDrag, setArrowDrag] = useState<{
    fromScene: [number, number];
    toScene: [number, number];
    hoveredEl: ExEl | null;
  } | null>(null);
  const [openPopover, setOpenPopover] = useState<
    | "fonts"
    | "fontSize"
    | "align"
    | "lists"
    | "lineHeight"
    | "textColor"
    | "inlineHighlight"
    | "boxBg"
    | "boxBorder"
    | null
  >(null);
  const [formatState, setFormatState] = useState({
    bold: false,
    italic: false,
    underline: false,
    strike: false,
    color: null as string | null,
  });

  const barRef = useRef<HTMLDivElement>(null);
  const [rtBarSize, setRtBarSize] = useState<{ w: number; h: number }>({ w: 520, h: 46 });
  const boxRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useLayoutEffect(() => {
    const el = barRef.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (w > 0 && h > 0 && (Math.abs(w - rtBarSize.w) > 2 || Math.abs(h - rtBarSize.h) > 2)) {
      setRtBarSize({ w, h });
    }
  });
  const editorRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const savedRangeRef = useRef<Range | null>(null);
  const suppressNextOutsideRef = useRef(false);
  const lastTapRef = useRef<{ id: string; time: number; x: number; y: number } | null>(null);
  const itemsRef = useRef(items);
  itemsRef.current = items;

  const selectedItem = items.find((i) => i.id === selectedId) || null;

  // While holding Space (Excalidraw quick-pan), let pointer events fall through text boxes
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.code === "Space" && !editingId) setSpacePanning(true);
    };
    const up = (e: KeyboardEvent) => {
      if (e.code === "Space") setSpacePanning(false);
    };
    const blur = () => setSpacePanning(false);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [editingId]);

  // Forward trackpad two-finger pan / pinch-zoom (wheel) from text boxes to Excalidraw canvas
  const forwardWheelToCanvas = useCallback((e: WheelEvent) => {
    const canvas =
      document.querySelector<HTMLCanvasElement>(".kairo-canvas-host .excalidraw__canvas.interactive") ||
      document.querySelector<HTMLCanvasElement>(".kairo-canvas-host canvas");
    if (!canvas) return;
    e.preventDefault();
    e.stopPropagation();
    canvas.dispatchEvent(
      new WheelEvent("wheel", {
        deltaX: e.deltaX,
        deltaY: e.deltaY,
        deltaZ: e.deltaZ,
        deltaMode: e.deltaMode,
        clientX: e.clientX,
        clientY: e.clientY,
        screenX: e.screenX,
        screenY: e.screenY,
        ctrlKey: e.ctrlKey,
        shiftKey: e.shiftKey,
        altKey: e.altKey,
        metaKey: e.metaKey,
        bubbles: true,
        cancelable: true,
      })
    );
  }, []);

  useEffect(() => {
    const nodes = Object.values(boxRefs.current).filter((n): n is HTMLDivElement => Boolean(n));
    for (const node of nodes) {
      node.addEventListener("wheel", forwardWheelToCanvas, { passive: false });
    }
    return () => {
      for (const node of nodes) {
        node.removeEventListener("wheel", forwardWheelToCanvas);
      }
    };
  }, [items, forwardWheelToCanvas]);

  // Enter editing immediately for newly placed text blocks
  useEffect(() => {
    if (!autoEditId) return;
    const exists = items.some((i) => i.id === autoEditId);
    if (!exists) return;
    setEditingId(autoEditId);
    onAutoEditConsumed?.();
    requestAnimationFrame(() => {
      const ed = editorRefs.current[autoEditId];
      if (!ed) return;
      ed.focus();
      const range = document.createRange();
      range.selectNodeContents(ed);
      range.collapse(false);
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
    });
  }, [autoEditId, items, onAutoEditConsumed]);

  // Keep DOM innerHTML synced when not actively editing that item
  useEffect(() => {
    for (const item of items) {
      if (item.id === editingId) continue;
      const el = editorRefs.current[item.id];
      if (el && el.innerHTML !== item.html) {
        el.innerHTML = item.html;
      }
    }
  }, [items, editingId]);

  const finishEditing = useCallback(
    (id: string | null) => {
      if (!id) return;
      const ed = editorRefs.current[id];
      const latestHtml = ed ? ed.innerHTML : itemsRef.current.find((i) => i.id === id)?.html ?? "";
      setEditingId(null);
      savedRangeRef.current = null;
      if (isHtmlEmpty(latestHtml)) {
        onDelete(id);
      } else if (ed) {
        onUpdate(id, { html: latestHtml });
      }
    },
    [onDelete, onUpdate]
  );

  const collectAttachedStrokes = useCallback(
    (item: KairoRichText, boxW: number, boxH: number): Map<string, AttachableExcalidrawEl & { angle?: number }> => {
      const map = new Map<string, AttachableExcalidrawEl & { angle?: number }>();
      if (!api) return map;
      const els = api.getSceneElements() as unknown as (AttachableExcalidrawEl & { angle?: number })[];
      const cx = item.x + boxW / 2;
      const cy = item.y + boxH / 2;
      const rotRad = -((item.rotation ?? 0) * Math.PI) / 180;
      const margin = 12;
      for (const el of els) {
        if (el.isDeleted || el.locked || el.type !== "freedraw") continue;
        const [ex, ey] = getAttachableCenter(el);
        const dx = ex - cx;
        const dy = ey - cy;
        const lx = dx * Math.cos(rotRad) - dy * Math.sin(rotRad);
        const ly = dx * Math.sin(rotRad) + dy * Math.cos(rotRad);
        if (Math.abs(lx) <= boxW / 2 + margin && Math.abs(ly) <= boxH / 2 + margin) {
          map.set(el.id, {
            ...el,
            points: el.points ? el.points.map(([px, py]): [number, number] => [px, py]) : el.points,
          });
        }
      }
      return map;
    },
    [api]
  );

  const applyStrokeUpdates = useCallback(
    (
      updater: (orig: AttachableExcalidrawEl & { angle?: number }) => AttachableExcalidrawEl & { angle?: number },
      attached: Map<string, AttachableExcalidrawEl & { angle?: number }>
    ) => {
      if (!api || attached.size === 0) return;
      const els = api.getSceneElements() as unknown as (AttachableExcalidrawEl & { angle?: number })[];
      let changed = false;
      const next = els.map((el) => {
        const snap = attached.get(el.id);
        if (!snap) return el;
        changed = true;
        return updater(snap);
      });
      if (changed) {
        api.updateScene({
          elements: next as never,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
    },
    [api]
  );

  const deleteWithAttachedStrokes = useCallback(
    (id: string) => {
      const target = itemsRef.current.find((i) => i.id === id);
      if (api && target) {
        const boxEl = boxRefs.current[id];
        const boxW = boxEl ? boxEl.offsetWidth : target.width;
        const boxH = boxEl ? boxEl.offsetHeight : target.fontSize * target.lineHeight + 12;
        const attached = collectAttachedStrokes(target, boxW, boxH);
        if (attached.size > 0) {
          const els = api.getSceneElements() as unknown as ExEl[];
          api.updateScene({
            elements: els.map((el) =>
              attached.has(el.id)
                ? {
                    ...el,
                    isDeleted: true,
                    version: (el.version ?? 0) + 1,
                    versionNonce: Math.floor(Math.random() * 2_000_000_000),
                  }
                : el
            ) as never,
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          });
        }
      }
      onDelete(id);
    },
    [api, collectAttachedStrokes, onDelete]
  );

  useEffect(() => {
    setOpenPopover(null);
    if (editingId && editingId !== selectedId) {
      finishEditing(editingId);
    }
  }, [selectedId, editingId, finishEditing]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (suppressNextOutsideRef.current) {
        suppressNextOutsideRef.current = false;
        return;
      }
      const target = e.target as Node;
      if (barRef.current && barRef.current.contains(target)) return;
      if ((target as HTMLElement | null)?.closest?.(".kairo-quick-inspector")) return;
      const clickedInsideBox = Object.values(boxRefs.current).some(
        (el) => el && el.contains(target)
      );
      if (!clickedInsideBox) {
        setOpenPopover(null);
        if (editingId) finishEditing(editingId);
        if (selectedId) onSelect(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPopover(null);
        if (editingId) {
          finishEditing(editingId);
          return;
        }
        if (selectedId) onSelect(null);
        return;
      }
      if (!selectedId || editingId) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        e.stopPropagation();
        deleteWithAttachedStrokes(selectedId);
      } else if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        setEditingId(selectedId);
        requestAnimationFrame(() => {
          const ed = editorRefs.current[selectedId];
          if (!ed) return;
          ed.focus();
          const range = document.createRange();
          range.selectNodeContents(ed);
          range.collapse(false);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
        });
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [selectedId, editingId, onSelect, deleteWithAttachedStrokes, finishEditing]);

  const refreshFormatState = useCallback(() => {
    if (!editingId) {
      setFormatState({ bold: false, italic: false, underline: false, strike: false, color: null });
      return;
    }
    try {
      const rawColor = document.queryCommandValue("foreColor");
      setFormatState({
        bold: document.queryCommandState("bold"),
        italic: document.queryCommandState("italic"),
        underline: document.queryCommandState("underline"),
        strike: document.queryCommandState("strikeThrough"),
        color: typeof rawColor === "string" ? rgbToHex(rawColor) : null,
      });
    } catch {
      // ignore unsupported command query
    }
  }, [editingId]);

  const captureSelection = useCallback(() => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const activeEditor = editingId ? editorRefs.current[editingId] : null;
      if (activeEditor && activeEditor.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
    refreshFormatState();
  }, [editingId, refreshFormatState]);

  useEffect(() => {
    if (!editingId) return;
    document.addEventListener("selectionchange", captureSelection);
    return () => document.removeEventListener("selectionchange", captureSelection);
  }, [editingId, captureSelection]);

  const restoreSelection = (): boolean => {
    const targetId = editingId ?? selectedId;
    const activeEditor = targetId ? editorRefs.current[targetId] : null;
    if (!activeEditor) return false;
    activeEditor.focus();
    const sel = window.getSelection();
    if (!sel) return false;
    if (savedRangeRef.current && activeEditor.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      return !savedRangeRef.current.collapsed;
    }
    return !sel.isCollapsed;
  };

  const syncEditorHtml = (id: string) => {
    const el = editorRefs.current[id];
    if (el) onUpdate(id, { html: el.innerHTML });
  };

  /**
   * Miro-style formatting:
   * - While editing with text selected -> formats ONLY the selected words/letters.
   * - While editing with collapsed caret -> formats at caret (or whole block for lists).
   * - While box is selected as an object (not editing) -> formats the entire block.
   */
  const execInlineCommand = (command: string, value?: string) => {
    if (!selectedId) return;
    const activeEditor = editorRefs.current[selectedId];
    if (!activeEditor) return;

    const inEditMode = editingId === selectedId;
    if (!inEditMode) {
      // Apply to the entire block cleanly when selected as a whole object
      if (command === "foreColor" && value) {
        activeEditor.contentEditable = "true";
        activeEditor.focus();
        try {
          document.execCommand("styleWithCSS", false, "true");
          const range = document.createRange();
          range.selectNodeContents(activeEditor);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          document.execCommand("foreColor", false, value);
          sel?.removeAllRanges();
        } finally {
          activeEditor.blur();
          activeEditor.contentEditable = "false";
        }
        onUpdate(selectedId, { color: value, html: activeEditor.innerHTML });
        return;
      }

      activeEditor.contentEditable = "true";
      activeEditor.focus();
      try {
        document.execCommand("styleWithCSS", false, "true");
        const range = document.createRange();
        range.selectNodeContents(activeEditor);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
        document.execCommand(command, false, value);
        sel?.removeAllRanges();
      } finally {
        activeEditor.blur();
        activeEditor.contentEditable = "false";
      }
      onUpdate(selectedId, { html: activeEditor.innerHTML });
      return;
    }

    // Editing mode: preserve partial selection!
    const hasRangeSelection = restoreSelection();
    document.execCommand("styleWithCSS", false, "true");

    if (!hasRangeSelection && (command === "foreColor" || command === "hiliteColor")) {
      // Caret without selection: apply at caret for upcoming typing, and update base color if block is empty
      if (command === "foreColor" && value) {
        if (isHtmlEmpty(activeEditor.innerHTML)) {
          onUpdate(selectedId, { color: value });
        }
        document.execCommand("foreColor", false, value);
        captureSelection();
        syncEditorHtml(selectedId);
        return;
      }
    }

    document.execCommand(command, false, value);
    captureSelection();
    syncEditorHtml(selectedId);
  };

  /** Gather bounding boxes of all other canvas objects (Excalidraw elements + other rich texts) for snapping. */
  const collectSnapTargets = useCallback(
    (excludeId: string): SnapBox[] => {
      const boxes: SnapBox[] = [];

      // Other rich text blocks
      for (const other of itemsRef.current) {
        if (other.id === excludeId) continue;
        const dom = boxRefs.current[other.id];
        const w = dom ? dom.offsetWidth : other.width;
        const h = dom ? dom.offsetHeight : other.fontSize * other.lineHeight + 12;
        boxes.push({ id: other.id, x: other.x, y: other.y, width: w, height: h });
      }

      // Excalidraw scene elements (shapes, images, cards, notes, frames)
      if (api) {
        const els = api.getSceneElements() as unknown as {
          id: string;
          type: string;
          x: number;
          y: number;
          width: number;
          height: number;
          isDeleted?: boolean;
          containerId?: string | null;
        }[];
        for (const el of els) {
          if (el.isDeleted || el.containerId) continue;
          if (el.type === "arrow" || el.type === "line" || el.type === "freedraw") continue;
          const x = Math.min(el.x, el.x + el.width);
          const y = Math.min(el.y, el.y + el.height);
          const w = Math.abs(el.width);
          const h = Math.abs(el.height);
          if (w < 2 || h < 2) continue;
          boxes.push({ id: el.id, x, y, width: w, height: h });
        }
      }

      return boxes;
    },
    [api]
  );

  const syncConnectedArrows = useCallback(
    (rtId: string, x: number, y: number, w: number, h: number, rot: number) => {
      if (!api) return;
      const els = api.getSceneElements() as unknown as ExEl[];
      let changed = false;
      const next = els.map((el) => {
        if (el.isDeleted || el.type !== "arrow") return el;
        const meta = el.customData?.kairoRichTextStart as
          | { id?: string; side?: ConnectorSide }
          | undefined;
        if (!meta || meta.id !== rtId || !meta.side || !el.points || el.points.length < 2) {
          return el;
        }
        const [newStartX, newStartY] = getSideAnchorScene(x, y, w, h, rot, meta.side);
        const last = el.points[el.points.length - 1];
        const endAbsX = el.x + last[0];
        const endAbsY = el.y + last[1];
        const dx = endAbsX - newStartX;
        const dy = endAbsY - newStartY;
        changed = true;
        return {
          ...el,
          x: newStartX,
          y: newStartY,
          width: Math.abs(dx),
          height: Math.abs(dy),
          points: [
            [0, 0],
            [dx, dy],
          ],
          version: (el.version ?? 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        };
      });
      if (changed) {
        api.updateScene({
          elements: next as never,
          captureUpdate: CaptureUpdateAction.NEVER,
        });
      }
    },
    [api]
  );

  const enterEditMode = useCallback(
    (id: string) => {
      onSelect(id);
      setEditingId(id);
      requestAnimationFrame(() => {
        const ed = editorRefs.current[id];
        if (!ed) return;
        ed.focus();
        const range = document.createRange();
        range.selectNodeContents(ed);
        range.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      });
    },
    [onSelect]
  );

  const startDragMove = (e: React.PointerEvent | PointerEvent, item: KairoRichText) => {
    if (e.button !== 0) return;
    e.stopPropagation();

    const startX = e.clientX;
    const startY = e.clientY;
    const startScrollX = api ? api.getAppState().scrollX : viewport.scrollX;
    const startScrollY = api ? api.getAppState().scrollY : viewport.scrollY;

    // If this text is part of a multi-selection, dragging it moves the ENTIRE multi-selection!
    if (multiSelectedIds.includes(item.id)) {
      const selExIds = new Set(
        api
          ? Object.keys(api.getAppState().selectedElementIds || {}).filter(
              (id) => api.getAppState().selectedElementIds[id]
            )
          : []
      );
      const exSnapshots = new Map<string, { x: number; y: number }>();
      if (api && selExIds.size > 0) {
        for (const el of api.getSceneElements() as unknown as ExEl[]) {
          if (el.isDeleted) continue;
          if (selExIds.has(el.id) || (el.containerId && selExIds.has(el.containerId))) {
            exSnapshots.set(el.id, { x: el.x, y: el.y });
          }
        }
      }
      const rtSnapshots = items
        .filter((rt) => multiSelectedIds.includes(rt.id))
        .map((rt) => ({ id: rt.id, x: rt.x, y: rt.y }));

      let moved = false;
      const onMultiMove = (ev: PointerEvent) => {
        const currScrollX = api ? api.getAppState().scrollX : startScrollX;
        const currScrollY = api ? api.getAppState().scrollY : startScrollY;
        const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
        if (!moved && dist < 4 && currScrollX === startScrollX && currScrollY === startScrollY) {
          return;
        }
        moved = true;
        const dx = (ev.clientX - startX) / viewport.zoom - (currScrollX - startScrollX);
        const dy = (ev.clientY - startY) / viewport.zoom - (currScrollY - startScrollY);

        if (api && exSnapshots.size > 0) {
          // Moving Excalidraw elements triggers handleExcalidrawChange, which moves all multiSelectedRichTextIds in lockstep!
          const els = api.getSceneElements() as unknown as ExEl[];
          api.updateScene({
            elements: els.map((el) => {
              const snap = exSnapshots.get(el.id);
              if (!snap) return el;
              return {
                ...el,
                x: snap.x + dx,
                y: snap.y + dy,
                version: (el.version ?? 0) + 1,
                versionNonce: Math.floor(Math.random() * 2_000_000_000),
              };
            }) as never,
            captureUpdate: CaptureUpdateAction.NEVER,
          });
        } else {
          for (const snap of rtSnapshots) {
            onUpdate(snap.id, { x: snap.x + dx, y: snap.y + dy });
          }
        }
      };

      const onMultiUp = () => {
        window.removeEventListener("pointermove", onMultiMove);
        window.removeEventListener("pointerup", onMultiUp);
        if (!moved) {
          onSelect(item.id);
        } else if (api && exSnapshots.size > 0) {
          api.updateScene({
            elements: api.getSceneElements() as never,
            captureUpdate: CaptureUpdateAction.IMMEDIATELY,
          });
        }
      };

      window.addEventListener("pointermove", onMultiMove);
      window.addEventListener("pointerup", onMultiUp);
      return;
    }

    onSelect(item.id);

    const origX = item.x;
    const origY = item.y;
    const origRot = item.rotation ?? 0;
    const boxEl = boxRefs.current[item.id];
    const boxW = boxEl ? boxEl.offsetWidth : item.width;
    const boxH = boxEl ? boxEl.offsetHeight : item.fontSize * item.lineHeight + 12;
    const snapTargets = collectSnapTargets(item.id);
    const snapThresholdScene = 7 / viewport.zoom;
    let attachedStrokes = collectAttachedStrokes(item, boxW, boxH);

    let activeId = item.id;
    let duplicated = false;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      const currScrollX = api ? api.getAppState().scrollX : startScrollX;
      const currScrollY = api ? api.getAppState().scrollY : startScrollY;
      const dist = Math.hypot(ev.clientX - startX, ev.clientY - startY);
      if (!moved && dist < 4 && currScrollX === startScrollX && currScrollY === startScrollY) return;
      moved = true;

      // Alt+Drag duplicates text smoothly (Miro behavior), along with any attached highlighter strokes
      if (ev.altKey && !duplicated) {
        duplicated = true;
        const createdId = onDuplicate(item.id, { x: origX, y: origY });
        if (typeof createdId === "string") {
          activeId = createdId;
          // Also allow snapping against the original text!
          snapTargets.push({ id: item.id, x: origX, y: origY, width: boxW, height: boxH });
          if (api && attachedStrokes.size > 0) {
            const clonedMap = new Map<string, AttachableExcalidrawEl & { angle?: number }>();
            const clones: (AttachableExcalidrawEl & { angle?: number })[] = [];
            for (const orig of attachedStrokes.values()) {
              const newStrokeId = `hl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
              const clone = {
                ...orig,
                id: newStrokeId,
                points: orig.points ? orig.points.map(([px, py]): [number, number] => [px, py]) : orig.points,
                version: 1,
                versionNonce: Math.floor(Math.random() * 2_000_000_000),
              };
              clonedMap.set(newStrokeId, clone);
              clones.push(clone);
            }
            api.updateScene({
              elements: [...api.getSceneElements(), ...clones] as never,
              captureUpdate: CaptureUpdateAction.IMMEDIATELY,
            });
            attachedStrokes = clonedMap;
          }
        }
      }

      const rawX = origX + (ev.clientX - startX) / viewport.zoom - (currScrollX - startScrollX);
      const rawY = origY + (ev.clientY - startY) / viewport.zoom - (currScrollY - startScrollY);

      if (ev.ctrlKey || ev.metaKey) {
        setGuides([]);
        onUpdate(activeId, { x: rawX, y: rawY });
        syncConnectedArrows(activeId, rawX, rawY, boxW, boxH, origRot);
        applyStrokeUpdates(
          (s) => ({
            ...s,
            x: s.x + (rawX - origX),
            y: s.y + (rawY - origY),
            version: (s.version ?? 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
          }),
          attachedStrokes
        );
        return;
      }

      const snap = computeSnap(
        { id: activeId, x: rawX, y: rawY, width: boxW, height: boxH },
        snapTargets,
        snapThresholdScene
      );
      setGuides(snap.guides);
      onUpdate(activeId, { x: snap.x, y: snap.y });
      syncConnectedArrows(activeId, snap.x, snap.y, boxW, boxH, origRot);
      applyStrokeUpdates(
        (s) => ({
          ...s,
          x: s.x + (snap.x - origX),
          y: s.y + (snap.y - origY),
          version: (s.version ?? 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
        }),
        attachedStrokes
      );
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setGuides([]);
      if (moved) {
        lastTapRef.current = null;
        return;
      }
      const now = Date.now();
      const prev = lastTapRef.current;
      if (
        prev &&
        prev.id === item.id &&
        now - prev.time < 380 &&
        Math.hypot(startX - prev.x, startY - prev.y) < 10
      ) {
        lastTapRef.current = null;
        enterEditMode(item.id);
      } else {
        lastTapRef.current = { id: item.id, time: now, x: startX, y: startY };
      }
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  // Keep a ref to the latest drag starter so the capture-phase back-layer listener always uses fresh closures.
  const backLayerDragRef = useRef<(e: PointerEvent) => void>(() => {});
  backLayerDragRef.current = (e: PointerEvent) => {
    if (!interactive || spacePanning || e.button !== 0) return;
    const targetEl = e.target as HTMLElement | null;
    if (!targetEl?.closest?.(".kairo-canvas-host")) return;

    const sx = e.clientX / viewport.zoom - viewport.scrollX;
    const sy = e.clientY / viewport.zoom - viewport.scrollY;
    const padScene = 4 / Math.max(0.1, viewport.zoom);

    let hitItem: KairoRichText | null = null;
    for (let i = items.length - 1; i >= 0; i--) {
      const item = items[i];
      if (item.layer === "front" || item.id === selectedId || item.id === editingId) continue;
      const boxEl = boxRefs.current[item.id];
      const boxW = boxEl ? boxEl.offsetWidth : item.width;
      const boxH = boxEl ? boxEl.offsetHeight : item.fontSize * item.lineHeight + 12;
      const cx = item.x + boxW / 2;
      const cy = item.y + boxH / 2;
      const rotRad = -((item.rotation ?? 0) * Math.PI) / 180;
      const dx = sx - cx;
      const dy = sy - cy;
      const lx = dx * Math.cos(rotRad) - dy * Math.sin(rotRad);
      const ly = dx * Math.sin(rotRad) + dy * Math.cos(rotRad);
      if (Math.abs(lx) <= boxW / 2 + padScene && Math.abs(ly) <= boxH / 2 + padScene) {
        hitItem = item;
        break;
      }
    }
    if (!hitItem) return;
    if (isPointCoveredByOpaqueExcalidraw(api, sx, sy)) return;

    e.stopPropagation();
    e.preventDefault();
    suppressNextOutsideRef.current = true;
    window.setTimeout(() => {
      suppressNextOutsideRef.current = false;
    }, 120);
    if (editingId && editingId !== hitItem.id) {
      finishEditing(editingId);
    }
    startDragMove(e, hitItem);
  };

  useEffect(() => {
    const onPointerDownCapture = (e: PointerEvent) => {
      backLayerDragRef.current(e);
    };
    document.addEventListener("pointerdown", onPointerDownCapture, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDownCapture, true);
    };
  }, []);

  const startRotate = (e: React.PointerEvent, item: KairoRichText) => {
    e.stopPropagation();
    e.preventDefault();
    const boxEl = boxRefs.current[item.id];
    const boxW = boxEl ? boxEl.offsetWidth : item.width;
    const boxH = boxEl ? boxEl.offsetHeight : item.fontSize * item.lineHeight + 12;
    const cxScreen = toScreenX(item.x + boxW / 2);
    const cyScreen = toScreenY(item.y + boxH / 2);
    const startPointerDeg = (Math.atan2(e.clientY - cyScreen, e.clientX - cxScreen) * 180) / Math.PI;
    const origRot = item.rotation ?? 0;
    const cxScene = item.x + boxW / 2;
    const cyScene = item.y + boxH / 2;
    const attachedStrokes = collectAttachedStrokes(item, boxW, boxH);

    setRotationHud({ x: e.clientX, y: e.clientY - 28, deg: normalizeDegrees(origRot) });

    const onMove = (ev: PointerEvent) => {
      const currDeg = (Math.atan2(ev.clientY - cyScreen, ev.clientX - cxScreen) * 180) / Math.PI;
      const snapped = snapAngleDegrees(origRot + (currDeg - startPointerDeg), ev.shiftKey, 3);
      const deltaDeg = snapped - origRot;
      const deltaRad = (deltaDeg * Math.PI) / 180;
      onUpdate(item.id, { rotation: snapped });
      syncConnectedArrows(item.id, item.x, item.y, boxW, boxH, snapped);
      applyStrokeUpdates((s) => {
        const scx = s.x + s.width / 2;
        const scy = s.y + s.height / 2;
        const [ncx, ncy] = rotatePointAround(scx, scy, cxScene, cyScene, deltaDeg);
        return {
          ...s,
          x: ncx - s.width / 2,
          y: ncy - s.height / 2,
          angle: (s.angle ?? 0) + deltaRad,
          version: (s.version ?? 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
        };
      }, attachedStrokes);
      setRotationHud({ x: ev.clientX, y: ev.clientY - 28, deg: snapped });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setRotationHud(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startConnectorDrag = (
    e: React.PointerEvent,
    item: KairoRichText,
    side: ConnectorSide
  ) => {
    if (!api) return;
    e.stopPropagation();
    e.preventDefault();
    const boxEl = boxRefs.current[item.id];
    const boxW = boxEl ? boxEl.offsetWidth : item.width;
    const boxH = boxEl ? boxEl.offsetHeight : item.fontSize * item.lineHeight + 12;
    const rot = item.rotation ?? 0;
    const fromScene = getSideAnchorScene(item.x, item.y, boxW, boxH, rot, side);
    const startClient: [number, number] = [e.clientX, e.clientY];

    const findTarget = (sx: number, sy: number): ExEl | null => {
      const els = api.getSceneElements() as unknown as ExEl[];
      for (let i = els.length - 1; i >= 0; i--) {
        const el = els[i];
        if (el.isDeleted || el.containerId) continue;
        if (el.type === "arrow" || el.type === "line" || el.type === "freedraw") continue;
        if (sx >= el.x && sx <= el.x + el.width && sy >= el.y && sy <= el.y + el.height) {
          return el;
        }
      }
      return null;
    };

    setArrowDrag({ fromScene, toScene: fromScene, hoveredEl: null });

    const onMove = (ev: PointerEvent) => {
      const sx = ev.clientX / viewport.zoom - viewport.scrollX;
      const sy = ev.clientY / viewport.zoom - viewport.scrollY;
      const hit = findTarget(sx, sy);
      const toScene: [number, number] = hit ? getNearestEdgeOnBox(hit, sx, sy).point : [sx, sy];
      setArrowDrag({ fromScene, toScene, hoveredEl: hit });
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setArrowDrag(null);

      const movedPx = Math.hypot(ev.clientX - startClient[0], ev.clientY - startClient[1]);
      let endScene: [number, number];
      let target: ExEl | null = null;
      let fixedPoint: [number, number] | null = null;

      if (movedPx < 14) {
        // Quick click on a connector dot creates a default directional arrow
        const dist = 140;
        const rawDir: [number, number] =
          side === "right"
            ? [dist, 0]
            : side === "left"
              ? [-dist, 0]
              : side === "bottom"
                ? [0, dist]
                : [0, -dist];
        endScene = rotatePointAround(
          fromScene[0] + rawDir[0],
          fromScene[1] + rawDir[1],
          fromScene[0],
          fromScene[1],
          rot
        );
      } else {
        const sx = ev.clientX / viewport.zoom - viewport.scrollX;
        const sy = ev.clientY / viewport.zoom - viewport.scrollY;
        target = findTarget(sx, sy);
        if (target) {
          const snapped = getNearestEdgeOnBox(target, sx, sy);
          endScene = snapped.point;
          fixedPoint = snapped.fixedPoint;
        } else {
          endScene = [sx, sy];
        }
      }

      const strokeColor = darkBg ? "#f8fafc" : "#1e293b";
      const created = convertToExcalidrawElements([
        {
          type: "arrow",
          x: fromScene[0],
          y: fromScene[1],
          width: endScene[0] - fromScene[0],
          height: endScene[1] - fromScene[1],
          strokeColor,
          strokeWidth: 2,
          roughness: 0,
          endArrowhead: "arrow",
          customData: { kairoRichTextStart: { id: item.id, side } },
        } as never,
      ]) as unknown as ExEl[];

      const newArrow = created[0];
      if (!newArrow) return;

      if (target) {
        newArrow.endBinding = {
          elementId: target.id,
          focus: 0,
          gap: 4,
          fixedPoint,
        };
      }

      const existing = api.getSceneElements() as unknown as ExEl[];
      const patchedExisting = target
        ? existing.map((el) =>
            el.id === target!.id
              ? {
                  ...el,
                  boundElements: [
                    ...(Array.isArray(el.boundElements) ? el.boundElements : []),
                    { id: newArrow.id, type: "arrow" },
                  ],
                  version: (el.version ?? 0) + 1,
                  versionNonce: Math.floor(Math.random() * 2_000_000_000),
                  updated: Date.now(),
                }
              : el
          )
        : existing;

      api.updateScene({
        elements: [...patchedExisting, newArrow] as never,
        appState: { selectedElementIds: { [newArrow.id]: true } },
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      onSelect(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startSideResize = (e: React.PointerEvent, item: KairoRichText, side: "left" | "right") => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const boxEl = boxRefs.current[item.id];
    const origW = boxEl ? boxEl.offsetWidth : item.width;
    const origX = item.x;
    const origCenterX = origX + origW / 2;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / viewport.zoom;
      if (ev.altKey) {
        // Symmetric / mirrored resize around center
        const delta = side === "right" ? dx : -dx;
        const nextW = Math.max(60, origW + delta * 2);
        onUpdate(item.id, { autoWidth: false, x: origCenterX - nextW / 2, width: nextW });
        return;
      }
      if (side === "right") {
        onUpdate(item.id, { autoWidth: false, width: Math.max(60, origW + dx) });
      } else {
        const nextW = Math.max(60, origW - dx);
        onUpdate(item.id, { autoWidth: false, x: origX + (origW - nextW), width: nextW });
      }
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startCornerScale = (
    e: React.PointerEvent,
    item: KairoRichText,
    corner: "nw" | "ne" | "sw" | "se"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const boxEl = boxRefs.current[item.id];
    const origW = Math.max(40, boxEl ? boxEl.offsetWidth : item.width);
    const origH = Math.max(24, boxEl ? boxEl.offsetHeight : item.fontSize * 1.3);
    const origFont = item.fontSize;
    const origX = item.x;
    const origY = item.y;
    const origCenterX = origX + origW / 2;
    const origCenterY = origY + origH / 2;
    const isLeft = corner === "nw" || corner === "sw";
    const isTop = corner === "nw" || corner === "ne";
    const prevRect: ImageRect = { x: origX, y: origY, width: origW, height: origH };
    const attachedStrokes = collectAttachedStrokes(item, origW, origH);

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / viewport.zoom;
      const signedDx = (isLeft ? -dx : dx) * (ev.altKey ? 2 : 1);
      const scale = Math.max(0.35, Math.min(8, (origW + signedDx) / origW));
      const nextFont = Math.max(10, Math.min(288, Math.round(origFont * scale)));
      const realScale = nextFont / origFont;
      const nextW = Math.max(50, Math.round(origW * realScale));
      const nextH = origH * realScale;
      const nextX = ev.altKey ? origCenterX - nextW / 2 : isLeft ? origX + (origW - nextW) : origX;
      const nextY = ev.altKey ? origCenterY - nextH / 2 : isTop ? origY + (origH - nextH) : origY;
      onUpdate(item.id, {
        fontSize: nextFont,
        ...(item.autoWidth === false ? { width: nextW } : {}),
        x: nextX,
        y: nextY,
      });
      const nextRect: ImageRect = { x: nextX, y: nextY, width: nextW, height: nextH };
      applyStrokeUpdates((s) => transformExcalidrawElWithImage(s, prevRect, nextRect), attachedStrokes);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const toScreenX = (sx: number) => (sx + viewport.scrollX) * viewport.zoom;
  const toScreenY = (sy: number) => (sy + viewport.scrollY) * viewport.zoom;

  return (
    <>
      {/* Smart Alignment Guides Overlay (Miro-style) */}
      {guides.length > 0 && (
        <svg className="kairo-snap-guides-svg" aria-hidden="true">
          {guides.map((g, idx) => {
            if (g.axis === "x") {
              const x = toScreenX(g.value);
              const y1 = toScreenY(g.from);
              const y2 = toScreenY(g.to);
              const midY = (y1 + y2) / 2;
              return (
                <g key={`gx-${idx}`}>
                  <line
                    x1={x}
                    y1={y1}
                    x2={x}
                    y2={y2}
                    stroke={g.isCenter ? "#6366f1" : "#38bdf8"}
                    strokeWidth={g.isCenter ? 1.6 : 1.2}
                    strokeDasharray="4 4"
                  />
                  {g.isCenter && (
                    <circle cx={x} cy={midY} r={3.5} fill="#6366f1" stroke="#ffffff" strokeWidth={1.2} />
                  )}
                </g>
              );
            }
            const y = toScreenY(g.value);
            const x1 = toScreenX(g.from);
            const x2 = toScreenX(g.to);
            const midX = (x1 + x2) / 2;
            return (
              <g key={`gy-${idx}`}>
                <line
                  x1={x1}
                  y1={y}
                  x2={x2}
                  y2={y}
                  stroke={g.isCenter ? "#6366f1" : "#38bdf8"}
                  strokeWidth={g.isCenter ? 1.6 : 1.2}
                  strokeDasharray="4 4"
                />
                {g.isCenter && (
                  <circle cx={midX} cy={y} r={3.5} fill="#6366f1" stroke="#ffffff" strokeWidth={1.2} />
                )}
              </g>
            );
          })}
        </svg>
      )}

      {/* Arrow Drag Preview from Rich Text Connector Dots */}
      {arrowDrag && (() => {
        const x1 = toScreenX(arrowDrag.fromScene[0]);
        const y1 = toScreenY(arrowDrag.fromScene[1]);
        const x2 = toScreenX(arrowDrag.toScene[0]);
        const y2 = toScreenY(arrowDrag.toScene[1]);
        const stroke = darkBg ? "#f8fafc" : "#4f46e5";
        const dx = x2 - x1;
        const dy = y2 - y1;
        const len = Math.hypot(dx, dy) || 1;
        const ang = Math.atan2(dy / len, dx / len);
        const head = Math.max(10, 16 * viewport.zoom);
        const spread = (22 * Math.PI) / 180;
        const wing = (a: number) => `${x2 - head * Math.cos(a)},${y2 - head * Math.sin(a)}`;
        return (
          <>
            {arrowDrag.hoveredEl && (
              <div
                className="kairo-snap-highlight"
                style={{
                  left: toScreenX(arrowDrag.hoveredEl.x) - 3,
                  top: toScreenY(arrowDrag.hoveredEl.y) - 3,
                  width: arrowDrag.hoveredEl.width * viewport.zoom + 6,
                  height: arrowDrag.hoveredEl.height * viewport.zoom + 6,
                }}
              />
            )}
            <svg className="kairo-snap-guides-svg" aria-hidden="true">
              <line
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={stroke}
                strokeWidth={Math.max(1.8, 2 * viewport.zoom)}
                strokeLinecap="round"
              />
              {len > 6 && (
                <polyline
                  points={`${wing(ang - spread)} ${x2},${y2} ${wing(ang + spread)}`}
                  fill="none"
                  stroke={stroke}
                  strokeWidth={Math.max(1.8, 2 * viewport.zoom)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}
            </svg>
          </>
        );
      })()}

      {/* Live Rotation Degree Badge (while rotating rich text) */}
      {rotationHud && (
        <div
          className={`kairo-angle-badge ${isCardinalAngle(rotationHud.deg) ? "is-straight" : ""}`}
          style={{ left: rotationHud.x, top: rotationHud.y }}
        >
          <span>{rotationHud.deg}°</span>
        </div>
      )}

      {/* Unified dashed bounding box when multi-selection includes KairoRichText words */}
      {multiSelectedIds.length > 0 && (() => {
        let minL = Infinity;
        let minT = Infinity;
        let maxR = -Infinity;
        let maxB = -Infinity;

        for (const rtId of multiSelectedIds) {
          const el = boxRefs.current[rtId];
          if (el) {
            const r = el.getBoundingClientRect();
            if (r.width > 0) {
              if (r.left < minL) minL = r.left;
              if (r.top < minT) minT = r.top;
              if (r.right > maxR) maxR = r.right;
              if (r.bottom > maxB) maxB = r.bottom;
            }
          }
        }

        if (api) {
          const st = api.getAppState();
          const selExIds = new Set(
            Object.keys(st.selectedElementIds || {}).filter((id) => st.selectedElementIds[id])
          );
          if (selExIds.size > 0) {
            const selExEls = (api.getSceneElements() as unknown as ExEl[]).filter(
              (el) => !el.isDeleted && selExIds.has(el.id)
            );
            const exBox = getElementsScreenBox(
              selExEls,
              viewport,
              st.offsetLeft ?? 0,
              st.offsetTop ?? 0
            );
            if (exBox) {
              if (exBox.left < minL) minL = exBox.left;
              if (exBox.top < minT) minT = exBox.top;
              if (exBox.right > maxR) maxR = exBox.right;
              if (exBox.bottom > maxB) maxB = exBox.bottom;
            }
          }
        }

        if (!Number.isFinite(minL) || maxR <= minL || maxB <= minT) return null;
        const pad = 6;
        return (
          <div
            className="kairo-unified-multisel-box"
            style={{
              left: minL - pad,
              top: minT - pad,
              width: maxR - minL + pad * 2,
              height: maxB - minT + pad * 2,
            }}
          />
        );
      })()}

      {/* Rich Text Blocks on Canvas */}
      {items.map((item) => {
        const isSelected = item.id === selectedId;
        const isMultiSelected = multiSelectedIds.includes(item.id);
        const isEditing = item.id === editingId;
        const isAutoW = item.autoWidth !== false;
        const hasBoxStyle =
          item.backgroundColor !== "transparent" ||
          Boolean(item.borderColor && item.borderColor !== "transparent");
        const rot = item.rotation ?? 0;
        const isBackLayer = item.layer !== "front";
        const invZoom = 1 / Math.max(0.1, viewport.zoom);
        const screenX = toScreenX(item.x);
        const screenY = toScreenY(item.y);
        // Back-layer texts sit between background grid (0) and Excalidraw canvas (10),
        // so opaque images/shapes cover them; while actively selected/editing they lift so handles remain draggable.
        const boxZIndex = isEditing || isSelected || isMultiSelected ? 29 : isBackLayer ? 5 : 22;

        return (
          <div
            key={item.id}
            style={{
              position: "fixed",
              left: screenX,
              top: screenY,
              transform: `scale(${viewport.zoom})`,
              transformOrigin: "top left",
              zIndex: boxZIndex,
              pointerEvents: "none",
              ["--inv-z" as string]: invZoom,
            }}
          >
            <div
              ref={(el) => {
                boxRefs.current[item.id] = el;
              }}
              className={`kairo-rt-box ${isSelected || isMultiSelected ? "selected" : ""} ${isEditing ? "editing" : ""}`}
              style={{
                position: "relative",
                width: isAutoW ? "fit-content" : item.width,
                maxWidth: isAutoW ? "none" : item.width,
                minWidth: 12,
                transform: rot ? `rotate(${rot}deg)` : undefined,
                transformOrigin: "center center",
                backgroundColor:
                  item.backgroundColor === "transparent"
                    ? "transparent"
                    : item.backgroundColor,
                border:
                  item.borderColor && item.borderColor !== "transparent"
                    ? `${item.borderWidth || 2}px solid ${item.borderColor}`
                    : isSelected || isMultiSelected
                    ? `${1.5 * invZoom}px solid #3b82f6`
                    : `${1.5 * invZoom}px solid transparent`,
                boxShadow:
                  isMultiSelected && item.borderColor && item.borderColor !== "transparent"
                    ? `0 0 0 ${1.5 * invZoom}px #3b82f6`
                    : undefined,
                borderRadius: hasBoxStyle ? 6 : 0,
                padding: hasBoxStyle ? "6px 10px" : "0 1px",
                opacity: (item.opacity ?? 100) / 100,
                cursor: isEditing ? "text" : "grab",
                pointerEvents: !isEditing && (!interactive || spacePanning) ? "none" : "auto",
              }}
              onPointerDown={(e) => {
                if (e.button === 1) return; // middle-button pan falls through
                if (isEditing) {
                  // Clicking directly on the outer box border/padding exits edit mode and drags the box
                  if (e.target === e.currentTarget && e.button === 0) {
                    finishEditing(item.id);
                    startDragMove(e, item);
                    return;
                  }
                  e.stopPropagation();
                  return;
                }
                startDragMove(e, item);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                if (!isEditing) {
                  enterEditMode(item.id);
                }
              }}
            >
              {isSelected && (
                <>
                  {/* Invisible Figma-style outer-corner rotation zones (no visual clutter; cursor switches to rotate arc) */}
                  {!isEditing &&
                    (["nw", "ne", "sw", "se"] as const).map((corner) => (
                      <div
                        key={`rot-${corner}`}
                        className={`kairo-rt-rot-zone kairo-rt-rot-${corner}`}
                        onPointerDown={(e) => startRotate(e, item)}
                        onDoubleClick={(e) => {
                          e.stopPropagation();
                          onUpdate(item.id, { rotation: 0 });
                          const boxEl = boxRefs.current[item.id];
                          if (boxEl) {
                            syncConnectedArrows(
                              item.id,
                              item.x,
                              item.y,
                              boxEl.offsetWidth,
                              boxEl.offsetHeight,
                              0
                            );
                          }
                        }}
                        title={`${normalizeDegrees(rot)}° (Shift: 15° · 2×: 0°)`}
                      />
                    ))}
                  {/* 4 corner handles to scale font size proportionally (Miro-style; hold Alt for centered scale) */}
                  {(["nw", "ne", "sw", "se"] as const).map((corner) => (
                    <div
                      key={corner}
                      className={`kairo-rt-corner kairo-rt-corner-${corner}`}
                      onPointerDown={(e) => startCornerScale(e, item, corner)}
                    />
                  ))}
                  {/* Left & right side handles to wrap/resize text box width (Alt: mirrored; dblclick: auto-width) */}
                  <div
                    className="kairo-rt-side-handle kairo-rt-side-left"
                    onPointerDown={(e) => startSideResize(e, item, "left")}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onUpdate(item.id, { autoWidth: true });
                    }}
                  />
                  <div
                    className="kairo-rt-side-handle kairo-rt-side-right"
                    onPointerDown={(e) => startSideResize(e, item, "right")}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      onUpdate(item.id, { autoWidth: true });
                    }}
                  />
                  {/* 4 Miro-style blue connector dots (pull arrows from any side) */}
                  {!isEditing && (["top", "right", "bottom", "left"] as const).map((side) => (
                    <button
                      key={`conn-${side}`}
                      type="button"
                      className={`kairo-rt-conn-dot kairo-rt-conn-${side}`}
                      onPointerDown={(e) => startConnectorDrag(e, item, side)}
                      title={t.connectors.dragOrClick}
                    />
                  ))}
                </>
              )}

              <div
                ref={(el) => {
                  editorRefs.current[item.id] = el;
                  if (el && !isEditing && el.innerHTML !== item.html) {
                    el.innerHTML = item.html;
                  }
                }}
                contentEditable={isEditing}
                suppressContentEditableWarning
                data-placeholder={t.tools.text.name}
                className="kairo-rt-editor"
                style={{
                  fontFamily: `"${item.fontFamily}", sans-serif`,
                  fontSize: `${item.fontSize}px`,
                  lineHeight: item.lineHeight,
                  textAlign: item.textAlign,
                  color: item.color,
                  outline: "none",
                  minHeight: "1em",
                  whiteSpace: isAutoW ? "pre" : "pre-wrap",
                  wordBreak: isAutoW ? "normal" : "break-word",
                  pointerEvents: isEditing ? "auto" : "none",
                  userSelect: isEditing ? "text" : "none",
                }}
                onInput={(e) => {
                  onUpdate(item.id, { html: (e.currentTarget as HTMLDivElement).innerHTML });
                }}
                onMouseUp={captureSelection}
                onKeyUp={captureSelection}
              />
            </div>
          </div>
        );
      })}

      {/* Floating Rich Text Toolbar (smart Miro-style above/below positioning) */}
      {selectedItem && (() => {
        const boxEl = boxRefs.current[selectedItem.id];
        const rect = boxEl?.getBoundingClientRect();
        const fallbackW = selectedItem.width * viewport.zoom;
        const fallbackH = selectedItem.fontSize * selectedItem.lineHeight * viewport.zoom;
        const anchor = rect && rect.width > 0
          ? { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom }
          : {
              left: toScreenX(selectedItem.x),
              top: toScreenY(selectedItem.y),
              right: toScreenX(selectedItem.x) + fallbackW,
              bottom: toScreenY(selectedItem.y) + fallbackH,
            };
        const rtPos = computeFloatingBarPosition(anchor, rtBarSize.w, rtBarSize.h, toolbarAtTop);
        return (
        <div
          ref={barRef}
          className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""} ${rtPos.openPopoversUp ? "popovers-up" : ""}`}
          style={{ left: rtPos.left, top: rtPos.top, transform: "none" }}
          onMouseDown={(e) => {
            // Preserve user's highlighted word/letter selection inside contentEditable!
            const tag = (e.target as HTMLElement).tagName;
            if (tag !== "INPUT") {
              e.preventDefault();
            }
            e.stopPropagation();
          }}
        >
          {/* Font Family Picker (16 Google Fonts previewed in their own typeface) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-select"
              style={{
                minWidth: 120,
                textAlign: "left",
                fontFamily: `"${selectedItem.fontFamily}", sans-serif`,
              }}
              onClick={() =>
                setOpenPopover(openPopover === "fonts" ? null : "fonts")
              }
              title={t.elementBar.font}
            >
              {selectedItem.fontFamily}
            </button>
            {openPopover === "fonts" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 210, maxHeight: 320, overflowY: "auto" }}
              >
                <div className="kairo-submenu-list">
                  {KAIRO_FONTS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      className={`kairo-submenu-item ${selectedItem.fontFamily === font ? "active" : ""}`}
                      style={{ fontFamily: `"${font}", sans-serif`, fontSize: 14 }}
                      onClick={() => {
                        onUpdate(selectedItem.id, { fontFamily: font });
                        setOpenPopover(null);
                      }}
                    >
                      <span>{font}</span>
                      {selectedItem.fontFamily === font && (
                        <Check size={14} style={{ marginLeft: "auto" }} />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Vertical Font Size Dropdown (Miro-style) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-size-trigger ${openPopover === "fontSize" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "fontSize" ? null : "fontSize")
              }
              title={t.elementBar.fontSize}
            >
              <span>{Math.round(selectedItem.fontSize)}</span>
              <ChevronDown size={13} />
            </button>
            {openPopover === "fontSize" && (
              <div className="kairo-et-popover kairo-font-size-menu">
                <input
                  type="number"
                  min={8}
                  max={288}
                  className="kairo-font-size-input"
                  value={Math.round(selectedItem.fontSize)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 8 && n <= 288) {
                      onUpdate(selectedItem.id, { fontSize: n });
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setOpenPopover(null);
                  }}
                />
                <div className="kairo-font-size-list">
                  {MIRO_FONT_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`kairo-font-size-opt ${Math.round(selectedItem.fontSize) === sz ? "active" : ""}`}
                      onClick={() => {
                        onUpdate(selectedItem.id, { fontSize: sz });
                        setOpenPopover(null);
                      }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {/* Per-word / per-letter Bold / Italic / Underline / Strikethrough */}
          <button
            type="button"
            className={`kairo-et-btn ${formatState.bold ? "active" : ""}`}
            onClick={() => execInlineCommand("bold")}
            title={t.elementBar.bold}
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            className={`kairo-et-btn ${formatState.italic ? "active" : ""}`}
            onClick={() => execInlineCommand("italic")}
            title="Italic"
          >
            <Italic size={15} />
          </button>
          <button
            type="button"
            className={`kairo-et-btn ${formatState.underline ? "active" : ""}`}
            onClick={() => execInlineCommand("underline")}
            title="Underline"
          >
            <Underline size={15} />
          </button>
          <button
            type="button"
            className={`kairo-et-btn ${formatState.strike ? "active" : ""}`}
            onClick={() => execInlineCommand("strikeThrough")}
            title="Strikethrough"
          >
            <Strikethrough size={15} />
          </button>

          <div className="kairo-et-sep" />

          {/* Expandable Alignment */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "align" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "align" ? null : "align")
              }
              title={t.elementBar.alignment}
            >
              {selectedItem.textAlign === "center" ? (
                <AlignCenter size={15} />
              ) : selectedItem.textAlign === "right" ? (
                <AlignRight size={15} />
              ) : (
                <AlignLeft size={15} />
              )}
            </button>
            {openPopover === "align" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "left" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "left" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignLeft size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "center" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "center" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignCenter size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "right" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "right" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Icon-only Lists */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "lists" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lists" ? null : "lists")
              }
              title={t.elementBar.listMenu}
            >
              <List size={15} />
            </button>
            {openPopover === "lists" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => {
                    execInlineCommand("insertUnorderedList");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.bulletList}
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => {
                    execInlineCommand("insertOrderedList");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.numberedList}
                >
                  <ListOrdered size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Line Height */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "lineHeight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lineHeight" ? null : "lineHeight")
              }
              title={t.elementBar.lineHeight}
            >
              <MoveVertical size={15} />
            </button>
            {openPopover === "lineHeight" && (
              <div className="kairo-et-popover" style={{ minWidth: 110 }}>
                <div className="kairo-submenu-list">
                  {[1.0, 1.15, 1.25, 1.5, 2.0].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      className={`kairo-submenu-item ${Math.abs(selectedItem.lineHeight - lh) < 0.03 ? "active" : ""}`}
                      onClick={() => {
                        onUpdate(selectedItem.id, { lineHeight: lh });
                        setOpenPopover(null);
                      }}
                    >
                      {lh.toFixed(lh === 1 || lh === 2 ? 1 : 2)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {/* Per-word / Per-letter Text Color */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-color-trigger"
              onClick={() =>
                setOpenPopover(openPopover === "textColor" ? null : "textColor")
              }
              title={t.elementBar.textColor}
            >
              <span
                className="kairo-et-color-dot"
                style={{ background: formatState.color ?? selectedItem.color }}
              />
              <span>A</span>
            </button>
            {openPopover === "textColor" && (
              <div className="kairo-et-popover" style={{ minWidth: 224 }}>
                <div className="kairo-submenu-title">{t.elementBar.textColor}</div>
                <div className="kairo-palette-grid">
                  {TEXT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        execInlineCommand("foreColor", color);
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
                <div className="kairo-divider" style={{ margin: "10px 0 8px" }} />
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <span>{t.menu.customColor}</span>
                  <input
                    type="color"
                    value={formatState.color ?? selectedItem.color}
                    onChange={(e) => execInlineCommand("foreColor", e.target.value)}
                    style={{ width: 32, height: 22, border: "none", background: "transparent" }}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Per-word Text Highlight */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "inlineHighlight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(
                  openPopover === "inlineHighlight" ? null : "inlineHighlight"
                )
              }
              title={t.elementBar.textHighlight}
            >
              <Highlighter size={15} />
            </button>
            {openPopover === "inlineHighlight" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.textHighlight}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      execInlineCommand("hiliteColor", "transparent");
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {HIGHLIGHT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        execInlineCommand("hiliteColor", color);
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Box Background Color */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "boxBg" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "boxBg" ? null : "boxBg")
              }
              title={t.elementBar.fillColor}
            >
              <PaintBucket size={15} />
            </button>
            {openPopover === "boxBg" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.fillColor}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      onUpdate(selectedItem.id, { backgroundColor: "transparent" });
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {HIGHLIGHT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        onUpdate(selectedItem.id, { backgroundColor: color });
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Box Border Color & Width */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "boxBorder" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "boxBorder" ? null : "boxBorder")
              }
              title={t.elementBar.textBorder}
            >
              <Square size={15} />
            </button>
            {openPopover === "boxBorder" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.textBorder}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      onUpdate(selectedItem.id, { borderColor: "transparent" });
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {TEXT_COLORS.slice(0, 14).map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        onUpdate(selectedItem.id, {
                          borderColor: color,
                          borderWidth: selectedItem.borderWidth || 2,
                        });
                      }}
                    />
                  ))}
                </div>
                <div className="kairo-divider" style={{ margin: "10px 0 8px" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600 }}>
                  <span>{t.elementBar.strokeWidth}</span>
                  <span>{selectedItem.borderWidth || 2}px</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={selectedItem.borderWidth || 2}
                  onChange={(e) =>
                    onUpdate(selectedItem.id, { borderWidth: Number(e.target.value) })
                  }
                  style={{ width: "100%", marginTop: 4 }}
                />
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {Boolean(selectedItem.rotation) && (
            <button
              type="button"
              className="kairo-et-btn kairo-et-angle-reset"
              onClick={() => {
                onUpdate(selectedItem.id, { rotation: 0 });
                const boxEl = boxRefs.current[selectedItem.id];
                if (boxEl) {
                  syncConnectedArrows(
                    selectedItem.id,
                    selectedItem.x,
                    selectedItem.y,
                    boxEl.offsetWidth,
                    boxEl.offsetHeight,
                    0
                  );
                }
              }}
              title="Resetar rotação para 0°"
            >
              <RotateCw size={13} />
              <span>{normalizeDegrees(selectedItem.rotation ?? 0)}°</span>
            </button>
          )}

          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => onDuplicate(selectedItem.id)}
            title={t.elementBar.duplicate}
          >
            <Copy size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            style={{ color: "var(--kairo-danger)" }}
            onClick={() => deleteWithAttachedStrokes(selectedItem.id)}
            title={t.elementBar.delete}
          >
            <Trash2 size={15} />
          </button>
        </div>
        );
      })()}
    </>
  );
};

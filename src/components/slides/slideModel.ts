import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { KairoRichText } from "../../types/kairo";

export interface SlideFrameEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  opacity?: number;
  name?: string | null;
  isDeleted?: boolean;
  locked?: boolean;
  frameId?: string | null;
  containerId?: string | null;
  backgroundColor?: string;
  strokeColor?: string;
  strokeWidth?: number;
  roundness?: { type: number } | null;
  points?: readonly [number, number][];
  fileId?: string;
  text?: string;
  fontSize?: number;
  textAlign?: string;
  version: number;
  versionNonce: number;
  customData?: {
    kairoSlide?: boolean;
    kairoSlideBg?: string;
    slideOrder?: number;
    [k: string]: unknown;
  };
}

export const SLIDE_16_9 = { width: 1280, height: 720 };
export const SLIDE_GAP = 100;

/** Returns all non-deleted frames ordered by `slideOrder` (falling back to natural reading order). */
export function getOrderedSlides(elements: readonly SlideFrameEl[]): SlideFrameEl[] {
  const frames = elements.filter((el) => !el.isDeleted && el.type === "frame");
  return [...frames].sort((a, b) => {
    const oa = a.customData?.slideOrder;
    const ob = b.customData?.slideOrder;
    if (typeof oa === "number" && typeof ob === "number" && oa !== ob) return oa - ob;
    if (typeof oa === "number" && typeof ob !== "number") return -1;
    if (typeof oa !== "number" && typeof ob === "number") return 1;
    if (Math.abs(a.y - b.y) > 220) return a.y - b.y;
    return a.x - b.x;
  });
}

/** Creates a new white 16:9 slide frame placed neatly to the right of the last slide (or at viewport center). */
export function createNextSlideFrame(
  api: ExcalidrawImperativeAPI,
  existingSlides: readonly SlideFrameEl[],
  labelPrefix: string
): SlideFrameEl {
  const nextIndex = existingSlides.length + 1;
  let x: number;
  let y: number;

  if (existingSlides.length > 0) {
    const last = existingSlides[existingSlides.length - 1];
    x = last.x + last.width + SLIDE_GAP;
    y = last.y;
  } else {
    const st = api.getAppState();
    const z = Math.max(0.1, st.zoom.value);
    const cx = window.innerWidth / 2 / z - st.scrollX;
    const cy = window.innerHeight / 2 / z - st.scrollY;
    x = Math.round(cx - SLIDE_16_9.width / 2);
    y = Math.round(cy - SLIDE_16_9.height / 2);
  }

  const maxOrder = existingSlides.reduce(
    (m, s, idx) => Math.max(m, s.customData?.slideOrder ?? idx),
    -1
  );

  const bgId = `slide-bg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const converted = convertToExcalidrawElements([
    {
      type: "rectangle",
      id: bgId,
      x,
      y,
      width: SLIDE_16_9.width,
      height: SLIDE_16_9.height,
      backgroundColor: "#ffffff",
      strokeColor: "transparent",
      strokeWidth: 1,
      fillStyle: "solid",
      roughness: 0,
      roundness: null,
      locked: true,
    } as never,
    {
      type: "frame",
      x,
      y,
      width: SLIDE_16_9.width,
      height: SLIDE_16_9.height,
      name: `${labelPrefix} ${nextIndex}`,
      children: [bgId],
      customData: { kairoSlide: true, slideOrder: maxOrder + 1 },
    } as never,
  ]);

  const frameEl = converted.find((el) => el.type === "frame") ?? converted[converted.length - 1];
  const patchedConverted = converted.map((el) =>
    el.id === bgId
      ? {
          ...el,
          frameId: frameEl.id,
          customData: { kairoSlideBg: frameEl.id },
        }
      : el
  );

  api.updateScene({
    elements: [...api.getSceneElements(), ...patchedConverted] as never,
    appState: { selectedElementIds: { [frameEl.id]: true } },
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });

  return frameEl as unknown as SlideFrameEl;
}

/** Persists an explicit slide order across all frames on the board. */
export function reorderSlides(api: ExcalidrawImperativeAPI, orderedIds: string[]) {
  const orderMap = new Map(orderedIds.map((id, idx) => [id, idx]));
  const els = api.getSceneElements() as unknown as SlideFrameEl[];
  api.updateScene({
    elements: els.map((el) => {
      const idx = orderMap.get(el.id);
      if (idx === undefined) return el;
      return {
        ...el,
        customData: { ...el.customData, kairoSlide: true, slideOrder: idx },
        version: el.version + 1,
        versionNonce: Math.floor(Math.random() * 2e9),
      };
    }) as never,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}

/** Renames a slide frame cleanly. */
export function renameSlideFrame(api: ExcalidrawImperativeAPI, slideId: string, nextName: string) {
  const els = api.getSceneElements() as unknown as SlideFrameEl[];
  api.updateScene({
    elements: els.map((el) =>
      el.id === slideId
        ? {
            ...el,
            name: nextName.trim() || el.name || "Slide",
            version: el.version + 1,
            versionNonce: Math.floor(Math.random() * 2e9),
          }
        : el
    ) as never,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}

/** Deletes a slide frame (and elements bound inside it via frameId). */
export function deleteSlideFrame(api: ExcalidrawImperativeAPI, slideId: string) {
  const els = api.getSceneElements() as unknown as SlideFrameEl[];
  api.updateScene({
    elements: els.map((el) =>
      el.id === slideId || el.frameId === slideId
        ? {
            ...el,
            isDeleted: true,
            version: el.version + 1,
            versionNonce: Math.floor(Math.random() * 2e9),
          }
        : el
    ) as never,
    captureUpdate: CaptureUpdateAction.IMMEDIATELY,
  });
}

let activeCameraRaf = 0;

/** Smooth Miro/Prezi-style camera glide that centers a slide frame in the viewport. */
export function animateCameraToSlide(
  api: ExcalidrawImperativeAPI,
  slide: Pick<SlideFrameEl, "x" | "y" | "width" | "height">,
  options?: { padX?: number; padY?: number; durationMs?: number }
) {
  if (activeCameraRaf) {
    cancelAnimationFrame(activeCameraRaf);
    activeCameraRaf = 0;
  }

  const padX = options?.padX ?? 64;
  const padY = options?.padY ?? 72;
  const duration = options?.durationMs ?? 420;

  const vw = Math.max(320, window.innerWidth - padX * 2);
  const vh = Math.max(240, window.innerHeight - padY * 2);
  const targetZoom = Math.max(
    0.15,
    Math.min(3, Math.min(vw / Math.max(1, slide.width), vh / Math.max(1, slide.height)))
  );
  const cx = slide.x + slide.width / 2;
  const cy = slide.y + slide.height / 2;
  const targetScrollX = window.innerWidth / 2 / targetZoom - cx;
  const targetScrollY = window.innerHeight / 2 / targetZoom - cy;

  const st = api.getAppState();
  const startZoom = st.zoom.value;
  const startScrollX = st.scrollX;
  const startScrollY = st.scrollY;

  if (duration <= 0) {
    api.updateScene({
      appState: {
        scrollX: targetScrollX,
        scrollY: targetScrollY,
        zoom: { value: targetZoom as never },
      } as never,
    });
    return;
  }

  const startTime = performance.now();
  const easeInOutCubic = (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

  const step = (now: number) => {
    const raw = Math.min(1, (now - startTime) / duration);
    const k = easeInOutCubic(raw);
    const z = startZoom + (targetZoom - startZoom) * k;
    const sx = startScrollX + (targetScrollX - startScrollX) * k;
    const sy = startScrollY + (targetScrollY - startScrollY) * k;
    api.updateScene({
      appState: {
        scrollX: sx,
        scrollY: sy,
        zoom: { value: z as never },
      } as never,
    });
    if (raw < 1) {
      activeCameraRaf = requestAnimationFrame(step);
    } else {
      activeCameraRaf = 0;
    }
  };

  activeCameraRaf = requestAnimationFrame(step);
}

export type SlidePreviewItem =
  | {
      kind: "shape";
      shape: "rect" | "ellipse" | "diamond";
      x: number;
      y: number;
      w: number;
      h: number;
      fill: string;
      stroke: string;
      strokeWidth: number;
      round: number;
      angleDeg: number;
      opacity: number;
    }
  | {
      kind: "image";
      x: number;
      y: number;
      w: number;
      h: number;
      href: string;
      angleDeg: number;
      opacity: number;
    }
  | {
      kind: "text";
      x: number;
      y: number;
      w: number;
      h: number;
      lines: string[];
      color: string;
      fontSize: number;
      align: "start" | "middle" | "end";
      angleDeg: number;
      opacity: number;
    }
  | {
      kind: "path";
      points: [number, number][];
      stroke: string;
      strokeWidth: number;
      opacity: number;
    };

export interface SlidePreviewData {
  bgColor: string;
  items: SlidePreviewItem[];
}

function getElBounds(e: SlideFrameEl): [number, number, number, number] {
  if (e.points && e.points.length > 0) {
    let minX = Infinity,
      minY = Infinity,
      maxX = -Infinity,
      maxY = -Infinity;
    for (const [px, py] of e.points) {
      const gx = e.x + px;
      const gy = e.y + py;
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      if (gx > maxX) maxX = gx;
      if (gy > maxY) maxY = gy;
    }
    return [minX, minY, maxX, maxY];
  }
  return [e.x, e.y, e.x + Math.abs(e.width || 20), e.y + Math.abs(e.height || 20)];
}

/** Collects ALL elements inside/overlapping a slide in true z-order (images, stickers, shapes, notes, texts, arrows, drawings). */
export function getSlidePreviewData(
  slide: SlideFrameEl,
  allElements: readonly SlideFrameEl[],
  richTexts: readonly KairoRichText[],
  fallbackBg: string,
  files: Record<string, { dataURL?: string }> = {}
): SlidePreviewData {
  let bgColor = fallbackBg;
  const items: SlidePreviewItem[] = [];
  const sx1 = slide.x;
  const sy1 = slide.y;
  const sx2 = slide.x + slide.width;
  const sy2 = slide.y + slide.height;

  const pushRichText = (rt: KairoRichText) => {
    const estW = rt.autoWidth === false ? rt.width : Math.max(40, rt.width || 160);
    const plain = rt.html
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(div|p|li)>/gi, "\n")
      .replace(/<[^>]+>/g, "")
      .replace(/&nbsp;/g, " ")
      .trim();
    const lines = plain ? plain.split("\n").slice(0, 6) : [];
    const estH = Math.max(20, lines.length * (rt.fontSize || 20) * (rt.lineHeight || 1.2));
    if (rt.x + estW < sx1 || rt.x > sx2 || rt.y + estH < sy1 || rt.y > sy2) return;

    const op = (rt.opacity ?? 100) / 100;
    const rot = rt.rotation ?? 0;
    if (
      (rt.backgroundColor && rt.backgroundColor !== "transparent") ||
      (rt.borderColor && rt.borderColor !== "transparent")
    ) {
      items.push({
        kind: "shape",
        shape: "rect",
        x: rt.x - sx1,
        y: rt.y - sy1,
        w: estW,
        h: estH + 8,
        fill: rt.backgroundColor || "transparent",
        stroke: rt.borderColor || "transparent",
        strokeWidth: rt.borderWidth || 1,
        round: 4,
        angleDeg: rot,
        opacity: op,
      });
    }
    if (lines.length > 0) {
      items.push({
        kind: "text",
        x: rt.x - sx1,
        y: rt.y - sy1,
        w: estW,
        h: estH,
        lines,
        color: rt.color || "#0f172a",
        fontSize: rt.fontSize || 24,
        align: rt.textAlign === "center" ? "middle" : rt.textAlign === "right" ? "end" : "start",
        angleDeg: rot,
        opacity: op,
      });
    }
  };

  // Back-layer rich texts first
  for (const rt of richTexts) {
    if (rt.layer !== "front") pushRichText(rt);
  }

  // Excalidraw elements in exact canvas z-order
  for (const e of allElements) {
    if (e.isDeleted || e.id === slide.id || e.type === "frame") continue;
    if (e.customData?.kairoSlideBg === slide.id) {
      if (e.backgroundColor && e.backgroundColor !== "transparent") {
        bgColor = e.backgroundColor;
      }
      continue;
    }

    const [ex1, ey1, ex2, ey2] = getElBounds(e);
    const overlaps = e.frameId === slide.id || !(ex2 < sx1 || ex1 > sx2 || ey2 < sy1 || ey1 > sy2);
    if (!overlaps) continue;

    const op = (e.opacity ?? 100) / 100;
    const angleDeg = ((e.angle ?? 0) * 180) / Math.PI;

    if ((e.type === "freedraw" || e.type === "line" || e.type === "arrow") && e.points?.length) {
      items.push({
        kind: "path",
        points: e.points.map(([px, py]) => [e.x + px - sx1, e.y + py - sy1]),
        stroke: e.strokeColor && e.strokeColor !== "transparent" ? e.strokeColor : "#0f172a",
        strokeWidth: Math.max(1.5, e.strokeWidth ?? 2),
        opacity: op,
      });
      continue;
    }

    if (e.type === "image" && e.fileId && files[e.fileId]?.dataURL) {
      items.push({
        kind: "image",
        x: e.x - sx1,
        y: e.y - sy1,
        w: Math.max(8, Math.abs(e.width || 40)),
        h: Math.max(8, Math.abs(e.height || 40)),
        href: files[e.fileId].dataURL!,
        angleDeg,
        opacity: op,
      });
      continue;
    }

    if (e.type === "text" && e.text) {
      const lines = e.text.split("\n").slice(0, 6);
      items.push({
        kind: "text",
        x: e.x - sx1,
        y: e.y - sy1,
        w: Math.max(16, Math.abs(e.width || 40)),
        h: Math.max(16, Math.abs(e.height || 30)),
        lines,
        color: e.strokeColor && e.strokeColor !== "transparent" ? e.strokeColor : "#0f172a",
        fontSize: e.fontSize ?? 22,
        align: e.textAlign === "center" ? "middle" : e.textAlign === "right" ? "end" : "start",
        angleDeg,
        opacity: op,
      });
      continue;
    }

    items.push({
      kind: "shape",
      shape: e.type === "ellipse" ? "ellipse" : e.type === "diamond" ? "diamond" : "rect",
      x: e.x - sx1,
      y: e.y - sy1,
      w: Math.max(8, Math.abs(e.width || 40)),
      h: Math.max(8, Math.abs(e.height || 30)),
      fill:
        e.backgroundColor && e.backgroundColor !== "transparent"
          ? e.backgroundColor
          : e.type === "image"
            ? "#cbd5e1"
            : "transparent",
      stroke: e.strokeColor && e.strokeColor !== "transparent" ? e.strokeColor : "transparent",
      strokeWidth: e.strokeWidth ?? 1.5,
      round: e.roundness ? 6 : 1,
      angleDeg,
      opacity: op,
    });
  }

  // Front-layer rich texts last (on top of images/shapes)
  for (const rt of richTexts) {
    if (rt.layer === "front") pushRichText(rt);
  }

  return { bgColor, items };
}

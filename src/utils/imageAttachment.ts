import type { KairoRichText } from "../types/kairo";

export interface ImageRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AttachableExcalidrawEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  locked?: boolean;
  containerId?: string | null;
  points?: readonly [number, number][];
  strokeWidth?: number;
  fontSize?: number;
  version?: number;
  versionNonce?: number;
  customData?: Record<string, unknown>;
}

export function getAttachableCenter(el: AttachableExcalidrawEl): [number, number] {
  if (el.points && el.points.length > 0) {
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const [px, py] of el.points) {
      const gx = el.x + px;
      const gy = el.y + py;
      if (gx < minX) minX = gx;
      if (gy < minY) minY = gy;
      if (gx > maxX) maxX = gx;
      if (gy > maxY) maxY = gy;
    }
    return [(minX + maxX) / 2, (minY + maxY) / 2];
  }
  return [el.x + el.width / 2, el.y + el.height / 2];
}

export function isPointInsideRect(px: number, py: number, rect: ImageRect, margin = 0): boolean {
  return (
    px >= rect.x - margin &&
    px <= rect.x + rect.width + margin &&
    py >= rect.y - margin &&
    py <= rect.y + rect.height + margin
  );
}

/**
 * Moves and proportionally scales an Excalidraw element (drawing, arrow, shape, text)
 * attached on top of an image when that image is moved or resized.
 */
export function transformExcalidrawElWithImage<T extends AttachableExcalidrawEl>(
  el: T,
  prev: ImageRect,
  next: ImageRect
): T {
  const scaleX = next.width / Math.max(1, prev.width);
  const scaleY = next.height / Math.max(1, prev.height);
  const isResized = Math.abs(scaleX - 1) > 1e-4 || Math.abs(scaleY - 1) > 1e-4;
  const uniformScale = (scaleX + scaleY) / 2;

  const newX = next.x + (el.x - prev.x) * scaleX;
  const newY = next.y + (el.y - prev.y) * scaleY;

  if (!isResized) {
    return {
      ...el,
      x: newX,
      y: newY,
      version: (el.version ?? 0) + 1,
      versionNonce: Math.floor(Math.random() * 2_000_000_000),
    };
  }

  const nextPoints =
    el.points && el.points.length > 0
      ? el.points.map(([px, py]): [number, number] => [px * scaleX, py * scaleY])
      : el.points;

  const nextStrokeWidth =
    typeof el.strokeWidth === "number"
      ? Math.max(0.5, Number((el.strokeWidth * uniformScale).toFixed(4)))
      : el.strokeWidth;

  const nextFontSize =
    el.type === "text" && typeof el.fontSize === "number"
      ? Math.max(6, Number((el.fontSize * uniformScale).toFixed(4)))
      : el.fontSize;

  return {
    ...el,
    x: newX,
    y: newY,
    width: el.width * scaleX,
    height: el.height * scaleY,
    ...(nextPoints ? { points: nextPoints } : {}),
    ...(nextStrokeWidth !== undefined ? { strokeWidth: nextStrokeWidth } : {}),
    ...(nextFontSize !== undefined ? { fontSize: nextFontSize } : {}),
    version: (el.version ?? 0) + 1,
    versionNonce: Math.floor(Math.random() * 2_000_000_000),
  };
}

function estimateRichTextCenter(rt: KairoRichText): [number, number] {
  const plain = rt.html.replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ");
  const lines = plain.split(/\n/);
  const longest = lines.reduce((m, l) => Math.max(m, l.length), 1);
  const estW =
    rt.autoWidth === false
      ? rt.width
      : Math.min(920, Math.max(24, longest * rt.fontSize * 0.56));
  const estH = Math.max(rt.fontSize, lines.length * rt.fontSize * rt.lineHeight);
  return [rt.x + estW / 2, rt.y + estH / 2];
}

export function isRichTextAttachedToImage(rt: KairoRichText, rect: ImageRect): boolean {
  if (rt.layer !== "front") return false;
  const [cx, cy] = estimateRichTextCenter(rt);
  return isPointInsideRect(cx, cy, rect, 0);
}

/**
 * Moves and proportionally scales a KairoRichText placed on top of an image.
 * Pass `skipInsideCheck = true` when membership was already frozen at drag start.
 */
export function transformRichTextWithImage(
  rt: KairoRichText,
  prev: ImageRect,
  next: ImageRect,
  skipInsideCheck = false
): KairoRichText | null {
  if (rt.layer !== "front") return null;
  if (!skipInsideCheck && !isRichTextAttachedToImage(rt, prev)) return null;

  const scaleX = next.width / Math.max(1, prev.width);
  const scaleY = next.height / Math.max(1, prev.height);
  const isResized = Math.abs(scaleX - 1) > 1e-4 || Math.abs(scaleY - 1) > 1e-4;
  const uniformScale = (scaleX + scaleY) / 2;

  const newX = next.x + (rt.x - prev.x) * scaleX;
  const newY = next.y + (rt.y - prev.y) * scaleY;

  if (!isResized) {
    return { ...rt, x: newX, y: newY };
  }

  return {
    ...rt,
    x: newX,
    y: newY,
    width: Math.max(24, rt.width * scaleX),
    fontSize: Math.max(8, Math.min(288, Number((rt.fontSize * uniformScale).toFixed(4)))),
  };
}

export function transformPointWithImage(
  px: number,
  py: number,
  prev: ImageRect,
  next: ImageRect
): [number, number] | null {
  if (!isPointInsideRect(px, py, prev)) return null;
  const scaleX = next.width / Math.max(1, prev.width);
  const scaleY = next.height / Math.max(1, prev.height);
  return [
    next.x + (px - prev.x) * scaleX,
    next.y + (py - prev.y) * scaleY,
  ];
}

export interface ScreenBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface FloatingBarLayout {
  left: number;
  top: number;
  placement: "above" | "below";
  openPopoversUp: boolean;
}

/**
 * Computes Miro-style smart positioning for a contextual element toolbar:
 * - Prefers centered ABOVE the selected element (clearing rotation/connector handles).
 * - Automatically flips BELOW when there isn't enough space above.
 * - Clamps cleanly inside the viewport so it never overlaps Kairo's docks or gets clipped.
 */
export function computeFloatingBarPosition(
  anchor: ScreenBox,
  barWidth: number,
  barHeight: number,
  toolbarAtTop: boolean
): FloatingBarLayout {
  const vwW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const vwH = typeof window !== "undefined" ? window.innerHeight : 800;

  const topSafe = toolbarAtTop ? 80 : 62;
  const bottomSafe = 68;
  const leftSafe = toolbarAtTop ? 16 : 80;
  const rightSafe = 16;

  const gapAbove = 30;
  const gapBelow = 22;

  const aboveTop = anchor.top - gapAbove - barHeight;
  const belowTop = anchor.bottom + gapBelow;
  const fitsAbove = aboveTop >= topSafe;
  const fitsBelow = belowTop + barHeight <= vwH - bottomSafe;

  let top: number;
  let placement: "above" | "below";

  if (fitsAbove) {
    top = aboveTop;
    placement = "above";
  } else if (fitsBelow) {
    top = belowTop;
    placement = "below";
  } else {
    const spaceAbove = anchor.top - topSafe;
    const spaceBelow = vwH - bottomSafe - anchor.bottom;
    if (spaceBelow > spaceAbove) {
      placement = "below";
      top = Math.min(belowTop, vwH - bottomSafe - barHeight);
    } else {
      placement = "above";
      top = Math.max(aboveTop, topSafe);
    }
  }

  top = Math.max(topSafe, Math.min(vwH - bottomSafe - barHeight, top));

  const centerX = (anchor.left + anchor.right) / 2;
  const maxLeft = Math.max(leftSafe, vwW - rightSafe - barWidth);
  const left = Math.max(leftSafe, Math.min(maxLeft, centerX - barWidth / 2));

  // Open popovers upward when the bar sits in the lower portion of the viewport
  const openPopoversUp = top > vwH - 310;

  return { left, top, placement, openPopoversUp };
}

type SceneLikeEl = {
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  points?: readonly [number, number][];
};

/** Computes the combined screen-space bounding box for one or more Excalidraw scene elements. */
export function getElementsScreenBox(
  elements: readonly SceneLikeEl[],
  viewport: { scrollX: number; scrollY: number; zoom: number },
  offsetLeft = 0,
  offsetTop = 0
): ScreenBox | null {
  if (elements.length === 0) return null;
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const el of elements) {
    if (el.points && el.points.length > 0) {
      for (const [px, py] of el.points) {
        const sx = el.x + px;
        const sy = el.y + py;
        if (sx < minX) minX = sx;
        if (sy < minY) minY = sy;
        if (sx > maxX) maxX = sx;
        if (sy > maxY) maxY = sy;
      }
      continue;
    }
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    const angle = el.angle ?? 0;
    const corners: [number, number][] = [
      [el.x, el.y],
      [el.x + el.width, el.y],
      [el.x + el.width, el.y + el.height],
      [el.x, el.y + el.height],
    ];
    if (angle) {
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      for (const [x, y] of corners) {
        const dx = x - cx;
        const dy = y - cy;
        const rx = cx + dx * cos - dy * sin;
        const ry = cy + dx * sin + dy * cos;
        if (rx < minX) minX = rx;
        if (ry < minY) minY = ry;
        if (rx > maxX) maxX = rx;
        if (ry > maxY) maxY = ry;
      }
    } else {
      if (el.x < minX) minX = el.x;
      if (el.y < minY) minY = el.y;
      if (el.x + el.width > maxX) maxX = el.x + el.width;
      if (el.y + el.height > maxY) maxY = el.y + el.height;
    }
  }

  if (!Number.isFinite(minX)) return null;
  const z = viewport.zoom;
  return {
    left: offsetLeft + (minX + viewport.scrollX) * z,
    top: offsetTop + (minY + viewport.scrollY) * z,
    right: offsetLeft + (maxX + viewport.scrollX) * z,
    bottom: offsetTop + (maxY + viewport.scrollY) * z,
  };
}

import { convertToExcalidrawElements } from "@excalidraw/excalidraw";

export interface RawFreedrawElement {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  angle?: number;
  strokeColor: string;
  strokeWidth: number;
  opacity?: number;
  isDeleted?: boolean;
  locked?: boolean;
  points?: readonly [number, number][];
  pressures?: readonly number[];
  containerId?: string | null;
  groupIds?: readonly string[];
  version?: number;
  versionNonce?: number;
  updated?: number;
  index?: unknown;
}

function rdpSimplify(
  pts: readonly [number, number][],
  epsilon: number
): [number, number][] {
  if (pts.length <= 2) return pts.map((p) => [p[0], p[1]]);
  const first = pts[0];
  const last = pts[pts.length - 1];
  let maxDist = 0;
  let index = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const d = distToSegment(pts[i][0], pts[i][1], first[0], first[1], last[0], last[1]);
    if (d > maxDist) {
      maxDist = d;
      index = i;
    }
  }
  if (maxDist > epsilon) {
    const left = rdpSimplify(pts.slice(0, index + 1), epsilon);
    const right = rdpSimplify(pts.slice(index), epsilon);
    return [...left.slice(0, -1), ...right];
  }
  return [
    [first[0], first[1]],
    [last[0], last[1]],
  ];
}

function buildClosedPolygonElement(
  el: RawFreedrawElement,
  vertices: readonly [number, number][]
): unknown[] {
  const closed = [...vertices, vertices[0]];
  const origin = closed[0];
  let pMinX = Infinity;
  let pMinY = Infinity;
  let pMaxX = -Infinity;
  let pMaxY = -Infinity;
  const localPts = closed.map(([vx, vy]) => {
    const lx = vx - origin[0];
    const ly = vy - origin[1];
    if (lx < pMinX) pMinX = lx;
    if (ly < pMinY) pMinY = ly;
    if (lx > pMaxX) pMaxX = lx;
    if (ly > pMaxY) pMaxY = ly;
    return [lx, ly];
  });

  return convertToExcalidrawElements([
    {
      type: "line",
      x: el.x + origin[0],
      y: el.y + origin[1],
      width: Math.max(1, pMaxX - pMinX),
      height: Math.max(1, pMaxY - pMinY),
      points: localPts,
      strokeColor: el.strokeColor,
      strokeWidth: el.strokeWidth,
      backgroundColor: "transparent",
      fillStyle: "solid",
      roughness: 0,
    } as never,
  ]);
}

/**
 * Recognizes a freehand stroke and converts it into a clean Excalidraw shape
 * (line, triangle, rectangle, diamond, parallelogram, pentagon/hexagon, star, or ellipse/circle).
 */
export function recognizeSmartShape(el: RawFreedrawElement): unknown[] | null {
  if (el.type !== "freedraw" || !el.points || el.points.length < 5) return null;
  const pts = el.points;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let pathLen = 0;

  for (let i = 0; i < pts.length; i++) {
    const [px, py] = pts[i];
    if (px < minX) minX = px;
    if (py < minY) minY = py;
    if (px > maxX) maxX = px;
    if (py > maxY) maxY = py;
    if (i > 0) {
      pathLen += Math.hypot(px - pts[i - 1][0], py - pts[i - 1][1]);
    }
  }

  const w = maxX - minX;
  const h = maxY - minY;
  const diag = Math.hypot(w, h);
  if (diag < 22 || pathLen < 20) return null;

  const first = pts[0];
  const last = pts[pts.length - 1];
  const startEndDist = Math.hypot(last[0] - first[0], last[1] - first[1]);

  // 1. Straight line detection
  if (startEndDist / pathLen > 0.87) {
    const dx = last[0] - first[0];
    const dy = last[1] - first[1];
    return convertToExcalidrawElements([
      {
        type: "line",
        x: el.x + first[0],
        y: el.y + first[1],
        width: Math.abs(dx),
        height: Math.abs(dy),
        points: [
          [0, 0],
          [dx, dy],
        ],
        strokeColor: el.strokeColor,
        strokeWidth: el.strokeWidth,
        roughness: 0,
      } as never,
    ]);
  }

  // 2. Closed shape detection
  if (startEndDist > Math.max(60, diag * 0.4) || w < 18 || h < 18) {
    return null;
  }

  // Simplify closed contour using Ramer-Douglas-Peucker to detect real polygon corners
  const closedInput: [number, number][] = [...pts.map((p): [number, number] => [p[0], p[1]]), [first[0], first[1]]];
  let simplified = rdpSimplify(closedInput, diag * 0.065);
  // Drop duplicate closing endpoint
  if (
    simplified.length > 1 &&
    Math.hypot(
      simplified[0][0] - simplified[simplified.length - 1][0],
      simplified[0][1] - simplified[simplified.length - 1][1]
    ) <
      diag * 0.14
  ) {
    simplified = simplified.slice(0, -1);
  }
  // Merge vertices that are very close together (e.g. overshoot at start/end)
  const corners: [number, number][] = [];
  for (const v of simplified) {
    if (
      corners.length === 0 ||
      Math.hypot(
        v[0] - corners[corners.length - 1][0],
        v[1] - corners[corners.length - 1][1]
      ) >=
        diag * 0.13
    ) {
      corners.push(v);
    }
  }
  if (
    corners.length > 2 &&
    Math.hypot(
      corners[0][0] - corners[corners.length - 1][0],
      corners[0][1] - corners[corners.length - 1][1]
    ) <
      diag * 0.13
  ) {
    corners.pop();
  }

  // Compute radial fit errors for circle/ellipse, rectangle, diamond
  const cx = minX + w / 2;
  const cy = minY + h / 2;
  const rx = w / 2;
  const ry = h / 2;

  let ellipseErr = 0;
  let rectErr = 0;
  let diamondErr = 0;

  for (let i = 0; i < pts.length; i++) {
    const nx = (pts[i][0] - cx) / rx;
    const ny = (pts[i][1] - cy) / ry;
    ellipseErr += Math.abs(Math.hypot(nx, ny) - 1);
    rectErr += Math.abs(Math.max(Math.abs(nx), Math.abs(ny)) - 1);
    diamondErr += Math.abs(Math.abs(nx) + Math.abs(ny) - 1);
  }
  ellipseErr /= pts.length;
  rectErr /= pts.length;
  diamondErr /= pts.length;

  // 2a. Triangle (exactly 3 detected corners!)
  if (corners.length === 3) {
    return buildClosedPolygonElement(el, corners);
  }

  // 2b. Four-sided shapes: Diamond, Rectangle, or Parallelogram/Quad
  if (corners.length === 4) {
    if (diamondErr < rectErr * 0.88 && diamondErr < ellipseErr) {
      return convertToExcalidrawElements([
        {
          type: "diamond",
          x: el.x + minX,
          y: el.y + minY,
          width: w,
          height: h,
          strokeColor: el.strokeColor,
          strokeWidth: el.strokeWidth,
          backgroundColor: "transparent",
          fillStyle: "solid",
          roughness: 0,
        } as never,
      ]);
    }
    if (rectErr < 0.2) {
      return convertToExcalidrawElements([
        {
          type: "rectangle",
          x: el.x + minX,
          y: el.y + minY,
          width: w,
          height: h,
          strokeColor: el.strokeColor,
          strokeWidth: el.strokeWidth,
          backgroundColor: "transparent",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
        } as never,
      ]);
    }
    // Slanted 4-sided polygon (e.g. parallelogram or trapezoid)
    return buildClosedPolygonElement(el, corners);
  }

  // 2c. Circle / Ellipse (smooth curve with low ellipse error)
  if (ellipseErr < 0.17) {
    const ratio = w / h;
    const isNearCircle = ratio >= 0.85 && ratio <= 1.15;
    const finalW = isNearCircle ? (w + h) / 2 : w;
    const finalH = isNearCircle ? (w + h) / 2 : h;
    return convertToExcalidrawElements([
      {
        type: "ellipse",
        x: el.x + cx - finalW / 2,
        y: el.y + cy - finalH / 2,
        width: finalW,
        height: finalH,
        strokeColor: el.strokeColor,
        strokeWidth: el.strokeWidth,
        backgroundColor: "transparent",
        fillStyle: "solid",
        roughness: 0,
      } as never,
    ]);
  }

  // 2d. Pentagon / Hexagon / Star (5–10 corners)
  if (corners.length >= 5 && corners.length <= 10) {
    return buildClosedPolygonElement(el, corners);
  }

  // Fallback: rectangle if it strongly fits a box
  if (rectErr < 0.18) {
    return convertToExcalidrawElements([
      {
        type: "rectangle",
        x: el.x + minX,
        y: el.y + minY,
        width: w,
        height: h,
        strokeColor: el.strokeColor,
        strokeWidth: el.strokeWidth,
        backgroundColor: "transparent",
        fillStyle: "solid",
        roughness: 0,
        roundness: { type: 3 },
      } as never,
    ]);
  }

  return null;
}

function distToSegment(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * Precision-erases only the portions of freedraw strokes touched by the eraser segment.
 * Splits strokes cleanly when erased in the middle.
 */
export function eraseFreehandAtSegment(
  elements: readonly RawFreedrawElement[],
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  radius: number
): { changed: boolean; elements: RawFreedrawElement[] } {
  const segMinX = Math.min(x1, x2) - radius;
  const segMaxX = Math.max(x1, x2) + radius;
  const segMinY = Math.min(y1, y2) - radius;
  const segMaxY = Math.max(y1, y2) + radius;

  let changed = false;
  const result: RawFreedrawElement[] = [];

  for (const el of elements) {
    if (
      el.isDeleted ||
      el.locked ||
      el.type !== "freedraw" ||
      !el.points ||
      el.points.length < 2
    ) {
      result.push(el);
      continue;
    }

    // Fast bounding box check
    const pad = Math.max(radius, (el.strokeWidth || 2) * 2);
    if (
      el.x + el.width + pad < segMinX ||
      el.x - pad > segMaxX ||
      el.y + el.height + pad < segMinY ||
      el.y - pad > segMaxY
    ) {
      result.push(el);
      continue;
    }

    const runs: [number, number][][] = [];
    let currentRun: [number, number][] = [];
    let hitAny = false;

    for (const pt of el.points) {
      const wx = el.x + pt[0];
      const wy = el.y + pt[1];
      const d = distToSegment(wx, wy, x1, y1, x2, y2);
      if (d <= radius + (el.strokeWidth || 2) * 0.6) {
        hitAny = true;
        if (currentRun.length >= 2) {
          runs.push(currentRun);
        }
        currentRun = [];
      } else {
        currentRun.push([wx, wy]);
      }
    }
    if (currentRun.length >= 2) {
      runs.push(currentRun);
    }

    if (!hitAny) {
      result.push(el);
      continue;
    }

    changed = true;
    if (runs.length === 0) {
      result.push({
        ...el,
        isDeleted: true,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      });
      continue;
    }

    runs.forEach((run, idx) => {
      const originX = run[0][0];
      const originY = run[0][1];
      let rMinX = Infinity;
      let rMinY = Infinity;
      let rMaxX = -Infinity;
      let rMaxY = -Infinity;
      const localPts: [number, number][] = run.map(([wx, wy]) => {
        const lx = wx - originX;
        const ly = wy - originY;
        if (lx < rMinX) rMinX = lx;
        if (ly < rMinY) rMinY = ly;
        if (lx > rMaxX) rMaxX = lx;
        if (ly > rMaxY) rMaxY = ly;
        return [lx, ly];
      });

      const { index: _ignored, ...baseEl } = el;
      void _ignored;

      result.push({
        ...baseEl,
        id:
          idx === 0
            ? el.id
            : `${el.id}-s${idx}-${Math.random().toString(36).slice(2, 6)}`,
        x: originX,
        y: originY,
        width: Math.max(1, rMaxX - rMinX),
        height: Math.max(1, rMaxY - rMinY),
        points: localPts,
        pressures: [],
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      });
    });
  }

  return { changed, elements: result };
}

function pointInPolygon(
  x: number,
  y: number,
  polygon: readonly [number, number][]
): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const xi = polygon[i][0];
    const yi = polygon[i][1];
    const xj = polygon[j][0];
    const yj = polygon[j][1];
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi || 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function rotatePoint(
  px: number,
  py: number,
  cx: number,
  cy: number,
  angle: number
): [number, number] {
  if (!angle) return [px, py];
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const dx = px - cx;
  const dy = py - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

function segmentsIntersect(
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
  dx: number,
  dy: number
): boolean {
  if (
    Math.max(ax, bx) < Math.min(cx, dx) ||
    Math.max(cx, dx) < Math.min(ax, bx) ||
    Math.max(ay, by) < Math.min(cy, dy) ||
    Math.max(cy, dy) < Math.min(ay, by)
  ) {
    return false;
  }
  const cross = (ox: number, oy: number, px: number, py: number, qx: number, qy: number) =>
    (px - ox) * (qy - oy) - (py - oy) * (qx - ox);

  const d1 = cross(cx, cy, dx, dy, ax, ay);
  const d2 = cross(cx, cy, dx, dy, bx, by);
  const d3 = cross(ax, ay, bx, by, cx, cy);
  const d4 = cross(ax, ay, bx, by, dx, dy);

  if (((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))) {
    return true;
  }
  const onSeg = (px: number, py: number, qx: number, qy: number, rx: number, ry: number) =>
    rx >= Math.min(px, qx) - 1e-6 &&
    rx <= Math.max(px, qx) + 1e-6 &&
    ry >= Math.min(py, qy) - 1e-6 &&
    ry <= Math.max(py, qy) + 1e-6;

  if (Math.abs(d1) < 1e-6 && onSeg(cx, cy, dx, dy, ax, ay)) return true;
  if (Math.abs(d2) < 1e-6 && onSeg(cx, cy, dx, dy, bx, by)) return true;
  if (Math.abs(d3) < 1e-6 && onSeg(ax, ay, bx, by, cx, cy)) return true;
  if (Math.abs(d4) < 1e-6 && onSeg(ax, ay, bx, by, dx, dy)) return true;
  return false;
}

function segmentIntersectsPolygon(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  polygon: readonly [number, number][]
): boolean {
  const n = polygon.length;
  for (let i = 0; i < n; i++) {
    const p1 = polygon[i];
    const p2 = polygon[(i + 1) % n];
    if (segmentsIntersect(x1, y1, x2, y2, p1[0], p1[1], p2[0], p2[1])) {
      return true;
    }
  }
  return false;
}

/**
 * Returns IDs of all non-deleted, non-locked elements enclosed or intersected by the lasso polygon.
 * Resolves bound text to its container and expands grouped elements cleanly.
 */
export function findElementsInLasso(
  elements: readonly RawFreedrawElement[],
  polygon: readonly [number, number][]
): string[] {
  if (polygon.length < 3) return [];

  let polyMinX = Infinity;
  let polyMinY = Infinity;
  let polyMaxX = -Infinity;
  let polyMaxY = -Infinity;
  for (const [px, py] of polygon) {
    if (px < polyMinX) polyMinX = px;
    if (py < polyMinY) polyMinY = py;
    if (px > polyMaxX) polyMaxX = px;
    if (py > polyMaxY) polyMaxY = py;
  }
  if (Math.hypot(polyMaxX - polyMinX, polyMaxY - polyMinY) < 4) {
    return [];
  }

  const byId = new Map<string, RawFreedrawElement>();
  for (const el of elements) {
    byId.set(el.id, el);
  }

  const hitIds = new Set<string>();

  for (const el of elements) {
    if (el.isDeleted || el.locked) continue;

    let isHit = false;

    if (
      (el.type === "freedraw" || el.type === "line" || el.type === "arrow") &&
      el.points &&
      el.points.length > 0
    ) {
      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const rawPts: [number, number][] = el.points.map(([px, py]) => {
        const wx = el.x + px;
        const wy = el.y + py;
        if (wx < minX) minX = wx;
        if (wy < minY) minY = wy;
        if (wx > maxX) maxX = wx;
        if (wy > maxY) maxY = wy;
        return [wx, wy];
      });

      const angle = el.angle || 0;
      const cx = (minX + maxX) / 2;
      const cy = (minY + maxY) / 2;

      let worldPts: [number, number][];
      if (angle) {
        minX = Infinity;
        minY = Infinity;
        maxX = -Infinity;
        maxY = -Infinity;
        worldPts = rawPts.map(([wx, wy]) => {
          const [rx, ry] = rotatePoint(wx, wy, cx, cy, angle);
          if (rx < minX) minX = rx;
          if (ry < minY) minY = ry;
          if (rx > maxX) maxX = rx;
          if (ry > maxY) maxY = ry;
          return [rx, ry];
        });
      } else {
        worldPts = rawPts;
      }

      if (
        maxX < polyMinX ||
        minX > polyMaxX ||
        maxY < polyMinY ||
        minY > polyMaxY
      ) {
        continue;
      }

      const step = Math.max(1, Math.floor(worldPts.length / 80));
      for (let i = 0; i < worldPts.length; i += step) {
        if (pointInPolygon(worldPts[i][0], worldPts[i][1], polygon)) {
          isHit = true;
          break;
        }
      }
      if (!isHit && worldPts.length >= 2) {
        for (let i = 0; i < worldPts.length - 1; i += step) {
          const nextIdx = Math.min(worldPts.length - 1, i + step);
          if (
            segmentIntersectsPolygon(
              worldPts[i][0],
              worldPts[i][1],
              worldPts[nextIdx][0],
              worldPts[nextIdx][1],
              polygon
            )
          ) {
            isHit = true;
            break;
          }
        }
      }
    } else {
      const cx = el.x + el.width / 2;
      const cy = el.y + el.height / 2;
      const angle = el.angle || 0;

      const vertices: [number, number][] =
        el.type === "diamond"
          ? [
              rotatePoint(cx, el.y, cx, cy, angle),
              rotatePoint(el.x + el.width, cy, cx, cy, angle),
              rotatePoint(cx, el.y + el.height, cx, cy, angle),
              rotatePoint(el.x, cy, cx, cy, angle),
            ]
          : [
              rotatePoint(el.x, el.y, cx, cy, angle),
              rotatePoint(el.x + el.width, el.y, cx, cy, angle),
              rotatePoint(el.x + el.width, el.y + el.height, cx, cy, angle),
              rotatePoint(el.x, el.y + el.height, cx, cy, angle),
            ];

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      for (const [vx, vy] of vertices) {
        if (vx < minX) minX = vx;
        if (vy < minY) minY = vy;
        if (vx > maxX) maxX = vx;
        if (vy > maxY) maxY = vy;
      }

      if (
        maxX < polyMinX ||
        minX > polyMaxX ||
        maxY < polyMinY ||
        minY > polyMaxY
      ) {
        continue;
      }

      for (const [vx, vy] of vertices) {
        if (pointInPolygon(vx, vy, polygon)) {
          isHit = true;
          break;
        }
      }

      if (!isHit) {
        for (let i = 0; i < vertices.length; i++) {
          const a = vertices[i];
          const b = vertices[(i + 1) % vertices.length];
          if (segmentIntersectsPolygon(a[0], a[1], b[0], b[1], polygon)) {
            isHit = true;
            break;
          }
        }
      }
    }

    if (isHit) {
      if (el.containerId) {
        const container = byId.get(el.containerId);
        if (container && !container.isDeleted && !container.locked) {
          hitIds.add(container.id);
        }
      } else {
        hitIds.add(el.id);
      }
    }
  }

  // Expand any hit element that belongs to a group to select the whole outermost group
  const outerGroupIds = new Set<string>();
  for (const id of hitIds) {
    const el = byId.get(id);
    if (el?.groupIds && el.groupIds.length > 0) {
      outerGroupIds.add(el.groupIds[el.groupIds.length - 1]);
    }
  }

  if (outerGroupIds.size > 0) {
    for (const el of elements) {
      if (el.isDeleted || el.locked || el.containerId) continue;
      if (el.groupIds && el.groupIds.some((gid) => outerGroupIds.has(gid))) {
        hitIds.add(el.id);
      }
    }
  }

  return Array.from(hitIds);
}

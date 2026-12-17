export interface SnapBox {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapGuideLine {
  axis: "x" | "y";
  value: number;
  from: number;
  to: number;
  isCenter: boolean;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuideLine[];
}

type Anchor = { pos: number; offset: number; isCenter: boolean };

function anchorsX(b: SnapBox): Anchor[] {
  return [
    { pos: b.x, offset: 0, isCenter: false },
    { pos: b.x + b.width / 2, offset: b.width / 2, isCenter: true },
    { pos: b.x + b.width, offset: b.width, isCenter: false },
  ];
}

function anchorsY(b: SnapBox): Anchor[] {
  return [
    { pos: b.y, offset: 0, isCenter: false },
    { pos: b.y + b.height / 2, offset: b.height / 2, isCenter: true },
    { pos: b.y + b.height, offset: b.height, isCenter: false },
  ];
}

/**
 * Computes Miro-style edge and center snapping for a dragged box against nearby boxes.
 * Returns snapped (x, y) plus alignment guide segments in scene coordinates.
 */
export function computeSnap(
  moving: SnapBox,
  others: readonly SnapBox[],
  thresholdScene: number
): SnapResult {
  let bestDx: number | null = null;
  let bestAbsDx = thresholdScene + 1;
  let bestXIsCenter = false;

  let bestDy: number | null = null;
  let bestAbsDy = thresholdScene + 1;
  let bestYIsCenter = false;

  const mX = anchorsX(moving);
  const mY = anchorsY(moving);

  for (const other of others) {
    if (other.id === moving.id) continue;

    for (const ma of mX) {
      for (const oa of anchorsX(other)) {
        const dx = oa.pos - ma.pos;
        const abs = Math.abs(dx);
        const bothCenter = ma.isCenter && oa.isCenter;
        if (
          abs <= thresholdScene &&
          (abs < bestAbsDx - 0.01 || (Math.abs(abs - bestAbsDx) <= 0.01 && bothCenter && !bestXIsCenter))
        ) {
          bestAbsDx = abs;
          bestDx = dx;
          bestXIsCenter = bothCenter;
        }
      }
    }

    for (const ma of mY) {
      for (const oa of anchorsY(other)) {
        const dy = oa.pos - ma.pos;
        const abs = Math.abs(dy);
        const bothCenter = ma.isCenter && oa.isCenter;
        if (
          abs <= thresholdScene &&
          (abs < bestAbsDy - 0.01 || (Math.abs(abs - bestAbsDy) <= 0.01 && bothCenter && !bestYIsCenter))
        ) {
          bestAbsDy = abs;
          bestDy = dy;
          bestYIsCenter = bothCenter;
        }
      }
    }
  }

  const snappedX = bestDx !== null ? moving.x + bestDx : moving.x;
  const snappedY = bestDy !== null ? moving.y + bestDy : moving.y;
  const snappedBox: SnapBox = { ...moving, x: snappedX, y: snappedY };

  const guides: SnapGuideLine[] = [];
  const smX = anchorsX(snappedBox);
  const smY = anchorsY(snappedBox);
  const tol = 0.5;
  const pad = 16;

  // Deduplicate guides on the same axis+value, merging extents.
  const guideMap = new Map<string, SnapGuideLine>();
  const recordGuide = (axis: "x" | "y", value: number, from: number, to: number, isCenter: boolean) => {
    const key = `${axis}:${Math.round(value * 2)}`;
    const existing = guideMap.get(key);
    if (existing) {
      existing.from = Math.min(existing.from, from);
      existing.to = Math.max(existing.to, to);
      existing.isCenter = existing.isCenter || isCenter;
    } else {
      guideMap.set(key, { axis, value, from, to, isCenter });
    }
  };

  for (const other of others) {
    if (other.id === moving.id) continue;

    if (bestDx !== null) {
      for (const ma of smX) {
        for (const oa of anchorsX(other)) {
          if (Math.abs(ma.pos - oa.pos) <= tol) {
            const from = Math.min(snappedBox.y, other.y) - pad;
            const to = Math.max(snappedBox.y + snappedBox.height, other.y + other.height) + pad;
            recordGuide("x", oa.pos, from, to, ma.isCenter && oa.isCenter);
          }
        }
      }
    }

    if (bestDy !== null) {
      for (const ma of smY) {
        for (const oa of anchorsY(other)) {
          if (Math.abs(ma.pos - oa.pos) <= tol) {
            const from = Math.min(snappedBox.x, other.x) - pad;
            const to = Math.max(snappedBox.x + snappedBox.width, other.x + other.width) + pad;
            recordGuide("y", oa.pos, from, to, ma.isCenter && oa.isCenter);
          }
        }
      }
    }
  }

  guides.push(...guideMap.values());
  return { x: snappedX, y: snappedY, guides };
}

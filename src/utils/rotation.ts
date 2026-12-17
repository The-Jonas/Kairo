export function normalizeDegrees(deg: number): number {
  const mod = ((Math.round(deg) % 360) + 360) % 360;
  return mod === 0 ? 0 : mod;
}

export function radToDegNormalized(rad: number): number {
  return normalizeDegrees((rad * 180) / Math.PI);
}

export function isCardinalAngle(deg: number): boolean {
  const n = normalizeDegrees(deg);
  return n === 0 || n === 90 || n === 180 || n === 270;
}

/**
 * Snaps a raw degree angle to 15° steps when Shift is held,
 * or softly snaps to 0°/90°/180°/270° within `cardinalTolerance` degrees.
 */
export function snapAngleDegrees(
  rawDeg: number,
  shiftKey: boolean,
  cardinalTolerance = 3
): number {
  const norm = ((rawDeg % 360) + 360) % 360;
  if (shiftKey) {
    return normalizeDegrees(Math.round(norm / 15) * 15);
  }
  for (const cardinal of [0, 90, 180, 270, 360]) {
    if (Math.abs(norm - cardinal) <= cardinalTolerance) {
      return cardinal % 360;
    }
  }
  return normalizeDegrees(norm);
}

export function rotatePointAround(
  px: number,
  py: number,
  cx: number,
  cy: number,
  deg: number
): [number, number] {
  if (!deg) return [px, py];
  const rad = (deg * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const dx = px - cx;
  const dy = py - cy;
  return [cx + dx * cos - dy * sin, cy + dx * sin + dy * cos];
}

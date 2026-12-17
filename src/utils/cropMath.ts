export interface CropBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export type CropHandle = "move" | "nw" | "ne" | "sw" | "se" | "n" | "s" | "e" | "w";

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/**
 * Computes the next normalized crop box [0..1] while dragging a handle.
 * When `mirror` is true (e.g. holding Alt), opposite edges move symmetrically around the crop center.
 */
export function computeCropBoxDrag(
  startBox: CropBox,
  handle: CropHandle,
  dx: number,
  dy: number,
  mirror: boolean,
  minSpan = 0.08
): CropBox {
  let { left, top, right, bottom } = startBox;

  if (handle === "move") {
    const w = right - left;
    const h = bottom - top;
    left = clamp(left + dx, 0, 1 - w);
    top = clamp(top + dy, 0, 1 - h);
    return { left, top, right: left + w, bottom: top + h };
  }

  if (mirror) {
    if (handle.includes("w") || handle.includes("e")) {
      // inward > 0 shrinks both left and right equally; inward < 0 expands both equally
      const rawInward = handle.includes("w") ? dx : -dx;
      const maxInward = (startBox.right - startBox.left - minSpan) / 2;
      const maxOutward = Math.min(startBox.left, 1 - startBox.right);
      const inward = clamp(rawInward, -maxOutward, Math.max(0, maxInward));
      left = startBox.left + inward;
      right = startBox.right - inward;
    }

    if (handle.includes("n") || handle.includes("s")) {
      const rawInward = handle.includes("n") ? dy : -dy;
      const maxInward = (startBox.bottom - startBox.top - minSpan) / 2;
      const maxOutward = Math.min(startBox.top, 1 - startBox.bottom);
      const inward = clamp(rawInward, -maxOutward, Math.max(0, maxInward));
      top = startBox.top + inward;
      bottom = startBox.bottom - inward;
    }

    return { left, top, right, bottom };
  }

  if (handle.includes("w")) left = clamp(left + dx, 0, right - minSpan);
  if (handle.includes("e")) right = clamp(right + dx, left + minSpan, 1);
  if (handle.includes("n")) top = clamp(top + dy, 0, bottom - minSpan);
  if (handle.includes("s")) bottom = clamp(bottom + dy, top + minSpan, 1);

  return { left, top, right, bottom };
}

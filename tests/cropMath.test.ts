import assert from "node:assert/strict";
import test from "node:test";
import { computeCropBoxDrag, type CropBox } from "../src/utils/cropMath.ts";

test("computeCropBoxDrag mirrors opposite edges symmetrically when mirror=true", () => {
  const start: CropBox = { left: 0.1, top: 0.1, right: 0.9, bottom: 0.9 };
  // Drag left edge inward by +0.15 -> right edge moves inward by -0.15
  const next = computeCropBoxDrag(start, "w", 0.15, 0, true);
  assert.ok(Math.abs(next.left - 0.25) < 1e-6);
  assert.ok(Math.abs(next.right - 0.75) < 1e-6);
  assert.equal(next.top, 0.1);
  assert.equal(next.bottom, 0.9);
});

test("computeCropBoxDrag clamps mirror expansion symmetrically at closest image bound", () => {
  const start: CropBox = { left: 0.05, top: 0.2, right: 0.8, bottom: 0.8 };
  // Pulling left edge outward by -0.3 can expand at most 0.05 (since left=0.05)
  const next = computeCropBoxDrag(start, "w", -0.3, 0, true);
  assert.ok(Math.abs(next.left - 0) < 1e-6);
  assert.ok(Math.abs(next.right - 0.85) < 1e-6);
});

test("computeCropBoxDrag mirrors both axes on corner drag", () => {
  const start: CropBox = { left: 0, top: 0, right: 1, bottom: 1 };
  const next = computeCropBoxDrag(start, "se", -0.2, -0.1, true);
  assert.ok(Math.abs(next.left - 0.2) < 1e-6);
  assert.ok(Math.abs(next.right - 0.8) < 1e-6);
  assert.ok(Math.abs(next.top - 0.1) < 1e-6);
  assert.ok(Math.abs(next.bottom - 0.9) < 1e-6);
});

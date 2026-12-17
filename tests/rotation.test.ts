import assert from "node:assert/strict";
import test from "node:test";
import {
  isCardinalAngle,
  normalizeDegrees,
  radToDegNormalized,
  rotatePointAround,
  snapAngleDegrees,
} from "../src/utils/rotation.ts";

test("normalizeDegrees and radToDegNormalized wrap cleanly to 0..359", () => {
  assert.equal(normalizeDegrees(0), 0);
  assert.equal(normalizeDegrees(360), 0);
  assert.equal(normalizeDegrees(-90), 270);
  assert.equal(radToDegNormalized(Math.PI / 2), 90);
  assert.equal(radToDegNormalized(-Math.PI / 2), 270);
});

test("snapAngleDegrees snaps to cardinals softly and to 15deg with Shift", () => {
  assert.equal(snapAngleDegrees(2.2, false), 0);
  assert.equal(snapAngleDegrees(358.1, false), 0);
  assert.equal(snapAngleDegrees(91.5, false), 90);
  assert.equal(snapAngleDegrees(42.4, false), 42);
  assert.equal(snapAngleDegrees(42.4, true), 45);
  assert.equal(snapAngleDegrees(-8, true), 345);
  assert.equal(isCardinalAngle(0), true);
  assert.equal(isCardinalAngle(270), true);
  assert.equal(isCardinalAngle(45), false);
});

test("rotatePointAround rotates 90 degrees clockwise around center", () => {
  const [x, y] = rotatePointAround(10, 0, 0, 0, 90);
  assert.ok(Math.abs(x - 0) < 1e-6);
  assert.ok(Math.abs(y - 10) < 1e-6);
});

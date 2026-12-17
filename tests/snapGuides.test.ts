import assert from "node:assert/strict";
import test from "node:test";
import { computeSnap, type SnapBox } from "../src/utils/snapGuides.ts";

test("computeSnap snaps to center X and emits center guide", () => {
  const target: SnapBox = { id: "img", x: 100, y: 0, width: 200, height: 100 }; // centerX = 200
  const moving: SnapBox = { id: "txt", x: 147, y: 150, width: 100, height: 40 }; // centerX = 197 (3px off)

  const res = computeSnap(moving, [target], 6);
  assert.equal(res.x, 150);
  assert.equal(res.y, 150);
  assert.equal(res.guides.length, 1);
  assert.equal(res.guides[0].axis, "x");
  assert.equal(res.guides[0].value, 200);
  assert.equal(res.guides[0].isCenter, true);
});

test("computeSnap snaps left edges and top edges independently", () => {
  const a: SnapBox = { id: "a", x: 50, y: 80, width: 120, height: 40 };
  const b: SnapBox = { id: "b", x: 300, y: 200, width: 100, height: 60 };
  const moving: SnapBox = { id: "m", x: 54, y: 203, width: 80, height: 40 };

  const res = computeSnap(moving, [a, b], 6);
  assert.equal(res.x, 50);
  assert.equal(res.y, 200);
  assert.equal(res.guides.length, 2);
});

test("computeSnap does not snap when beyond threshold", () => {
  const target: SnapBox = { id: "a", x: 100, y: 100, width: 100, height: 50 };
  const moving: SnapBox = { id: "m", x: 120, y: 200, width: 100, height: 50 };

  const res = computeSnap(moving, [target], 6);
  assert.equal(res.x, 120);
  assert.equal(res.y, 200);
  assert.equal(res.guides.length, 0);
});

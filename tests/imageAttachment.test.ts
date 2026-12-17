import assert from "node:assert/strict";
import test from "node:test";
import {
  transformExcalidrawElWithImage,
  transformPointWithImage,
  transformRichTextWithImage,
  type ImageRect,
} from "../src/utils/imageAttachment.ts";
import type { KairoRichText } from "../src/types/kairo.ts";

test("transformExcalidrawElWithImage scales freedraw points, position, and strokeWidth with image", () => {
  const prevImg: ImageRect = { x: 100, y: 100, width: 200, height: 100 };
  const nextImg: ImageRect = { x: 100, y: 100, width: 400, height: 200 }; // 2x bigger

  const stroke = {
    id: "s1",
    type: "freedraw",
    x: 150, // 50px from image left -> should become 100px from image left (200)
    y: 125, // 25px from image top -> should become 50px from image top (150)
    width: 40,
    height: 20,
    strokeWidth: 2,
    points: [
      [0, 0] as [number, number],
      [40, 20] as [number, number],
    ],
  };

  const out = transformExcalidrawElWithImage(stroke, prevImg, nextImg);
  assert.equal(out.x, 200);
  assert.equal(out.y, 150);
  assert.equal(out.width, 80);
  assert.equal(out.height, 40);
  assert.equal(out.strokeWidth, 4);
  assert.deepEqual(out.points, [
    [0, 0],
    [80, 40],
  ]);
});

test("transformRichTextWithImage moves and scales rich text placed on top of an image", () => {
  const prevImg: ImageRect = { x: 0, y: 0, width: 400, height: 300 };
  const nextImg: ImageRect = { x: 50, y: 20, width: 800, height: 600 }; // moved + 2x

  const rt: KairoRichText = {
    id: "rt1",
    x: 100,
    y: 100,
    width: 120,
    autoWidth: true,
    layer: "front",
    html: "Pista",
    fontFamily: "Inter",
    fontSize: 24,
    lineHeight: 1.15,
    textAlign: "left",
    color: "#ffffff",
    backgroundColor: "transparent",
    borderColor: "transparent",
    borderWidth: 2,
    opacity: 100,
  };

  const out = transformRichTextWithImage(rt, prevImg, nextImg);
  assert.ok(out);
  assert.equal(out.x, 250); // 50 + 100*2
  assert.equal(out.y, 220); // 20 + 100*2
  assert.equal(out.fontSize, 48);

  const outsideRt: KairoRichText = { ...rt, id: "rt2", x: 900, y: 900 };
  assert.equal(transformRichTextWithImage(outsideRt, prevImg, nextImg), null);

  // Default (no layer) / back-layer text (behind image) and edge text must not attach
  const defaultRt: KairoRichText = { ...rt, id: "rt3", layer: undefined };
  assert.equal(transformRichTextWithImage(defaultRt, prevImg, nextImg), null);
  const backRt: KairoRichText = { ...rt, id: "rt3b", layer: "back" };
  assert.equal(transformRichTextWithImage(backRt, prevImg, nextImg), null);
  const edgeRt: KairoRichText = { ...rt, id: "rt4", x: 398, y: 100, autoWidth: false, width: 120 };
  assert.equal(transformRichTextWithImage(edgeRt, prevImg, nextImg), null);
});

test("transformPointWithImage scales pinned comments proportionally", () => {
  const prevImg: ImageRect = { x: 0, y: 0, width: 100, height: 100 };
  const nextImg: ImageRect = { x: 10, y: 10, width: 200, height: 200 };
  assert.deepEqual(transformPointWithImage(50, 50, prevImg, nextImg), [110, 110]);
  assert.equal(transformPointWithImage(150, 50, prevImg, nextImg), null);
});

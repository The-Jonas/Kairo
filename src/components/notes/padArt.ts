import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { convertToExcalidrawElements } from "@excalidraw/excalidraw";
import { noteDimensions, type NoteEl, type NoteShape, type NoteSize } from "./noteModel";

/** Layout of the pad image, in scene px: transparent margin for the shadow, card, title band, stack. */
export const PAD_M = 24;
export const PAD_TITLE_H = 88;
export const PAD_INSET = 24;

export const padDims = (
  size: NoteSize,
  shape: NoteShape = "square",
  titleH: number = PAD_TITLE_H
) => {
  const { w: sw, h: sh } = noteDimensions(size, shape);
  return {
    sw,
    sh,
    s: sh,
    titleH,
    w: sw + PAD_INSET * 2 + PAD_M * 2,
    h: sh + titleH + PAD_INSET + PAD_M * 2,
  };
};

/** Live scaled scene-space geometry of a pad, so resizing the pad scales its title, stack & peeled notes 1:1. */
export function padGeometry(pad: NoteEl) {
  const size: NoteSize = pad.customData?.size ?? "M";
  const shape: NoteShape = pad.customData?.shape ?? "square";
  const titleH = pad.customData?.titleH ?? (shape === "rect" ? 74 : PAD_TITLE_H);
  const base = padDims(size, shape, titleH);
  const scaleX = pad.width / Math.max(1, base.w);
  const scaleY = pad.height / Math.max(1, base.h);
  return {
    size,
    shape,
    titleH,
    base,
    scaleX,
    scaleY,
    stackX: pad.x + (PAD_M + PAD_INSET) * scaleX,
    stackY: pad.y + (PAD_M + titleH) * scaleY,
    stackW: base.sw * scaleX,
    stackH: base.sh * scaleY,
    titleX: pad.x + (PAD_M + PAD_INSET - 6) * scaleX,
    titleY: pad.y + (PAD_M + 10) * scaleY,
    titleW: (base.sw + 12) * scaleX,
    titleScale: Math.min(scaleX, scaleY),
  };
}

export function shadeHex(hex: string, amt: number): string {
  const clean = hex.replace("#", "");
  if (clean.length !== 6) return hex;
  const n = parseInt(clean, 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  const f = (v: number) => clamp(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/**
 * Miro-style white card SVG with the exact rest-state Bezier sticky stack baked in.
 * Because the rest state lives inside Excalidraw's own canvas, any sticky note, image, or shape
 * above the pad naturally passes OVER it; NoteBadges only mounts the animated overlay during hover/peel.
 */
export function padSvg(
  color: string,
  size: NoteSize,
  shape: NoteShape = "square",
  titleH: number = PAD_TITLE_H
) {
  const { sw, sh, w, h } = padDims(size, shape, titleH);
  const cw = w - PAD_M * 2;
  const ch = h - PAD_M * 2;
  const sx = PAD_M + PAD_INSET;
  const sy = PAD_M + titleH;

  const baseDark = shadeHex(color, -0.22);
  const underTop = shadeHex(color, -0.36);
  const underMid = shadeHex(color, -0.14);
  const underBot = shadeHex(color, -0.02);
  const topHi = shadeHex(color, 0.14);
  const topMid = shadeHex(color, 0.03);

  const leftX = (sx - 0.01 * sw).toFixed(2);
  const leftY = (sy + 0.875 * sh).toFixed(2);
  const rightEdgeY = (sy + 0.7 * sh).toFixed(2);
  const rightCtrlX = (sx + 1.004 * sw).toFixed(2);
  const rightCtrlY = (sy + 0.77 * sh).toFixed(2);
  const rightTipX = (sx + 1.018 * sw).toFixed(2);
  const rightTipY = (sy + 0.805 * sh).toFixed(2);
  const c1X = (sx + 0.84 * sw).toFixed(2);
  const c1Y = (sy + 0.84 * sh).toFixed(2);
  const c2X = (sx + 0.45 * sw).toFixed(2);
  const c2Y = (sy + 0.875 * sh).toFixed(2);

  const topSheetPath = `M ${sx} ${sy} L ${sx + sw} ${sy} L ${sx + sw} ${rightEdgeY} Q ${rightCtrlX} ${rightCtrlY} ${rightTipX} ${rightTipY} C ${c1X} ${c1Y}, ${c2X} ${c2Y}, ${leftX} ${leftY} Z`;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
  <filter id="cardSh" x="-20%" y="-20%" width="140%" height="150%">
    <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#0f172a" flood-opacity=".18"/>
  </filter>
  <filter id="stackSh" x="-12%" y="-10%" width="124%" height="130%">
    <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#0f172a" flood-opacity=".18"/>
  </filter>
  <linearGradient id="underG" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0%" stop-color="${underTop}"/>
    <stop offset="48%" stop-color="${underMid}"/>
    <stop offset="100%" stop-color="${underBot}"/>
  </linearGradient>
  <linearGradient id="topG" x1="0" y1="0" x2="0.85" y2="1">
    <stop offset="0%" stop-color="${color}"/>
    <stop offset="55%" stop-color="${topMid}"/>
    <stop offset="100%" stop-color="${topHi}"/>
  </linearGradient>
</defs>
<rect x="${PAD_M}" y="${PAD_M}" width="${cw}" height="${ch}" rx="18" fill="#ffffff" stroke="#e2e8f0" stroke-width="1.5" filter="url(#cardSh)"/>
<g filter="url(#stackSh)">
  <rect x="${sx}" y="${(sy + sh * 0.88).toFixed(2)}" width="${sw}" height="${(sh * 0.12).toFixed(2)}" fill="${baseDark}"/>
  <rect x="${sx}" y="${(sy + sh * 0.48).toFixed(2)}" width="${sw}" height="${(sh * 0.415).toFixed(2)}" fill="url(#underG)"/>
</g>
<path d="${topSheetPath}" fill="url(#topG)"/>
</svg>`;
}

/** Registers the pad card image with Excalidraw and returns its fileId. */
export function registerPadFile(
  api: ExcalidrawImperativeAPI,
  color: string,
  size: NoteSize,
  shape: NoteShape = "square",
  titleH: number = PAD_TITLE_H
) {
  const roundedH = Math.round(titleH);
  const id = `kairo-pad-card-${color.replace("#", "")}-${size}-${shape}-${roundedH}-v5`;
  const dataURL = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(padSvg(color, size, shape, roundedH))))}`;
  api.addFiles([{ id, mimeType: "image/svg+xml", dataURL, created: Date.now() }] as never);
  return id;
}

/** Pad = single card image element carrying its editable title, dynamic header height, color, size, shape, and tags. */
export function createPadElements(
  api: ExcalidrawImperativeAPI,
  x: number,
  y: number,
  color: string,
  size: NoteSize,
  title: string,
  shape: NoteShape = "square"
) {
  const cleanTitle = title.replace(/\n+/g, " ");
  const initialTitleH = shape === "rect" ? 74 : PAD_TITLE_H;
  const { w, h } = padDims(size, shape, initialTitleH);
  const ox = x - w / 2;
  const oy = y - h / 2;
  return convertToExcalidrawElements([
    {
      type: "image",
      x: ox,
      y: oy,
      width: w,
      height: h,
      fileId: registerPadFile(api, color, size, shape, initialTitleH),
      status: "saved",
      customData: {
        kairoNote: "pad",
        size,
        shape,
        color,
        round: false,
        tags: [],
        title: cleanTitle,
        titleH: initialTitleH,
      },
    } as never,
  ]);
}

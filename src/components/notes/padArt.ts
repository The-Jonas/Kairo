import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { convertToExcalidrawElements, FONT_FAMILY } from "@excalidraw/excalidraw";
import { NOTE_SIZES, type NoteSize } from "./noteModel";

/** Layout of the pad image, in scene px: transparent margin for the shadow, card, title band, stack. */
export const PAD_M = 28;
export const PAD_TITLE_H = 100;
export const PAD_INSET = 32;

export const padDims = (size: NoteSize) => {
  const s = NOTE_SIZES[size];
  return { s, w: s + PAD_INSET * 2 + PAD_M * 2, h: s + PAD_TITLE_H + PAD_INSET + PAD_M * 2 };
};

function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.round(amt < 0 ? v * (1 + amt) : v + (255 - v) * amt);
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

/** Pad drawn as an SVG: card with soft shadow, a stack of sheets with depth, and a curled top sheet. */
export function padSvg(color: string, size: NoteSize) {
  const { s, w, h } = padDims(size);
  const x = PAD_M + PAD_INSET, y = PAD_M + PAD_TITLE_H;
  const cw = w - PAD_M * 2, ch = h - PAD_M * 2;
  const dark = shade(color, -0.17), mid = shade(color, -0.06), hi = shade(color, 0.22);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
<defs>
<filter id="a" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="10" stdDeviation="11" flood-color="#0f172a" flood-opacity=".2"/></filter>
<filter id="b" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="7" stdDeviation="7" flood-color="#0f172a" flood-opacity=".3"/></filter>
<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}"/><stop offset="1" stop-color="${hi}"/></linearGradient>
<linearGradient id="c" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${hi}"/><stop offset="1" stop-color="${dark}"/></linearGradient>
</defs>
<rect x="${PAD_M}" y="${PAD_M}" width="${cw}" height="${ch}" rx="20" fill="#fff" stroke="#e2e8f0" filter="url(#a)"/>
<g filter="url(#b)"><rect x="${x}" y="${y + s * 0.8}" width="${s}" height="${s * 0.2}" fill="${dark}"/>
<rect x="${x}" y="${y + s * 0.78}" width="${s}" height="${s * 0.1}" fill="${mid}"/></g>
<path d="M${x} ${y}H${x + s}V${y + s * 0.84}C${x + s * 0.72} ${y + s * 0.92} ${x + s * 0.3} ${y + s * 0.8} ${x} ${y + s * 0.9}Z" fill="url(#g)"/>
<path d="M${x + s} ${y + s * 0.84}C${x + s * 0.94} ${y + s * 0.84} ${x + s * 0.9} ${y + s * 0.88} ${x + s * 0.87} ${y + s * 0.935}C${x + s * 0.93} ${y + s * 0.9} ${x + s * 0.98} ${y + s * 0.88} ${x + s} ${y + s * 0.84}Z" fill="url(#c)"/>
</svg>`;
}

/** Registers the pad image with Excalidraw and returns its fileId. */
export function registerPadFile(api: ExcalidrawImperativeAPI, color: string, size: NoteSize) {
  const id = `kairo-pad-${color.slice(1)}-${size}`;
  const dataURL = `data:image/svg+xml;base64,${btoa(unescape(encodeURIComponent(padSvg(color, size))))}`;
  api.addFiles([{ id, mimeType: "image/svg+xml", dataURL, created: Date.now() }] as never);
  return id;
}

/** Pad = one image (card + stack art) plus a title text, grouped. */
export function createPadElements(
  api: ExcalidrawImperativeAPI, x: number, y: number, color: string, size: NoteSize, title: string
) {
  const { w, h } = padDims(size);
  const gid = `pad-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const ox = x - w / 2, oy = y - h / 2;
  const els = convertToExcalidrawElements([
    {
      type: "image", x: ox, y: oy, width: w, height: h, fileId: registerPadFile(api, color, size), status: "saved",
      customData: { kairoNote: "pad", size, color, round: true },
    } as never,
    {
      type: "text", x: ox + PAD_M + PAD_INSET, y: oy + PAD_M + 26, text: title, fontSize: 24,
      fontFamily: FONT_FAMILY.Nunito, strokeColor: "#0f172a",
    } as never,
  ]);
  return els.map((e) => ({ ...e, groupIds: [gid] }));
}

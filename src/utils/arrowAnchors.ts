// Arrow ↔ image behaviour:
//  - default: an arrow bound to an image stops at the image edge (never ends in the middle of it).
//  - "enter image" mode: an arrow end sits at a fixed spot INSIDE the image (stored as ratios in
//    customData.kairoInside) and follows the image when it moves or resizes.
// shortcut: ignores image rotation, upgrade by rotating the ratios if rotated images matter.

type Pt = [number, number];
type Side = "start" | "end";
interface Anchor {
  id: string;
  rx: number;
  ry: number;
  // image geometry when the anchor was last synced: tells "image moved" from "user dragged the end"
  g: [number, number, number, number];
}
type Anchors = Partial<Record<Side, Anchor>> & { on?: boolean };
type Binding = { elementId: string; focus: number; gap: number } | null;
// Loose element shape: only the fields touched here.
export interface AEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  isDeleted?: boolean;
  version: number;
  points?: Pt[];
  startBinding?: Binding;
  endBinding?: Binding;
  boundElements?: { id: string; type: string }[] | null;
  customData?: Record<string, unknown>;
  [k: string]: unknown;
}

const KEY = "kairoInside";
const GAP = 4;

export const getAnchors = (a: AEl): Anchors => (a.customData?.[KEY] as Anchors) ?? {};
export const hasEnterMode = (a: AEl) => !!getAnchors(a).on;

const touch = (e: AEl): AEl => ({
  ...e,
  version: e.version + 1,
  versionNonce: Math.floor(Math.random() * 2_000_000_000),
  updated: Date.now(),
});
const absPt = (a: AEl, i: number): Pt => [a.x + a.points![i][0], a.y + a.points![i][1]];
const isInside = (img: AEl, p: Pt, m = 0) =>
  p[0] > img.x + m && p[0] < img.x + img.width - m && p[1] > img.y + m && p[1] < img.y + img.height - m;
const geom = (img: AEl): Anchor["g"] => [img.x, img.y, img.width, img.height];
const sameGeom = (img: AEl, g: Anchor["g"]) => geom(img).every((v, i) => Math.abs(v - g[i]) < 0.01);

function withPoint(a: AEl, idx: number, p: Pt): AEl {
  const pts = a.points!;
  let x = a.x;
  let y = a.y;
  let next: Pt[];
  if (idx === pts.length - 1) {
    next = pts.map((q, i) => (i === idx ? ([p[0] - x, p[1] - y] as Pt) : q));
  } else {
    const dx = p[0] - x;
    const dy = p[1] - y;
    x = p[0];
    y = p[1];
    next = pts.map((q, i) => (i === 0 ? ([0, 0] as Pt) : ([q[0] - dx, q[1] - dy] as Pt)));
  }
  const xs = next.map((q) => q[0]);
  const ys = next.map((q) => q[1]);
  return {
    ...a,
    x,
    y,
    points: next,
    width: Math.max(...xs) - Math.min(...xs),
    height: Math.max(...ys) - Math.min(...ys),
  };
}

// First point where the segment q→p enters the image rect (grown by GAP); null if q is already inside.
function edgePoint(img: AEl, q: Pt, p: Pt): Pt | null {
  const minX = img.x - GAP, maxX = img.x + img.width + GAP;
  const minY = img.y - GAP, maxY = img.y + img.height + GAP;
  const dx = p[0] - q[0], dy = p[1] - q[1];
  let t0 = 0, t1 = 1;
  for (const [d, lo, hi, o] of [[dx, minX, maxX, q[0]], [dy, minY, maxY, q[1]]] as const) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return null;
    } else {
      const a = (lo - o) / d, b = (hi - o) / d;
      t0 = Math.max(t0, Math.min(a, b));
      t1 = Math.min(t1, Math.max(a, b));
    }
  }
  if (t0 > t1 || t0 <= 0) return null;
  return [q[0] + dx * t0, q[1] + dy * t0];
}

const setAnchors = (a: AEl, anchors: Anchors): AEl => {
  const cd = { ...(a.customData ?? {}) };
  if (Object.keys(anchors).length) cd[KEY] = anchors;
  else delete cd[KEY];
  return { ...a, customData: cd };
};

class Scene {
  private map: Map<string, AEl>;
  private changed = new Set<string>();
  constructor(private els: readonly AEl[]) {
    this.map = new Map(els.map((e) => [e.id, e]));
  }
  get = (id: string) => this.map.get(id);
  set(e: AEl) {
    this.map.set(e.id, e);
    this.changed.add(e.id);
  }
  // Drop the arrow's binding on one side and the matching entry in the target's boundElements.
  unbind(arrowId: string, side: Side) {
    const a = this.get(arrowId)!;
    const b = a[`${side}Binding`] as Binding;
    if (!b) return;
    this.set({ ...a, [`${side}Binding`]: null });
    const t = this.get(b.elementId);
    if (t?.boundElements) {
      this.set({ ...t, boundElements: t.boundElements.filter((x) => x.id !== arrowId) });
    }
  }
  bind(arrowId: string, side: Side, targetId: string) {
    const a = this.get(arrowId)!;
    this.set({ ...a, [`${side}Binding`]: { elementId: targetId, focus: 0, gap: GAP } });
    const t = this.get(targetId)!;
    this.set({ ...t, boundElements: [...(t.boundElements ?? []), { id: arrowId, type: "arrow" }] });
  }
  result(): AEl[] | null {
    if (!this.changed.size) return null;
    return this.els.map((e) => (this.changed.has(e.id) ? touch(this.map.get(e.id)!) : e));
  }
}

const sideInfo = (a: AEl, side: Side) => {
  const n = a.points!.length;
  return { idx: side === "start" ? 0 : n - 1, adj: side === "start" ? 1 : n - 2 };
};

/** Keep arrows consistent with images. Returns a new elements array, or null when nothing changed. */
// `pointer` = last pointer position in scene coords: Excalidraw snaps a dropped end to the image edge,
// so while in enter mode the drop spot is what we anchor to.
export function reconcileArrowAnchors(elements: readonly AEl[], pointerDown: boolean, pointer: Pt | null = null): AEl[] | null {
  const sc = new Scene(elements);
  for (const el of elements) {
    if (el.type !== "arrow" || el.isDeleted || !el.points || el.points.length < 2) continue;
    for (const side of ["start", "end"] as const) {
      const a = sc.get(el.id)!;
      const { idx, adj } = sideInfo(a, side);
      const p = absPt(a, idx);
      const anchors = getAnchors(a);
      const anchor = anchors[side];
      const binding = a[`${side}Binding`] as Binding;

      if (anchor) {
        const img = sc.get(anchor.id);
        const rest = { ...anchors };
        delete rest[side];
        if (!img || img.isDeleted) {
          sc.set(setAnchors(a, rest));
        } else if (binding) {
          // Excalidraw just (re)bound this end: keep it inside the image if it landed inside.
          const q = pointer && isInside(img, pointer, 1) ? pointer : p;
          if (binding.elementId === img.id && !pointerDown && isInside(img, q, 1)) {
            sc.set(setAnchors(withPoint(sc.get(a.id)!, idx, q), {
              ...anchors,
              [side]: { ...anchor, rx: (q[0] - img.x) / img.width, ry: (q[1] - img.y) / img.height, g: geom(img) },
            }));
            sc.unbind(a.id, side);
          } else if (!pointerDown) {
            sc.set(setAnchors(a, rest));
          }
        } else if (!sameGeom(img, anchor.g)) {
          // image moved/resized: follow it
          const target: Pt = [img.x + anchor.rx * img.width, img.y + anchor.ry * img.height];
          sc.set(setAnchors(withPoint(a, idx, target), { ...anchors, [side]: { ...anchor, g: geom(img) } }));
        } else {
          const target: Pt = [img.x + anchor.rx * img.width, img.y + anchor.ry * img.height];
          if (!pointerDown && Math.hypot(p[0] - target[0], p[1] - target[1]) > 0.5) {
            // user dragged the end: re-anchor there if still inside the image, else leave enter mode
            sc.set(setAnchors(a, isInside(img, p)
              ? { ...anchors, [side]: { ...anchor, rx: (p[0] - img.x) / img.width, ry: (p[1] - img.y) / img.height } }
              : rest));
          }
        }
      } else if (anchors.on && !pointerDown) {
        // Enter mode, end not anchored yet (e.g. pointing at another image): anchor it where it was dropped.
        const bImg = binding && sc.get(binding.elementId);
        const hit =
          bImg?.type === "image" && !bImg.isDeleted && pointer && isInside(bImg, pointer, 1)
            ? { img: bImg, q: pointer }
            : !binding
              ? (() => {
                  const i = [...elements].reverse().find((e) => e.type === "image" && !e.isDeleted && isInside(sc.get(e.id)!, p, 1));
                  return i ? { img: sc.get(i.id)!, q: p } : null;
                })()
              : null;
        if (hit) {
          sc.set(setAnchors(withPoint(a, idx, hit.q), {
            ...anchors,
            [side]: { id: hit.img.id, rx: (hit.q[0] - hit.img.x) / hit.img.width, ry: (hit.q[1] - hit.img.y) / hit.img.height, g: geom(hit.img) },
          }));
          if (binding) sc.unbind(a.id, side);
        }
      } else if (!pointerDown) {
        // Default: an end that lands inside an image is moved to its edge and bound there.
        const bound = binding && sc.get(binding.elementId);
        const img =
          bound?.type === "image" && !bound.isDeleted
            ? bound
            : !binding
              ? [...elements].reverse().find((i) => i.type === "image" && !i.isDeleted && isInside(sc.get(i.id)!, p, 1))
              : undefined;
        if (img && isInside(img, p, 1)) {
          const edge = edgePoint(img, absPt(a, adj), p);
          if (edge) {
            sc.set(withPoint(a, idx, edge));
            if (!binding) sc.bind(a.id, side, img.id);
          }
        }
      }
    }
  }
  return sc.result();
}

/** Toggle "enter image" mode on one arrow. Returns the new elements array, or null if nothing to do. */
export function toggleEnterImage(elements: readonly AEl[], arrowId: string): AEl[] | null {
  const sc = new Scene(elements);
  const arrow = sc.get(arrowId);
  if (!arrow?.points) return null;
  const anchors = getAnchors(arrow);

  if (anchors.on) {
    // OFF: put the ends back on the image edge, bound again.
    sc.set(setAnchors(arrow, {}));
    for (const side of ["start", "end"] as const) {
      const anc = anchors[side];
      const img = anc && sc.get(anc.id);
      if (!anc || !img || img.isDeleted) continue;
      const a = sc.get(arrowId)!;
      const { idx, adj } = sideInfo(a, side);
      const p = absPt(a, idx);
      const edge = isInside(img, p) ? edgePoint(img, absPt(a, adj), p) : null;
      if (edge) sc.set(withPoint(a, idx, edge));
      if (!a[`${side}Binding`]) sc.bind(arrowId, side, img.id);
    }
    return sc.result();
  }

  // ON: anchor every end that is bound to (or sitting on) an image.
  const images = elements.filter((e) => e.type === "image" && !e.isDeleted);
  const next: Anchors = { on: true };
  for (const side of ["start", "end"] as const) {
    const a = sc.get(arrowId)!;
    const { idx } = sideInfo(a, side);
    const p = absPt(a, idx);
    const b = a[`${side}Binding`] as Binding;
    const img =
      (b && images.find((i) => i.id === b.elementId)) ||
      [...images].reverse().find((i) => isInside(i, p, -(GAP + 1)));
    if (!img) continue;
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    next[side] = {
      id: img.id,
      rx: clamp((p[0] - img.x) / img.width),
      ry: clamp((p[1] - img.y) / img.height),
      g: geom(img),
    };
    if (b) sc.unbind(arrowId, side);
    // land exactly on the anchor so it doesn't read as "user moved the end"
    sc.set(withPoint(sc.get(arrowId)!, idx, [img.x + next[side]!.rx * img.width, img.y + next[side]!.ry * img.height]));
  }
  sc.set(setAnchors(sc.get(arrowId)!, next));
  return sc.result();
}

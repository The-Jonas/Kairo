// Tiny helpers shared by the sticker art. All art lives in a 100x100 box, ink-outlined.
export const burst = (n: number, ro: number, ri: number, cx = 50, cy = 50) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const r = i % 2 ? ri : ro;
    const a = (Math.PI * i) / n - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(" ");

export const HEART = "M50 84 C18 62 12 38 28 27 C40 20 48 27 50 36 C52 27 60 20 72 27 C88 38 82 62 50 84Z";
export const star = (fill: string, t = "") =>
  `<polygon class="k" fill="${fill}" points="${burst(5, 40, 17)}" ${t}/>`;

// Wraps inner art into a standalone SVG with a thick white sticker outline + soft drop shadow.
export function toSvg(inner: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-9 -9 118 118" width="400" height="400">` +
    `<style>.k{stroke:#26204a;stroke-width:3;stroke-linejoin:round;stroke-linecap:round}.n{fill:none}` +
    `.i{fill:#26204a;stroke:none}.w{fill:#fff;stroke:none}</style>` +
    `<defs><filter id="s" filterUnits="userSpaceOnUse" x="-9" y="-9" width="118" height="118">` +
    `<feGaussianBlur in="SourceAlpha" stdDeviation="2.6" result="b0"/>` +
    `<feComponentTransfer in="b0" result="d"><feFuncA type="linear" slope="14" intercept="-0.5"/></feComponentTransfer>` +
    `<feGaussianBlur in="d" stdDeviation="1.6" result="b"/><feOffset in="b" dy="2" result="o"/>` +
    `<feFlood flood-color="#0f172a" flood-opacity=".28"/><feComposite in2="o" operator="in" result="sh"/>` +
    `<feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="wh"/>` +
    `<feMerge><feMergeNode in="sh"/><feMergeNode in="wh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>` +
    `<g filter="url(#s)">${inner}</g></svg>`
  );
}

export const badge = (text: string, color: string, rot = -6) => {
  const fs = Math.min(27, 150 / Math.max(text.length, 3));
  return (
    `<g transform="rotate(${rot} 50 50)"><rect class="k" x="8" y="28" width="84" height="44" rx="12" fill="${color}"/>` +
    `<rect class="n" x="13" y="33" width="74" height="34" rx="8" style="stroke:#fff;stroke-width:2;stroke-dasharray:4 4;opacity:.7"/>` +
    `<text x="50" y="${50 + fs * 0.36}" text-anchor="middle"${text.length * fs * 0.68 > 72 ? ' textLength="72" lengthAdjust="spacingAndGlyphs"' : ""} font-family="Arial Black,Arial,sans-serif" font-weight="900" ` +
    `font-size="${fs.toFixed(1)}" fill="#fff" style="paint-order:stroke;stroke:#26204a;stroke-width:3.5;stroke-linejoin:round">${text}</text></g>`
  );
};

// ---- Word stickers: bold lettering on a shape, optionally with a small icon ----
export const INK = "#26204a";

// Stacked lines, each sized to fill maxW (capped at maxFs), centered around cy.
export function words(lines: string[], cx: number, cy: number, maxW: number, maxFs: number, fill = "#fff", rot = 0) {
  // Arial Black caps run ~0.66em wide; lines that would still overflow get squeezed with textLength.
  const sizes = lines.map((l) => Math.min(maxFs, maxW / (Math.max(l.length, 2) * 0.6)));
  const total = sizes.reduce((a, b) => a + b * 1.0, 0);
  let y = cy - total / 2;
  const out = lines.map((l, i) => {
    const fs = sizes[i];
    y += fs;
    const fit = l.length * fs * 0.68 > maxW ? ` textLength="${maxW}" lengthAdjust="spacingAndGlyphs"` : "";
    const t = (x: number, yy: number, f: string) =>
      `<text x="${x.toFixed(1)}" y="${yy.toFixed(1)}" text-anchor="middle"${fit} font-family="Arial Black,Arial,sans-serif" font-weight="900" ` +
      `font-size="${fs.toFixed(1)}" fill="${f}" style="paint-order:stroke;stroke:${INK};stroke-width:${(fs * 0.2).toFixed(1)};stroke-linejoin:round">${l}</text>`;
    // ink copy nudged down-right = chunky "3D" lettering
    const by = y - fs * 0.14;
    return t(cx + fs * 0.07, by + fs * 0.09, INK) + t(cx, by, fill);
  });
  return `<g transform="rotate(${rot} ${cx} ${cy})">${out.join("")}</g>`;
}

export const place = (art: string, x: number, y: number, s: number, rot = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${rot} ${50 * s} ${50 * s}) scale(${s})">${art}</g>`;

// Backing shapes (all inside the 100x100 box)
export const SHAPE = {
  banner: (c: string) => `<path class="k" fill="${c}" d="M4 32 H96 L88 50 L96 68 H4 L12 50Z"/>`,
  tag: (c: string) => `<path class="k" fill="${c}" d="M6 30 H72 L94 50 L72 70 H6Z"/><circle class="k" cx="74" cy="50" r="4" fill="#fff"/>`,
  burst: (c: string) => `<polygon class="k" fill="${c}" points="${burst(13, 47, 36)}"/>`,
  sign: (c: string) =>
    `<rect class="k" x="22" y="60" width="7" height="34" fill="#94a3b8"/><rect class="k" x="71" y="60" width="7" height="34" fill="#94a3b8"/><rect class="k" x="6" y="20" width="88" height="48" rx="8" fill="${c}"/>`,
  arrow: (c: string) => `<path class="k" fill="${c}" d="M4 30 H66 V16 L96 50 L66 84 V70 H4 L14 50Z"/>`,
  bubble: (c: string) => `<path class="k" fill="${c}" d="M14 12 H86 Q96 12 96 22 V64 Q96 74 86 74 H48 L26 92 L30 74 H14 Q4 74 4 64 V22 Q4 12 14 12Z"/>`,
  circle: (c: string) => `<circle class="k" cx="50" cy="50" r="44" fill="${c}"/><circle class="n" cx="50" cy="50" r="37" style="stroke:#fff;stroke-width:2.5;stroke-dasharray:5 5;opacity:.75"/>`,
  ticket: (c: string) => `<path class="k" fill="${c}" d="M6 26 H94 V42 A8 8 0 0 0 94 58 V74 H6 V58 A8 8 0 0 0 6 42Z"/>`,
  shield: (c: string) => `<path class="k" fill="${c}" d="M50 4 L90 16 V46 Q90 78 50 96 Q10 78 10 46 V16Z"/>`,
  octagon: (c: string) => `<polygon class="k" fill="${c}" points="32,6 68,6 94,32 94,68 68,94 32,94 6,68 6,32"/><polygon class="n" points="34,12 66,12 88,34 88,66 66,88 34,88 12,66 12,34" style="stroke:#fff;stroke-width:3"/>`,
  pill: (c: string) => `<rect class="k" x="4" y="28" width="92" height="44" rx="22" fill="${c}"/>`,
  cloud: (c: string) => `<path class="k" fill="${c}" d="M24 82 Q4 82 6 62 Q8 46 24 46 Q24 22 50 20 Q74 20 78 42 Q96 42 96 62 Q96 82 76 82Z"/>`,
  pennant: (c: string) => `<rect class="k" x="6" y="8" width="7" height="88" rx="3" fill="#b0845a"/><path class="k" fill="${c}" d="M13 14 L96 38 L13 64Z"/>`,
  stamp: (c: string) =>
    `<rect class="n" x="8" y="22" width="84" height="56" rx="6" style="stroke:${c};stroke-width:5"/><rect class="n" x="14" y="28" width="72" height="44" rx="3" style="stroke:${c};stroke-width:2"/>`,
};

// Text bent along a circle (seals, stamps). top: reads over the top; otherwise along the bottom.
export function arcText(text: string, r: number, fs: number, fill: string, top = true, id = "t", cx = 50, cy = 50, stroke = "") {
  const rb = top ? r - fs * 0.34 : r + fs * 0.34;
  const d = top
    ? `M${cx - rb} ${cy} A${rb} ${rb} 0 0 1 ${cx + rb} ${cy}`
    : `M${cx - rb} ${cy} A${rb} ${rb} 0 0 0 ${cx + rb} ${cy}`;
  const st = stroke ? ` style="paint-order:stroke;stroke:${stroke};stroke-width:${(fs * 0.22).toFixed(1)};stroke-linejoin:round"` : "";
  // long words get squeezed to ~72% of the half-circle so they never run off the arc ends
  const room = Math.PI * rb * 0.72;
  const fit = text.length * fs * 0.8 > room ? ` textLength="${room.toFixed(1)}" lengthAdjust="spacingAndGlyphs"` : "";
  return (
    `<defs><path id="${id}" d="${d}"/></defs><text font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="${fs}" fill="${fill}" letter-spacing="1"${st}>` +
    `<textPath href="#${id}" startOffset="50%" text-anchor="middle"${fit}>${text}</textPath></text>`
  );
}

// Round seal: colored rim with arched words, light center for an icon.
export const seal = (rim: string, center: string, topText: string, bottomText = "", fs = 12) =>
  `<polygon class="k" fill="${rim}" points="${burst(22, 47, 43)}"/><circle class="n" cx="50" cy="50" r="40" style="stroke:#fff;stroke-width:1.6;opacity:.7"/>` +
  `<circle class="k" cx="50" cy="50" r="27" fill="${center}"/>` +
  arcText(topText, 35, fs, "#fff", true, "st", 50, 50, INK) +
  (bottomText ? arcText(bottomText, 35, fs, "#fff", false, "sb", 50, 50, INK) : "");

// Tiny cute face to give shapes some character. mood: happy | grumpy | worried | cool
export function face(cx: number, cy: number, s = 1, mood: "happy" | "grumpy" | "worried" | "cool" = "happy") {
  const e = (dx: number) => `<circle class="i" cx="${cx + dx * s}" cy="${cy}" r="${2.8 * s}"/><circle class="w" cx="${cx + dx * s + 0.9 * s}" cy="${cy - 0.9 * s}" r="${0.9 * s}"/>`;
  const m = {
    happy: `M${cx - 5 * s} ${cy + 6 * s} Q${cx} ${cy + 11 * s} ${cx + 5 * s} ${cy + 6 * s}`,
    grumpy: `M${cx - 5 * s} ${cy + 9 * s} Q${cx} ${cy + 5 * s} ${cx + 5 * s} ${cy + 9 * s}`,
    worried: `M${cx - 4 * s} ${cy + 8 * s} Q${cx - 2 * s} ${cy + 6 * s} ${cx} ${cy + 8 * s} Q${cx + 2 * s} ${cy + 10 * s} ${cx + 4 * s} ${cy + 8 * s}`,
    cool: `M${cx - 5 * s} ${cy + 7 * s} Q${cx} ${cy + 10 * s} ${cx + 5 * s} ${cy + 6 * s}`,
  }[mood];
  const brows =
    mood === "grumpy"
      ? `<path class="n" d="M${cx - 11 * s} ${cy - 6 * s} L${cx - 4 * s} ${cy - 3 * s} M${cx + 11 * s} ${cy - 6 * s} L${cx + 4 * s} ${cy - 3 * s}" style="stroke:${INK};stroke-width:${2.2 * s};stroke-linecap:round"/>`
      : mood === "worried"
        ? `<path class="n" d="M${cx - 11 * s} ${cy - 4 * s} L${cx - 4 * s} ${cy - 7 * s} M${cx + 11 * s} ${cy - 4 * s} L${cx + 4 * s} ${cy - 7 * s}" style="stroke:${INK};stroke-width:${2.2 * s};stroke-linecap:round"/>`
        : "";
  const eyes =
    mood === "cool"
      ? `<path fill="${INK}" d="M${cx - 13 * s} ${cy - 3 * s} h${11 * s} v${3 * s} q0 ${4 * s} ${-5.5 * s} ${4 * s} t${-5.5 * s} ${-4 * s}z M${cx + 2 * s} ${cy - 3 * s} h${11 * s} v${3 * s} q0 ${4 * s} ${-5.5 * s} ${4 * s} t${-5.5 * s} ${-4 * s}z"/>`
      : e(-7) + e(7);
  return `${brows}${eyes}<path class="n" d="${m}" style="stroke:${INK};stroke-width:${2.2 * s};stroke-linecap:round"/>`;
}

export const sparks = (c = "#ffd23f") =>
  `<path class="n" d="M6 16 l6 5 M16 4 l3 8 M90 10 l-6 6 M96 26 l-8 2" style="stroke:${c};stroke-width:4;stroke-linecap:round"/>`;

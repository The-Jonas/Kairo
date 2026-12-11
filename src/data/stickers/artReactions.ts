import { burst, HEART, star } from "./svgKit";

const face = (bg: string, eyes: string, mouth: string, extra = "") =>
  `<circle class="k" cx="50" cy="50" r="38" fill="${bg}"/>${eyes}${mouth}${extra}`;
const dots = `<circle class="i" cx="37" cy="44" r="4.5"/><circle class="i" cx="63" cy="44" r="4.5"/>`;
const smile = `<path class="k n" d="M33 58 Q50 76 67 58"/>`;
const bigMouth = `<path class="k" fill="#8a1f45" d="M31 55 Q50 84 69 55Z"/><path d="M38 66 Q50 74 62 66 Q50 61 38 66Z" fill="#ff8fa3"/>`;
const heartEye = (cx: number) =>
  `<path transform="translate(${cx} 44) scale(.2) translate(-50 -50)" fill="#ff3b6b" stroke="#26204a" stroke-width="9" stroke-linejoin="round" d="${HEART}"/>`;
const starEye = (cx: number) =>
  `<polygon transform="translate(${cx - 11} 33) scale(.22)" fill="#ffd23f" stroke="#26204a" stroke-width="10" stroke-linejoin="round" points="${burst(5, 40, 17)}" />`;

export const reactions: Record<string, string> = {
  happy: face("#ffd23f", dots, smile),
  laugh: face("#ffd23f", `<path class="k n" d="M30 46 Q37 36 44 46 M56 46 Q63 36 70 46"/>`, bigMouth),
  love: face("#ffd23f", heartEye(36) + heartEye(64), smile),
  starstruck: face("#ffd23f", `<g transform="translate(0 0)">${starEye(36)}${starEye(64)}</g>`, bigMouth),
  cool: face(
    "#ffd23f",
    `<path class="k" fill="#26204a" d="M22 38h24v10q0 10-12 10t-12-10z M54 38h24v10q0 10-12 10t-12-10z"/><path class="k n" d="M46 41h8"/>`,
    smile
  ),
  wow: face("#ffd23f", `<circle class="i" cx="37" cy="42" r="5.5"/><circle class="i" cx="63" cy="42" r="5.5"/>`, `<ellipse class="k" fill="#8a1f45" cx="50" cy="66" rx="7" ry="9"/>`),
  sad: face("#ffd23f", dots, `<path class="k n" d="M36 70 Q50 58 64 70"/>`, `<path d="M70 52 q-7 9 0 14 q7-5 0-14Z" fill="#4cc9f0" stroke="#26204a" stroke-width="2.5"/>`),
  angry: face("#ff6b6b", dots, `<path class="k n" d="M37 68 Q50 60 63 68"/>`, `<path class="k n" d="M28 34 L46 41 M72 34 L54 41"/>`),
  sleepy: face(
    "#ffd23f",
    `<path class="k n" d="M30 46 Q37 53 44 46 M56 46 Q63 53 70 46"/>`,
    `<ellipse class="k" fill="#8a1f45" cx="50" cy="66" rx="5" ry="4"/>`,
    `<text x="72" y="26" font-family="Arial Black,Arial" font-weight="900" font-size="20" fill="#4cc9f0" stroke="#26204a" stroke-width="1.6">z</text>`
  ),
  thinking: face(
    "#ffd23f",
    `${dots}<path class="k n" d="M27 34 L45 32"/>`,
    `<path class="k n" d="M38 65 Q44 60 50 65 T62 65"/>`,
    `<circle class="k" cx="72" cy="74" r="7" fill="#ffd23f"/>`
  ),
  wink: face(
    "#ffd23f",
    `<circle class="i" cx="37" cy="44" r="4.5"/><path class="k n" d="M56 45 Q63 38 70 45"/>`,
    smile,
    `<path class="k" fill="#ff6b8b" d="M52 64 q0 14 9 12 q7-2 4-14z"/>`
  ),
  party: face(
    "#ffd23f",
    dots,
    smile,
    `<path class="k" fill="#ff4d6d" d="M50 2 L68 24 Q50 30 32 24Z"/><circle class="k" cx="50" cy="3" r="4" fill="#4cc9f0"/>`
  ),
  heart: `<path class="k" fill="#ff4d6d" d="${HEART}"/><path d="M28 36 Q30 30 38 30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`,
  thumbs: `<path class="k" fill="#4cc9f0" d="M12 46h20v40H12z"/><path class="k" fill="#ffd23f" d="M32 50 L46 22 Q52 12 59 19 Q63 28 57 40 H80 Q91 42 89 53 L85 77 Q83 87 72 87 H32Z"/><path class="n" d="M50 62h30M50 72h28" style="stroke:#26204a;stroke-width:2.5;stroke-linecap:round;opacity:.5"/>`,
  fire: `<path class="k" fill="#ff7a2f" d="M50 8 Q58 28 74 40 Q88 52 82 70 Q76 90 50 90 Q24 90 18 70 Q14 54 28 44 Q30 56 38 58 Q34 30 50 8Z"/><path class="k" fill="#ffd23f" d="M50 48 Q58 58 66 66 Q70 80 50 84 Q32 82 34 68 Q38 62 44 64 Q44 56 50 48Z"/>`,
  clap: `<path class="k" fill="#ffd23f" d="M30 80 Q16 66 22 50 L36 26 Q40 20 46 24 L52 34 L60 22 Q66 18 70 24 L80 44 Q88 62 74 80 Q58 94 30 80Z"/><path class="n k" d="M44 40 L56 60 M58 38 L66 54"/><path class="n" d="M12 30 l8 6 M18 16 l6 9 M80 14 l-3 9" style="stroke:#ff4d6d;stroke-width:4;stroke-linecap:round"/>`,
  hundred: `<text x="50" y="62" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="44" fill="#ff4d6d" style="paint-order:stroke;stroke:#26204a;stroke-width:7;stroke-linejoin:round">100</text><path class="n" d="M18 72 Q50 84 82 72" style="stroke:#ff4d6d;stroke-width:5;stroke-linecap:round"/><path class="n" d="M22 80 Q50 90 78 80" style="stroke:#ff4d6d;stroke-width:5;stroke-linecap:round"/>`,
  eyes: `<ellipse class="k" cx="34" cy="50" rx="17" ry="24" fill="#fff"/><ellipse class="k" cx="68" cy="50" rx="17" ry="24" fill="#fff"/><circle class="i" cx="39" cy="56" r="8"/><circle class="i" cx="73" cy="56" r="8"/><circle class="w" cx="42" cy="52" r="2.6"/><circle class="w" cx="76" cy="52" r="2.6"/>`,
  starReact: star("#ffd23f") + `<path d="M40 34 L46 30" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`,
};

import { burst, badge, star } from "./svgKit";

const thick = (d: string, color: string, w = 7) =>
  `<path class="k n" d="${d}" style="stroke-width:${w + 7}"/><path class="n" d="${d}" style="stroke:${color};stroke-width:${w};stroke-linecap:round;stroke-linejoin:round"/>`;

export const marks: Record<string, string> = {
  arrow: `<path class="k" fill="#ff4d6d" d="M10 38h42V20l38 30-38 30V62H10z"/>`,
  curvedArrow: thick("M20 82 Q14 30 62 30", "#ff8a3d") + `<path class="k" fill="#ff8a3d" d="M58 12 L88 30 L58 50Z"/>`,
  loopArrow: thick("M18 76 C40 90 70 70 58 48 C48 30 30 44 42 58 C52 70 84 50 84 28", "#3a86ff", 6) + `<path class="k" fill="#3a86ff" d="M70 30 L84 12 L96 34Z"/>`,
  circle: `<path class="n" d="M52 12 C22 10 8 38 14 60 C24 90 72 92 88 64 C98 42 80 14 40 18" style="stroke:#ff4d6d;stroke-width:6;stroke-linecap:round"/>`,
  underline: `<path class="n" d="M8 62 q10-14 20 0 t20 0 t20 0 t20 0" style="stroke:#ff8a3d;stroke-width:7;stroke-linecap:round"/><path class="n" d="M14 80 q10-12 20 0 t20 0 t20 0" style="stroke:#ffd23f;stroke-width:6;stroke-linecap:round"/>`,
  exclaim: `<rect class="k" x="38" y="8" width="24" height="52" rx="12" fill="#ff4d6d"/><circle class="k" cx="50" cy="78" r="12" fill="#ff4d6d"/>`,
  question: thick("M32 34 Q32 14 52 14 Q72 14 72 33 Q72 46 56 54 Q50 58 50 68", "#9b6bff", 9) + `<circle class="k" cx="50" cy="86" r="6.5" fill="#9b6bff"/>`,
  check: `<circle class="k" cx="50" cy="50" r="40" fill="#3ddc97"/><path class="n" d="M28 52 L44 67 L73 34" style="stroke:#fff;stroke-width:10;stroke-linecap:round;stroke-linejoin:round"/>`,
  cross: `<circle class="k" cx="50" cy="50" r="40" fill="#ff4d6d"/><path class="n" d="M33 33 L67 67 M67 33 L33 67" style="stroke:#fff;stroke-width:10;stroke-linecap:round"/>`,
  sparkle: `<path class="k" fill="#ffd23f" d="M42 22 Q45 48 70 52 Q45 56 42 82 Q39 56 14 52 Q39 48 42 22Z"/><path class="k" fill="#ff8fc7" d="M76 10 Q78 22 90 24 Q78 26 76 38 Q74 26 62 24 Q74 22 76 10Z"/>`,
  burst: `<polygon class="k" fill="#ffd23f" points="${burst(12, 44, 30)}"/><polygon class="k" fill="#ff8a3d" points="${burst(12, 32, 22)}"/>`,
  bubble: `<path class="k" fill="#fff" d="M18 14 H82 Q92 14 92 24 V58 Q92 68 82 68 H56 L34 88 V68 H18 Q8 68 8 58 V24 Q8 14 18 14Z"/><circle class="i" cx="30" cy="41" r="5"/><circle class="i" cx="50" cy="41" r="5"/><circle class="i" cx="70" cy="41" r="5"/>`,
  pin: `<path class="k" fill="#ff4d6d" d="M50 92 C28 66 22 54 22 40 A28 28 0 0 1 78 40 C78 54 72 66 50 92Z"/><circle class="k" cx="50" cy="40" r="11" fill="#fff"/>`,
  bolt: `<path class="k" fill="#ffd23f" d="M58 6 L20 56 H44 L36 94 L80 40 H55Z"/>`,
  flag: `<path class="k" fill="#ff4d6d" d="M24 12 Q42 4 56 14 T86 14 V54 Q70 62 56 52 T24 54Z"/><rect class="k" x="18" y="8" width="8" height="84" rx="4" fill="#b0845a"/>`,
  bookmark: `<path class="k" fill="#3a86ff" d="M24 8H76V92L50 70 24 92Z"/><polygon class="w" points="${burst(5, 12, 5, 50, 36)}"/>`,
  tape: `<g transform="rotate(-12 50 50)"><path class="k" fill="#ffe28a" d="M8 32 H92 L86 41 L92 50 L86 59 L92 68 H8 L14 59 L8 50 L14 41Z"/><path class="n" d="M24 32 L16 68 M42 32 L34 68 M60 32 L52 68 M78 32 L70 68" style="stroke:#ffc94d;stroke-width:6"/></g>`,
};

// Archimedean spiral, ~2.6 turns
const SPIRAL = "M" + Array.from({ length: 120 }, (_, i) => {
  const t = (i / 119) * Math.PI * 5.2, r = 3 + t * 2.35;
  return `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`;
}).join(" L");

export const shapes: Record<string, string> = {
  star: star("#ffd23f") + `<path d="M43 33 L49 28" stroke="#fff" stroke-width="4" stroke-linecap="round" fill="none"/>`,
  blob: `<path class="k" fill="#9b6bff" d="M52 10 C74 8 92 26 88 48 C84 70 90 86 62 90 C38 94 12 82 12 56 C12 34 28 12 52 10Z"/><circle class="w" cx="38" cy="32" r="6" opacity=".6"/>`,
  gem: `<path class="k" fill="#4cc9f0" d="M26 14H74L94 40 50 90 6 40Z"/><path class="k n" d="M6 40H94M26 14L38 40 50 90 62 40 74 14M38 40 50 14 62 40" style="stroke-width:2.2"/>`,
  zigzag: `<path class="k n" d="M10 66 L28 34 L46 66 L64 34 L82 66" style="stroke-width:16"/><path class="n" d="M10 66 L28 34 L46 66 L64 34 L82 66" style="stroke:#ff8fc7;stroke-width:9;stroke-linejoin:round;stroke-linecap:round"/>`,
  spiral: `<path class="n" d="${SPIRAL}" style="stroke:#26204a;stroke-width:14;stroke-linecap:round"/><path class="n" d="${SPIRAL}" style="stroke:#3ddc97;stroke-width:8;stroke-linecap:round"/>`,
  ring: `<circle class="k n" cx="50" cy="50" r="30" style="stroke-width:24"/><circle class="n" cx="50" cy="50" r="30" style="stroke:#ff8a3d;stroke-width:18"/><circle class="n" cx="50" cy="50" r="30" style="stroke:#ffd23f;stroke-width:6;stroke-dasharray:14 12"/>`,
  confetti: `<rect class="k" x="14" y="22" width="26" height="12" rx="4" fill="#ff4d6d" transform="rotate(-25 27 28)"/><rect class="k" x="58" y="16" width="26" height="12" rx="4" fill="#4cc9f0" transform="rotate(30 71 22)"/><rect class="k" x="40" y="48" width="26" height="12" rx="4" fill="#ffd23f" transform="rotate(8 53 54)"/><rect class="k" x="12" y="68" width="26" height="12" rx="4" fill="#9b6bff" transform="rotate(35 25 74)"/><rect class="k" x="62" y="72" width="26" height="12" rx="4" fill="#3ddc97" transform="rotate(-30 75 78)"/>`,
  triangle: `<path class="k" fill="#ff8fc7" d="M50 12 Q56 12 60 20 L90 74 Q94 84 82 84 H18 Q6 84 10 74 L40 20 Q44 12 50 12Z"/><circle class="i" cx="42" cy="58" r="3.8"/><circle class="i" cx="58" cy="58" r="3.8"/><path class="k n" d="M43 68 Q50 74 57 68"/>`,
  pill: `<g transform="rotate(-35 50 50)"><rect class="k" x="10" y="32" width="80" height="36" rx="18" fill="#ff4d6d"/><path class="k" fill="#fff" d="M50 32H72A18 18 0 0 1 72 68H50Z"/></g>`,
  cube: `<path class="k" fill="#8ecbff" d="M50 8 L88 28 V72 L50 92 12 72 V28Z"/><path class="k" fill="#3a86ff" d="M50 50 L88 28 V72 L50 92Z"/><path class="k" fill="#b8e4ff" d="M50 8 L88 28 50 50 12 28Z"/>`,
  smileyCloud: `<path class="k" fill="#fff" d="M28 78 Q8 78 10 58 Q12 44 28 44 Q30 22 52 22 Q74 22 76 44 Q92 44 92 60 Q92 78 74 78Z"/><circle class="i" cx="40" cy="55" r="3.6"/><circle class="i" cx="60" cy="55" r="3.6"/><path class="k n" d="M43 64 Q50 71 57 64"/>`,
};

export const badges = (lang: "pt" | "en"): Record<string, string> => ({
  ok: badge("OK", "#3ddc97", -5),
  done: badge(lang === "pt" ? "FEITO" : "DONE", "#2bb673", 5),
  new: badge(lang === "pt" ? "NOVO" : "NEW", "#ff4d6d", -7),
  wip: badge(lang === "pt" ? "EM CURSO" : "WIP", "#ff8a3d", 4),
  idea: badge(lang === "pt" ? "IDEIA" : "IDEA", "#ffb703", -4),
  urgent: badge(lang === "pt" ? "URGENTE" : "URGENT", "#e63946", 5),
  approved: badge(lang === "pt" ? "APROVADO" : "APPROVED", "#3a86ff", -5),
  draft: badge(lang === "pt" ? "RASCUNHO" : "DRAFT", "#8d99ae", 5),
  wowb: badge("WOW!", "#9b6bff", -6),
  fix: badge(lang === "pt" ? "CORRIGIR" : "FIX", "#f77f00", 4),
  top: badge("TOP", "#06b6d4", -5),
  love: badge(lang === "pt" ? "AMEI" : "LOVE", "#ff5d8f", 5),
  medal: `<path class="k" fill="#ff4d6d" d="M28 8H48L56 44 34 52Z"/><path class="k" fill="#3a86ff" d="M72 8H52L44 44 66 52Z"/><circle class="k" cx="50" cy="64" r="28" fill="#ffd23f"/><circle class="k n" cx="50" cy="64" r="20" style="stroke-width:2.4"/><polygon class="k" fill="#ff8a3d" points="${burst(5, 14, 6, 50, 64)}"/>`,
  crown: `<path class="k" fill="#ffd23f" d="M12 72 L8 28 L32 46 L50 16 L68 46 L92 28 L88 72Z"/><rect class="k" x="12" y="72" width="76" height="12" rx="4" fill="#ffb703"/><circle class="k" cx="50" cy="56" r="6" fill="#ff4d6d"/><circle class="k" cx="30" cy="58" r="4" fill="#4cc9f0"/><circle class="k" cx="70" cy="58" r="4" fill="#4cc9f0"/>`,
  seal: `<polygon class="k" fill="#9b6bff" points="${burst(14, 44, 38)}"/><circle class="k n" cx="50" cy="50" r="28" style="stroke:#fff;stroke-width:3"/><text x="50" y="60" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="28" fill="#fff" style="paint-order:stroke;stroke:#26204a;stroke-width:4">#1</text>`,
  trophy: `<path class="k" fill="#ffd23f" d="M28 12H72V40Q72 62 50 64Q28 62 28 40Z"/><path class="k n" d="M28 20H14Q12 40 30 46M72 20H86Q88 40 70 46"/><rect class="k" x="44" y="64" width="12" height="12" fill="#ffb703"/><rect class="k" x="30" y="76" width="40" height="12" rx="4" fill="#ff8a3d"/>`,
});

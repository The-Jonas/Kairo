import { SHAPE, arcText, burst, face, place, seal, sparks, words, INK } from "./svgKit";
import { reactions } from "./artReactions";
import { shapes } from "./artMarks";
import { work } from "./artWork";
import { food, nature } from "./artWorld";

// Word stickers are designed around their (English) words: each phrase gets a shape it fits in
// without hyphen breaks. Keep phrases short; if one doesn't fit, rethink the shape, not the line break.

const pencil = `<g transform="rotate(35 50 50)"><rect class="k" x="40" y="6" width="20" height="66" fill="#ffd23f"/><rect class="k" x="40" y="6" width="20" height="12" fill="#ff8fc7"/><path class="k" fill="#f6d7b0" d="M40 72 H60 L50 94Z"/><path class="i" d="M47 87 H53 L50 94Z"/></g>`;
const flask = `<path class="k" fill="#fff" d="M38 8 H62 V14 H58 V38 L84 82 Q88 92 76 92 H24 Q12 92 16 82 L42 38 V14 H38Z"/><path class="k" fill="#b98bff" d="M30 62 H70 L80 82 Q82 88 76 88 H24 Q18 88 20 82Z"/><circle class="w" cx="44" cy="74" r="3"/><circle class="w" cx="56" cy="80" r="2"/><circle class="k" cx="62" cy="50" r="3" fill="#fff"/><circle class="k" cx="54" cy="40" r="2" fill="#fff"/>`;
const stack = `<rect class="k" x="14" y="50" width="72" height="14" rx="4" fill="#4cc9f0" transform="rotate(-4 50 57)"/><rect class="k" x="14" y="34" width="72" height="14" rx="4" fill="#ffd23f" transform="rotate(3 50 41)"/><rect class="k" x="14" y="18" width="72" height="14" rx="4" fill="#ff8fc7" transform="rotate(-2 50 25)"/>`;
const web = `<path class="n" d="M10 10 L90 90 M50 4 V96 M4 50 H96 M90 10 L10 90 M30 20 Q50 30 70 20 Q80 50 70 80 Q50 70 30 80 Q20 50 30 20" style="stroke:#94a3b8;stroke-width:3"/>`;
const recDot = `<circle class="k" cx="50" cy="50" r="30" fill="#ff3b3b"/><circle class="w" cx="42" cy="42" r="6" opacity=".6"/>`;
const flag = `<rect class="k" x="30" y="10" width="7" height="80" rx="3" fill="#b0845a"/><path class="k" fill="#ff4d6d" d="M37 14 Q52 8 62 16 T84 16 V48 Q72 56 62 48 T37 48Z"/>`;
const check = `<path class="n" d="M28 52 L44 67 L73 34" style="stroke:${INK};stroke-width:16;stroke-linecap:round;stroke-linejoin:round"/><path class="n" d="M28 52 L44 67 L73 34" style="stroke:#3ddc97;stroke-width:9;stroke-linecap:round;stroke-linejoin:round"/>`;
const hammer = `<g transform="rotate(-35 50 50)"><rect class="k" x="44" y="34" width="12" height="60" rx="4" fill="#b0845a"/><rect class="k" x="22" y="14" width="56" height="22" rx="5" fill="#94a3b8"/></g>`;
const plane = `<path class="k" fill="#fff" d="M6 50 L94 12 L70 88 L48 62Z"/><path class="k" fill="#cbd5e1" d="M48 62 L94 12 L56 86Z"/>`;
const siren = `<path class="k" fill="#ff3b3b" d="M24 70 V48 Q24 22 50 22 Q76 22 76 48 V70Z"/><path class="n" d="M36 46 Q38 34 48 32" style="stroke:#fff;stroke-width:5;stroke-linecap:round;opacity:.8"/><rect class="k" x="16" y="70" width="68" height="14" rx="4" fill="#475569"/><path class="n" d="M50 4 V12 M16 18 L22 24 M84 18 L78 24 M4 46 H12 M88 46 H96" style="stroke:#ffd23f;stroke-width:5;stroke-linecap:round"/>`;
const signpost = `<rect class="k" x="45" y="8" width="10" height="88" rx="3" fill="#b0845a"/><path class="k" fill="#4cc9f0" d="M50 18 H94 L100 30 L94 42 H50Z" transform="rotate(-6 50 30)"/><path class="k" fill="#ff8fc7" d="M50 50 H6 L0 62 L6 74 H50Z" transform="rotate(5 50 62)"/>`;
const pieces = `<path class="k" fill="#9b6bff" d="M6 30 H24 Q20 16 32 16 Q44 16 40 30 H52 V44 Q64 40 64 52 Q64 64 52 60 V76 H6Z"/><path class="k" fill="#ffd23f" d="M52 44 Q64 40 64 52 Q64 64 52 60 V30 H94 V76 H52 V60Z" transform="translate(4 0)"/>`;
const clockFace = work.clock + face(50, 58, 0.8, "worried");

// low box for icon-on-top designs
const low = (c: string, y = 52) => `<rect class="k" x="6" y="${y}" width="88" height="${94 - y}" rx="16" fill="${c}"/>`;

// Task status ("Status de tarefas")
export const status: Record<string, string> = {
  draft:
    `<path class="k" fill="#fff" d="M14 8 H64 L84 28 V92 H14Z" transform="rotate(-4 50 50)"/><path class="k" fill="#e2e8f0" d="M64 8 V28 H84Z" transform="rotate(-4 50 50)"/>` +
    `<path class="n" d="M24 70 H70 M24 80 H58" style="stroke:#cbd5e1;stroke-width:4;stroke-linecap:round" transform="rotate(-4 50 50)"/>` +
    words(["DRAFT"], 48, 46, 64, 26, "#94a3b8", -12) + place(pencil, 58, 50, 0.44),
  review: SHAPE.bubble("#3a86ff") + words(["NEEDS", "REVIEW"], 50, 43, 78, 24) + place(reactions.eyes, 60, 62, 0.36),
  quickWin: SHAPE.pennant("#3ddc97") + words(["QUICK", "WIN"], 44, 39, 50, 18, "#fff", 14) + sparks(),
  blocked: SHAPE.octagon("#ef233c") + words(["BLOCKED"], 50, 40, 76, 24) + face(50, 64, 1.1, "grumpy"),
  testing: place(flask, 24, -2, 0.52) + low("#9b6bff", 56) + words(["TESTING"], 50, 75, 80, 24),
  priority: place(reactions.fire, 18, -4, 0.64) + SHAPE.banner("#ff4d6d").replace('d="M4 32', 'transform="translate(0 20)" d="M4 32') + words(["HIGH", "PRIORITY"], 50, 70, 74, 17),
  decision: place(signpost, 4, 0, 0.92) + words(["THIS"], 76, 28, 36, 13, "#fff", -6) + words(["THAT"], 26, 58, 36, 13, "#fff", 5) + `<circle class="k" cx="74" cy="84" r="12" fill="#ffd23f"/>` + words(["?"], 74, 84, 14, 18),
  launched: place(work.rocket, 22, -8, 0.6, 20) + `<path class="n" d="M14 78 Q30 66 34 52" style="stroke:#cbd5e1;stroke-width:8;stroke-linecap:round"/>` + SHAPE.banner("#3a86ff").replace('d="M4 32', 'transform="translate(0 26)" d="M4 32') + words(["LAUNCHED!"], 50, 76, 76, 20),
  delayed: place(clockFace, 20, -2, 0.6) + low("#ff8a3d", 60) + words(["DELAYED"], 50, 77, 80, 24),
  backlog: place(stack, 10, -4, 0.8) + words(["BACKLOG"], 50, 80, 86, 22),
  tbd: SHAPE.circle("#06b6d4") + words(["TBD"], 50, 42, 64, 34) + face(50, 64, 0.9, "worried") + words(["?"], 84, 18, 14, 22, "#ffd23f", 14),
  nextStep: SHAPE.arrow("#4cc9f0") + words(["NEXT", "STEP"], 42, 50, 56, 22),
  deprioritized:
    `<path class="k" fill="#ff8fa3" d="M8 8 H92 V58 H72 L50 94 L28 58 H8Z"/>` + words(["LOW", "PRIORITY"], 50, 34, 76, 22) +
    `<path class="n" d="M44 66 L50 76 L56 66" style="stroke:#fff;stroke-width:4;stroke-linecap:round;stroke-linejoin:round"/>`,
  milestone: seal("#ffb703", "#fff7d6", "MILESTONE", "★ ★ ★") + place(flag, 28, 26, 0.46),
  dependency: place(pieces, 2, -6, 0.96) + words(["DEPENDS", "ON"], 50, 62, 70, 22) ,
  rec: SHAPE.pill("#1e293b") + place(recDot, 8, 32, 0.36) + words(["REC"], 62, 50, 46, 26, "#ff3b3b"),
  outdated: place(web, 0, 0, 1) + SHAPE.ticket("#e2e8f0") + words(["OUT", "DATED"], 50, 50, 74, 22, "#64748b"),
  recommended: seal("#2bb673", "#eafff4", "RECOMMENDED", "★ TOP PICK ★", 11) + place(shapes.star, 32, 30, 0.36),
  onHold: place(`<circle class="k" cx="50" cy="50" r="40" fill="#8d99ae"/><rect class="w" x="36" y="30" width="9" height="40" rx="3"/><rect class="w" x="55" y="30" width="9" height="40" rx="3"/>`, 28, 0, 0.44) + low("#8d99ae", 50) + words(["ON HOLD"], 50, 72, 80, 22),
  inReview: SHAPE.stamp("#e63946") + words(["IN", "REVIEW"], 50, 50, 66, 22, "#e63946", -8),
  doneStamp:
    `<g transform="rotate(-10 50 50)"><circle class="n" cx="50" cy="50" r="44" style="stroke:#2bb673;stroke-width:5"/><circle class="n" cx="50" cy="50" r="26" style="stroke:#2bb673;stroke-width:2.5"/>` +
    arcText("COMPLETED", 35, 12, "#2bb673", true, "dt") + arcText("★ ★ ★", 35, 11, "#2bb673", false, "db") + place(check, 28, 28, 0.44) + `</g>`,
};

// Team vibes ("Time")
export const team: Record<string, string> = {
  shipIt: place(plane, 46, 0, 0.5, -10) + SHAPE.cloud("#fff") + words(["SHIP", "IT!"], 50, 58, 64, 24, "#3a86ff"),
  newBurst: SHAPE.burst("#ffd23f") + words(["NEW!"], 50, 50, 64, 30, "#3a86ff", -8),
  urgent: place(siren, 22, -6, 0.56) + low("#ffb703", 50) + words(["URGENT!"], 50, 72, 80, 24, "#e63946"),
  start: SHAPE.sign("#3ddc97") + words(["START"], 50, 44, 76, 28),
  end: SHAPE.sign("#ff4d6d") + words(["END"], 50, 44, 76, 32),
  doThis: SHAPE.arrow("#ff4d6d") + words(["DO", "THIS"], 42, 50, 54, 24),
  fixThis: `<path class="k n" d="M76 40 H84 Q94 40 94 54 Q94 68 78 68" style="stroke-width:6"/>` + `<path class="k" fill="#3a86ff" d="M14 18 H80 V78 Q80 92 66 92 H28 Q14 92 14 78Z"/>` + words(["FIX", "THIS"], 47, 55, 56, 24, "#ffd23f"),
  genius: place(work.bulb, 20, -2, 0.6) + face(50, 22, 0.6, "cool") + words(["GENIUS!"], 50, 80, 86, 22, "#ff8fc7") + sparks(),
  dreamTeam: place(shapes.blob.replace("#9b6bff", "#ff5d8f"), 4, 12, 0.92) + place(`<path class="k" fill="#ffd23f" d="M12 72 L8 28 L32 46 L50 16 L68 46 L92 28 L88 72Z"/>`, 30, -4, 0.4) + words(["DREAM", "TEAM"], 50, 60, 66, 24, "#ffd23f"),
  quickBreak: place(food.coffee, 2, 6, 0.6) + words(["QUICK", "BREAK"], 64, 64, 62, 20, "#ff8fc7", -6),
  nailedIt: place(hammer, 54, -6, 0.5) + SHAPE.ticket("#3ddc97").replace('d="M6 26', 'transform="translate(0 14)" d="M6 26') + words(["NAILED", "IT!"], 50, 64, 74, 22, "#fff", -4),
  wdyt: SHAPE.circle("#ff5d8f") + words(["WDYT?"], 50, 48, 68, 30),
  shoutOut: place(work.megaphone, 0, 6, 0.56) + words(["SHOUT", "OUT!"], 66, 50, 56, 20, "#ffd23f", -10),
  needFeedback: SHAPE.bubble("#ff8fc7") + words(["NEED", "FEEDBACK"], 50, 43, 80, 20),
  secret: SHAPE.ticket("#3a86ff") + words(["SECRET"], 50, 52, 78, 22) + `<rect class="k" x="10" y="12" width="80" height="12" rx="4" fill="#ff4d6d" transform="rotate(-6 50 18)"/>` + `<path class="n" d="M78 70 Q84 64 90 70" style="stroke:${INK};stroke-width:3;stroke-linecap:round"/>`,
  thanks: SHAPE.burst("#ff8fc7") + words(["THANK", "YOU!"], 50, 50, 62, 26),
  help: `<circle class="k" cx="50" cy="60" r="34" fill="#fff"/><circle class="k" cx="50" cy="60" r="18" fill="#f8fafc"/><path class="n" d="M26 36 L36 46 M74 36 L64 46 M26 84 L36 74 M74 84 L64 74" style="stroke:#ff4d6d;stroke-width:10"/>` + words(["HELP!"], 50, 18, 84, 26, "#ffd23f", -6),
  letsGo: SHAPE.pill("#9b6bff") + words(["LET'S GO!"], 50, 50, 78, 28) + sparks(),
  greatIdea: SHAPE.cloud("#ffd23f") + words(["GREAT", "IDEA!"], 51, 58, 66, 24, "#fff"),
  oops: SHAPE.burst("#ff8a3d") + words(["OOPS!"], 50, 44, 64, 28, "#fff", 8) + face(50, 64, 0.8, "worried"),
  yes: SHAPE.circle("#2bb673") + words(["YES!"], 50, 42, 64, 34) + face(50, 64, 0.9),
  nope: SHAPE.circle("#e63946") + words(["NOPE"], 50, 42, 64, 30) + face(50, 64, 0.9, "grumpy"),
  meeting: place(work.calendar, 26, -4, 0.48) + low("#06b6d4", 50) + words(["MEETING"], 50, 72, 80, 22),
  lunch: place(food.burger, 26, -2, 0.48) + low("#ff8a3d", 50) + words(["LUNCH"], 50, 72, 76, 26),
  brb: SHAPE.sign("#ffd23f") + words(["BRB"], 50, 44, 76, 30),
  focus: place(work.target, 4, 4, 0.5) + words(["FOCUS", "MODE"], 66, 52, 58, 20, "#ff4d6d", -8),
  congrats: `<polygon class="k" fill="#ff8fc7" points="${burst(10, 44, 34)}"/>` + place(shapes.confetti, 0, 0, 1) + words(["YAY!"], 50, 50, 70, 36, "#ffd23f", -8),
  wow: SHAPE.burst("#4cc9f0") + words(["WOW!"], 50, 50, 64, 30, "#ffd23f", -8),
  ok: SHAPE.bubble("#3ddc97") + words(["DEAL!"], 50, 43, 78, 28),
  hot: place(nature.sun, 0, 0, 0.5) + words(["SO", "GOOD"], 60, 62, 70, 24, "#ff8a3d", -6),
};

// Cute critter faces built from simple shapes.
const eyes = (y = 50, dx = 13, r = 4.6) =>
  `<circle class="i" cx="${50 - dx}" cy="${y}" r="${r}"/><circle class="i" cx="${50 + dx}" cy="${y}" r="${r}"/><circle class="w" cx="${51.5 - dx}" cy="${y - 1.6}" r="1.5"/><circle class="w" cx="${51.5 + dx}" cy="${y - 1.6}" r="1.5"/>`;
const cheeks = (y = 60, c = "#ff8fa3") =>
  `<ellipse cx="27" cy="${y}" rx="6" ry="3.6" fill="${c}" opacity=".7"/><ellipse cx="73" cy="${y}" rx="6" ry="3.6" fill="${c}" opacity=".7"/>`;
const mouth = (y = 62) => `<path class="k n" d="M43 ${y} Q46.5 ${y + 5} 50 ${y} Q53.5 ${y + 5} 57 ${y}" style="stroke-width:2.6"/>`;
const head = (c: string, rx = 38, ry = 34, cy = 54) => `<ellipse class="k" cx="50" cy="${cy}" rx="${rx}" ry="${ry}" fill="${c}"/>`;

export const animals: Record<string, string> = {
  cat:
    `<path class="k" fill="#ffb347" d="M16 46 L18 10 L42 28Z M84 46 L82 10 L58 28Z"/><path fill="#ff8fa3" d="M21 36 L22 18 L34 28Z M79 36 L78 18 L66 28Z"/>` +
    head("#ffb347") + eyes(52) + cheeks() + `<path class="i" d="M46 57 H54 L50 61Z"/>` + mouth(62) +
    `<path class="n" d="M10 56 H28 M10 64 L28 61 M90 56 H72 M90 64 L72 61" style="stroke:#26204a;stroke-width:2;stroke-linecap:round"/>`,
  dog:
    `<path class="k" fill="#a0623a" d="M10 30 Q6 64 22 70 Q30 52 30 30Z M90 30 Q94 64 78 70 Q70 52 70 30Z"/>` +
    head("#e8b07a", 32, 34) + `<ellipse class="k" cx="50" cy="66" rx="16" ry="12" fill="#fdf2e0"/>` + eyes(48, 12) +
    `<ellipse class="i" cx="50" cy="60" rx="6" ry="4.5"/><path class="k" fill="#ff6b8b" d="M46 70 Q50 82 54 70Z"/>`,
  bunny:
    `<ellipse class="k" cx="36" cy="22" rx="9" ry="22" fill="#fff"/><ellipse class="k" cx="64" cy="22" rx="9" ry="22" fill="#fff"/><ellipse cx="36" cy="22" rx="4" ry="14" fill="#ffc2d1"/><ellipse cx="64" cy="22" rx="4" ry="14" fill="#ffc2d1"/>` +
    head("#fff", 34, 30, 62) + eyes(60, 12) + cheeks(68) + `<path class="i" d="M47 66 H53 L50 69Z"/>` + mouth(70),
  bear:
    `<circle class="k" cx="22" cy="26" r="13" fill="#a0623a"/><circle class="k" cx="78" cy="26" r="13" fill="#a0623a"/><circle cx="22" cy="26" r="6" fill="#e8b07a"/><circle cx="78" cy="26" r="6" fill="#e8b07a"/>` +
    head("#a0623a") + `<ellipse class="k" cx="50" cy="64" rx="15" ry="11" fill="#e8b07a"/>` + eyes(48) + `<ellipse class="i" cx="50" cy="59" rx="5.5" ry="4"/>` + mouth(65),
  panda:
    `<circle class="k" cx="22" cy="24" r="12" fill="#26204a"/><circle class="k" cx="78" cy="24" r="12" fill="#26204a"/>` +
    head("#fff") + `<ellipse cx="36" cy="51" rx="9" ry="11" fill="#26204a" transform="rotate(25 36 51)"/><ellipse cx="64" cy="51" rx="9" ry="11" fill="#26204a" transform="rotate(-25 64 51)"/>` +
    `<circle class="w" cx="37" cy="50" r="3.4"/><circle class="w" cx="63" cy="50" r="3.4"/><ellipse class="i" cx="50" cy="63" rx="5" ry="3.6"/>` + mouth(67) + cheeks(66),
  fox:
    `<path class="k" fill="#ff7a2f" d="M14 44 L14 8 L40 28Z M86 44 L86 8 L60 28Z"/>` +
    `<path class="k" fill="#ff7a2f" d="M8 40 Q50 18 92 40 Q86 70 50 92 Q14 70 8 40Z"/><path fill="#fff" d="M50 92 Q30 78 24 58 Q38 62 50 74 Q62 62 76 58 Q70 78 50 92Z"/>` +
    eyes(50, 15) + `<ellipse class="i" cx="50" cy="80" rx="5" ry="3.6"/>`,
  frog:
    `<circle class="k" cx="30" cy="30" r="15" fill="#3ddc97"/><circle class="k" cx="70" cy="30" r="15" fill="#3ddc97"/>` + head("#3ddc97", 40, 30, 60) +
    `<circle class="k" cx="30" cy="30" r="9" fill="#fff"/><circle class="k" cx="70" cy="30" r="9" fill="#fff"/><circle class="i" cx="31" cy="31" r="4.6"/><circle class="i" cx="71" cy="31" r="4.6"/>` +
    `<path class="k n" d="M28 64 Q50 82 72 64"/>` + cheeks(62),
  owl:
    `<path class="k" fill="#8d6e63" d="M14 30 L22 6 L38 22 H62 L78 6 L86 30 Q94 86 50 92 Q6 86 14 30Z"/><path fill="#d7b899" d="M30 70 Q50 92 70 70 Q66 86 50 88 Q34 86 30 70Z"/>` +
    `<circle class="k" cx="35" cy="42" r="14" fill="#fff"/><circle class="k" cx="65" cy="42" r="14" fill="#fff"/><circle class="i" cx="35" cy="43" r="6"/><circle class="i" cx="65" cy="43" r="6"/>` +
    `<path class="k" fill="#ffb703" d="M44 54 H56 L50 66Z"/>`,
  penguin:
    `<ellipse class="k" cx="50" cy="54" rx="36" ry="40" fill="#2b2d42"/><path fill="#fff" d="M50 26 Q74 26 76 54 Q76 86 50 88 Q24 86 24 54 Q26 26 50 26Z"/>` +
    eyes(46, 11) + `<path class="k" fill="#ffb703" d="M42 54 Q50 50 58 54 L50 62Z"/>` + cheeks(56),
  chick:
    `<path class="k" fill="#ffd23f" d="M50 10 Q62 18 54 22 Q86 26 88 58 Q88 90 50 90 Q12 90 12 58 Q14 26 46 22 Q38 18 50 10Z"/>` +
    eyes(48, 13) + `<path class="k" fill="#ff8a3d" d="M42 58 L58 58 L50 68Z"/>` + cheeks(60),
  pig:
    `<path class="k" fill="#ffb3c6" d="M14 40 L16 12 L38 26Z M86 40 L84 12 L62 26Z"/>` + head("#ffb3c6") +
    `<ellipse class="k" cx="50" cy="62" rx="14" ry="10" fill="#ff8fab"/><ellipse class="i" cx="45" cy="62" rx="2.6" ry="3.6"/><ellipse class="i" cx="55" cy="62" rx="2.6" ry="3.6"/>` + eyes(46, 16),
  mouse:
    `<circle class="k" cx="20" cy="30" r="18" fill="#b8c0cc"/><circle class="k" cx="80" cy="30" r="18" fill="#b8c0cc"/><circle cx="20" cy="30" r="10" fill="#ffc2d1"/><circle cx="80" cy="30" r="10" fill="#ffc2d1"/>` +
    head("#cfd6e0", 32, 32, 58) + eyes(54, 11) + `<circle class="k" cx="50" cy="66" r="4.6" fill="#ff8fab"/>` +
    `<path class="n" d="M14 64 H34 M14 72 L34 68 M86 64 H66 M86 72 L66 68" style="stroke:#26204a;stroke-width:2;stroke-linecap:round"/>`,
  whale:
    `<path class="k" fill="#4cc9f0" d="M8 56 Q8 26 46 26 Q82 26 82 54 L94 44 Q96 62 86 66 Q80 86 46 86 Q8 86 8 56Z"/><path fill="#cdeeff" d="M14 66 Q46 84 78 70 Q72 82 46 82 Q20 82 14 66Z"/>` +
    `<circle class="i" cx="30" cy="52" r="4"/><circle class="w" cx="31" cy="50.6" r="1.3"/>` +
    `<path class="n" d="M46 20 Q46 8 38 6 M46 20 Q46 8 54 6" style="stroke:#4cc9f0;stroke-width:4;stroke-linecap:round"/>`,
  octopus:
    `<path class="k" fill="#c77dff" d="M14 50 Q14 12 50 12 Q86 12 86 50 V64 Q84 78 76 70 Q72 86 64 74 Q58 92 50 76 Q42 92 36 74 Q28 86 24 70 Q16 78 14 64Z"/>` +
    eyes(44, 13) + cheeks(54) + mouth(54),
  unicorn:
    `<path class="k" fill="#ffd23f" d="M50 2 L58 30 H42Z"/><path class="k" fill="#fff" d="M18 40 L22 16 L38 30Z M82 40 L78 16 L62 30Z"/>` + head("#fff", 36, 34, 58) +
    `<path class="k" fill="#ff8fc7" d="M64 26 Q86 30 88 56 Q80 46 70 44Z"/><path class="k" fill="#9b6bff" d="M60 28 Q74 44 70 62 Q64 50 56 44Z"/>` +
    eyes(56, 12) + cheeks(66) + mouth(68),
  ladybug:
    `<circle class="k" cx="50" cy="22" r="13" fill="#26204a"/><ellipse class="k" cx="50" cy="58" rx="36" ry="34" fill="#ef233c"/><path class="k n" d="M50 26 V92"/>` +
    `<circle class="i" cx="32" cy="46" r="6"/><circle class="i" cx="68" cy="46" r="6"/><circle class="i" cx="30" cy="70" r="5"/><circle class="i" cx="70" cy="70" r="5"/>` +
    `<circle class="w" cx="45" cy="19" r="2.6"/><circle class="w" cx="55" cy="19" r="2.6"/>`,
  snail:
    `<path class="k" fill="#b8e04a" d="M6 84 Q8 72 22 72 H70 Q84 72 90 60 L94 64 Q92 88 70 88 H12Z"/><path class="n" d="M78 64 L74 44 M86 62 L88 42" style="stroke:#26204a;stroke-width:3"/><circle class="k" cx="74" cy="42" r="4" fill="#b8e04a"/><circle class="k" cx="88" cy="40" r="4" fill="#b8e04a"/>` +
    `<circle class="k" cx="40" cy="50" r="30" fill="#ff8fc7"/><path class="k n" d="M40 50 m-4 0 a4 4 0 1 1 8 0 a10 10 0 1 1 -20 0 a17 17 0 1 1 34 0 a23 23 0 1 1 -46 0" style="stroke-width:2.6"/>`,
  bee:
    `<ellipse class="k" cx="34" cy="26" rx="14" ry="18" fill="#e0f4ff" transform="rotate(-25 34 26)"/><ellipse class="k" cx="66" cy="26" rx="14" ry="18" fill="#e0f4ff" transform="rotate(25 66 26)"/>` +
    `<ellipse class="k" cx="50" cy="60" rx="36" ry="30" fill="#ffd23f"/><path d="M36 33 Q32 60 36 88 M64 33 Q68 60 64 88" fill="none" stroke="#26204a" stroke-width="9"/>` +
    eyes(56, 22) + `<path class="k n" d="M44 70 Q50 76 56 70"/>`,
};

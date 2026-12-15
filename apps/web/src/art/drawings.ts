/* Drawings for the board and phones, made for this game. Each is SVG markup inside a fixed viewBox. */
import { P } from "./palette";

const INK = P.ink, CREAM = P.cream, RED = P.red, YEL = P.yellow, BLUE = P.blue, CHROME = P.chrome, GLASS = P.glass;
const O = (w: number = 3): string => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const wheel = (x: number, y: number, r: number = 11): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"></circle><circle cx="${x}" cy="${y}" r="${(r * 0.42).toFixed(1)}" fill="${CHROME}"></circle>`;
const spoked = (x: number, y: number, r: number): string => `<circle cx="${x}" cy="${y}" r="${r}" fill="${CREAM}" ${O(3.5)}></circle><path d="M${x} ${y - r} V${y + r} M${x - r} ${y} H${x + r} M${x - r * 0.7} ${y - r * 0.7} L${x + r * 0.7} ${y + r * 0.7} M${x + r * 0.7} ${y - r * 0.7} L${x - r * 0.7} ${y + r * 0.7}" stroke="${INK}" stroke-width="1.8"></path><circle cx="${x}" cy="${y}" r="3.5" fill="${INK}"></circle>`;

// Player tokens, all viewBox 0 0 140 90, facing left. c = the player's colour.
export const tokenArt: Record<string, (c: string) => string> = {
  jeepney: (c) => `
<path d="M52 12 H128 M58 12 V18 M80 12 V18 M102 12 V18 M124 12 V18" fill="none" ${O(3)}></path>
<path d="M46 26 H132 V62 H8 V48 Q8 44 12 43 L46 38 Z" fill="${c}"></path>
<path d="M46 45 H132 V50 H46 Z" fill="${YEL}"></path><path d="M8 50 H132 V55 H8 Z" fill="${CREAM}"></path>
<path d="M62 30 H126 V42 H62 Z" fill="${INK}"></path><path d="M78 30 V42 M94 30 V42 M110 30 V42" stroke="${c}" stroke-width="4"></path>
<circle cx="70" cy="37" r="3.6" fill="${CREAM}"></circle><circle cx="86" cy="37" r="3.6" fill="${YEL}"></circle><circle cx="102" cy="37" r="3.6" fill="${CREAM}"></circle>
<path d="M48 29 H56 V40 H48 Z" fill="${GLASS}" ${O(2)}></path>
<path d="M46 26 H132 V62 H8 V48 Q8 44 12 43 L46 38 Z" fill="none" ${O(3)}></path>
<path d="M38 18 H128 Q132 18 132 22 V26 H38 Z" fill="${YEL}" ${O(3)}></path>
<path d="M22 41 V31 l8 3 l-8 3 M33 39.5 V29.5 l8 3 l-8 3" fill="${YEL}" ${O(2)}></path>
<path d="M8 46 H14 V60 H8 Z" fill="${CHROME}" ${O(2)}></path><circle cx="19" cy="48" r="3.6" fill="#ffe27a" ${O(1.5)}></circle>
<rect x="2" y="59" width="15" height="5" rx="2" fill="${CHROME}" ${O(2)}></rect><rect x="130" y="58" width="8" height="5" rx="1.5" fill="${CHROME}" ${O(2)}></rect>
<path d="M16 63 A14 14 0 0 1 44 63 M94 63 A14 14 0 0 1 122 63" fill="none" ${O(3)}></path>
${wheel(30, 66)}${wheel(108, 66)}`,
  tricycle: (c) => `
<path d="M34 44 L42 20 H124 V66 H34 Z" fill="#33302c"></path>
<path d="M36 44 L43 22 H58 V44 Z" fill="${GLASS}" ${O(2)}></path>
<path d="M98 28 H112 V46 H98 Z" fill="${CREAM}" ${O(2)}></path>
<path d="M30 44 H124 V68 H36 Q30 68 30 62 Z" fill="${c}" ${O(3)}></path>
<path d="M104 52 H120 M34 63 H46" stroke="${CREAM}" stroke-width="3.5" stroke-linecap="round"></path>
<path d="M34 44 L42 20 M84 20 V44 M124 20 V44" fill="none" ${O(3.5)}></path>
<path d="M62 12 V6 H118 V12 M81 6 V12 M100 6 V12" fill="none" ${O(2.5)}></path>
<path d="M22 12 H124 Q128 12 128 16 V20 H18 V16 Q18 12 22 12 Z" fill="${YEL}" ${O(3)}></path><path d="M19 16.5 H127" stroke="${RED}" stroke-width="2.5"></path>
${wheel(102, 74, 11)}
<path d="M70 71 H86" stroke="${INK}" stroke-width="7" stroke-linecap="round"></path><path d="M70 71 H86" stroke="${CHROME}" stroke-width="3" stroke-linecap="round"></path>
<path d="M50 58 H74 V70 H54 Z" fill="#8a8f94" ${O(2.5)}></path>
<path d="M62 49 H96 Q101 49 101 54 V57 H62 Z" fill="${INK}"></path>
<path d="M42 51 Q44 42 54 42 H63 V57 H44 Z" fill="${RED}" ${O(2.5)}></path>
<path d="M22 74 L36 41 M29 38 H45" fill="none" ${O(4.5)}></path><circle cx="32" cy="48" r="4.8" fill="#ffe27a" ${O(1.8)}></circle>
<path d="M9 70 A13.5 13.5 0 0 1 35 69" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"></path><path d="M9 70 A13.5 13.5 0 0 1 35 69" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"></path>
${wheel(22, 76, 11)}`,
  bangka: (c) => `
<path d="M70 54 V8" fill="none" ${O(3.5)}></path>
<path d="M75 10 Q106 28 110 52 H75 Z" fill="${CREAM}" ${O(3)}></path><path d="M75 30 Q92 34 104 42" fill="none" stroke="${RED}" stroke-width="3.5"></path>
<path d="M65 18 L40 52 H65 Z" fill="${YEL}" ${O(3)}></path>
<path d="M4 44 Q14 53 30 55 H110 Q126 53 136 44 Q131 66 110 68 H30 Q9 66 4 44 Z" fill="${c}" ${O(3)}></path>
<path d="M17 60 H123" stroke="${CREAM}" stroke-width="3.5" stroke-linecap="round"></path>
<path d="M42 68 Q42 80 32 82 M98 68 Q98 80 108 82" fill="none" ${O(3)}></path>
<path d="M10 83 H130" stroke="${INK}" stroke-width="8" stroke-linecap="round"></path><path d="M10 83 H130" stroke="#d9a441" stroke-width="3.5" stroke-linecap="round"></path>`,
  kalesa: (c) => `
<path d="M62 44 Q73 48 68 64" fill="none" ${O(3.5)}></path>
<path d="M26 56 L22 80 M35 58 L37 80 M51 58 L49 80 M58 54 L64 80" fill="none" ${O(4.5)}></path>
<ellipse cx="42" cy="48" rx="21" ry="11" fill="#f1e3c4" ${O(3)}></ellipse>
<path d="M30 42 L21 23 L9 27 L4 36 L8 41 L18 39 L26 55 Z" fill="#f1e3c4" ${O(3)}></path>
<path d="M17 24 L19 15 L24 23" fill="#f1e3c4" ${O(2.5)}></path><path d="M23 23 L32 42" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"></path><circle cx="12" cy="31" r="1.8" fill="${INK}"></circle>
<path d="M30 46 Q42 40 54 46 V52 H30 Z" fill="${RED}" ${O(2)}></path>
<path d="M50 52 H86 M76 46 H84 V38" fill="none" ${O(3)}></path>
<path d="M86 46 V26 M126 46 V26" fill="none" ${O(3)}></path>
<path d="M78 26 Q105 4 132 26 Z" fill="${YEL}" ${O(3)}></path><path d="M82 26 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 10 0 q5 6 8 0" fill="none" stroke="${RED}" stroke-width="2.5"></path>
<path d="M82 46 H126 Q130 46 130 50 V58 Q130 62 126 62 H82 Z" fill="${c}" ${O(3)}></path><path d="M86 54 H126" stroke="${CREAM}" stroke-width="3" stroke-linecap="round"></path>
${spoked(106, 66, 18)}`,
  pedicab: (c) => `
${spoked(114, 71, 14)}
<path d="M110 22 H128 V62 H110 Z" fill="${c}" ${O(3)}></path>
<path d="M74 37 H110 V47 H74 Z" fill="${CREAM}" ${O(2.5)}></path>
<path d="M62 46 H128 V60 Q128 66 122 66 H68 Q62 66 62 60 Z" fill="${c}" ${O(3)}></path>
<path d="M67 55 H123" stroke="${CREAM}" stroke-width="3.5" stroke-linecap="round"></path>
<path d="M66 46 V22" fill="none" ${O(3.5)}></path>
<path d="M60 14 H130 Q134 14 134 18 V22 H56 V18 Q56 14 60 14 Z" fill="${YEL}" ${O(3)}></path><path d="M57 18.5 H133" stroke="${RED}" stroke-width="2.5"></path>
${spoked(90, 71, 14)}
<path d="M30 41 L22 71 M31 45 H72 M32 49 L56 71 M72 41 L56 71 M56 71 H90 M72 45 L90 71" fill="none" stroke="${INK}" stroke-width="7.5" stroke-linecap="round" stroke-linejoin="round"></path>
<path d="M30 41 L22 71 M31 45 H72 M32 49 L56 71 M72 41 L56 71 M56 71 H90 M72 45 L90 71" fill="none" stroke="${YEL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"></path>
<path d="M63 38 H81" stroke="${INK}" stroke-width="7" stroke-linecap="round"></path>
<path d="M30 41 L28 33 H39" fill="none" ${O(4.5)}></path>
<path d="M56 71 L49 80 M44 80 H54" fill="none" ${O(3.5)}></path><circle cx="56" cy="71" r="4.5" fill="${CHROME}" ${O(2)}></circle>
${spoked(22, 71, 14)}`,
  bus: (c) => `
<path d="M10 22 Q10 14 18 14 H130 Q134 14 134 18 V64 H8 V30 Q8 25 10 22 Z" fill="${c}"></path>
<path d="M36 21 H128 V38 H36 Z" fill="${INK}"></path><path d="M55 21 V38 M74 21 V38 M93 21 V38 M112 21 V38" stroke="${c}" stroke-width="3.5"></path>
<path d="M8 45 H134 V50 H8 Z" fill="${CREAM}"></path><path d="M8 50 H134 V54 H8 Z" fill="${YEL}"></path>
<path d="M13 21 H30 V40 H10 V26 Q10 21 13 21 Z" fill="${GLASS}" ${O(2)}></path>
<path d="M36 41 H47 V63 H36 Z" fill="${GLASS}" ${O(2)}></path>
<path d="M10 22 Q10 14 18 14 H130 Q134 14 134 18 V64 H8 V30 Q8 25 10 22 Z" fill="none" ${O(3)}></path>
<rect x="60" y="6" width="52" height="8" rx="2" fill="${YEL}" ${O(2.5)}></rect><path d="M66 10 H106" stroke="${RED}" stroke-width="2.5"></path>
<circle cx="14" cy="57" r="3.6" fill="#ffe27a" ${O(1.5)}></circle><rect x="3" y="61" width="16" height="5" rx="2" fill="${CHROME}" ${O(2)}></rect>
<path d="M18 64 A13 13 0 0 1 44 64 M98 64 A13 13 0 0 1 124 64" fill="none" ${O(3)}></path>
${wheel(31, 67)}${wheel(111, 67)}`,
  taxi: (c) => `
<rect x="57" y="7" width="26" height="10" rx="2.5" fill="${YEL}" ${O(2.5)}></rect><path d="M62 12 H78" stroke="${INK}" stroke-width="2.5"></path>
<path d="M36 38 L52 18 H96 L116 38 Z" fill="${c}" ${O(3)}></path>
<path d="M44 36 L55 22 H72 V36 Z M77 22 H94 L106 36 H77 Z" fill="${GLASS}" ${O(2)}></path>
<path d="M8 52 Q8 40 20 38 H124 Q134 40 134 52 V60 Q134 65 129 65 H13 Q8 65 8 60 Z" fill="${c}" ${O(3)}></path>
<path d="M10 51 H132" stroke="${CREAM}" stroke-width="3.5"></path><path d="M75 39 V63" stroke="${INK}" stroke-width="2"></path>
<circle cx="15" cy="46" r="3.6" fill="#ffe27a" ${O(1.5)}></circle><rect x="2" y="58" width="12" height="5" rx="2" fill="${CHROME}" ${O(2)}></rect>
<path d="M20 65 A13 13 0 0 1 46 65 M96 65 A13 13 0 0 1 122 65" fill="none" ${O(3)}></path>
${wheel(33, 68, 12)}${wheel(109, 68, 12)}`,
  habal: (c) => `
<path d="M48 42 H134 V48 H48 Z" fill="#c9954d" ${O(2.5)}></path><path d="M64 42 V48 M84 42 V48 M104 42 V48 M124 42 V48" stroke="${INK}" stroke-width="1.5"></path>
<path d="M118 48 V34 H132 V48" fill="none" ${O(2.5)}></path>
<path d="M44 50 Q40 38 52 36 H70 Q78 36 78 44 V54 H50 Z" fill="${c}" ${O(3)}></path>
<path d="M78 54 H100 L110 70" fill="none" ${O(3.5)}></path>
<path d="M60 56 H84 V64 H62 Z" fill="#8a8f94" ${O(2.5)}></path>
<path d="M24 72 L40 30 M34 28 H48" fill="none" ${O(4.5)}></path><circle cx="36" cy="40" r="4.8" fill="#ffe27a" ${O(1.8)}></circle>
<path d="M26 56 Q30 46 40 48" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"></path><path d="M26 56 Q30 46 40 48" fill="none" stroke="${c}" stroke-width="3.5" stroke-linecap="round"></path>
${spoked(24, 72, 14)}${spoked(110, 72, 14)}`,
};

const star = (cx: number, cy: number, r: number, fill: string, sw = 0): string => { let p = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; p += `${i ? "L" : "M"}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)} `; } return `<path d="${p}Z" fill="${fill}" ${sw ? O(sw) : ""}></path>`; };
// Corner icons: viewBox 0 0 60 50. Square icons: viewBox 0 0 36 30.
export const iconArt: Record<string, { vb: string; art: string }> = {
  km0: { vb: "0 0 60 50", art: `<path d="M5 46 H55" fill="none" ${O(2.5)}></path><path d="M8 46 l3 -6 l3 6 M46 46 l3 -6 l3 6" fill="none" stroke="#2f7d46" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"></path>
<path d="M17 46 V17 Q17 4 30 4 Q43 4 43 17 V46 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M17 19 V17 Q17 4 30 4 Q43 4 43 17 V19 Z" fill="${RED}" ${O(2.5)}></path>
<text x="30" y="30" text-anchor="middle" font-family="Anton, sans-serif" font-size="11" fill="${INK}">KM</text><text x="30" y="44" text-anchor="middle" font-family="Bowlby One, sans-serif" font-size="14" fill="${BLUE}">0</text>` },
  presinto: { vb: "0 0 60 50", art: `<path d="M26 8 V3 H34 V8" fill="${RED}" ${O(2)}></path>
<path d="M8 46 V21 H52 V46 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M4 21 L30 7 L56 21 Z" fill="${BLUE}" ${O(2.5)}></path>${star(30, 15.5, 4.5, YEL)}
<rect x="12" y="27" width="16" height="13" fill="${INK}"></rect><path d="M16 27 V40 M20 27 V40 M24 27 V40" stroke="${CREAM}" stroke-width="1.8"></path>
<path d="M35 46 V29 H47 V46" fill="#8a5a2b" ${O(2)}></path><circle cx="44" cy="38" r="1.2" fill="${YEL}"></circle><path d="M4 46 H56" fill="none" ${O(2.5)}></path>` },
  luneta: { vb: "0 0 60 50", art: `<path d="M8 46 V34 M52 46 V34" fill="none" ${O(2.5)}></path><circle cx="8" cy="30" r="7" fill="#2f7d46" ${O(2)}></circle><circle cx="52" cy="30" r="7" fill="#2f7d46" ${O(2)}></circle>
<path d="M26 37 L28.2 9 H31.8 L34 37 Z" fill="${CREAM}" ${O(2.5)}></path>${star(30, 5.5, 4.5, YEL, 1.5)}
<path d="M26 37 V31 Q26 28 28 28 H32 Q34 28 34 31 V37 Z" fill="#4a4338"></path><circle cx="30" cy="25.5" r="2.6" fill="#4a4338"></circle>
<path d="M14 46 V42 H19 V37 H41 V42 H46 V46 Z" fill="#cfd6da" ${O(2.5)}></path><path d="M3 46 H57" fill="none" ${O(2.5)}></path>` },
  huli: { vb: "0 0 60 50", art: `<path d="M30 3 V10 M19 5 L22 11 M41 5 L38 11" fill="none" stroke="${YEL}" stroke-width="3" stroke-linecap="round"></path>
<circle cx="17" cy="33" r="11" fill="none" stroke="${INK}" stroke-width="9"></circle><circle cx="43" cy="33" r="11" fill="none" stroke="${INK}" stroke-width="9"></circle>
<circle cx="17" cy="33" r="11" fill="none" stroke="${CHROME}" stroke-width="4.5"></circle><circle cx="43" cy="33" r="11" fill="none" stroke="${CHROME}" stroke-width="4.5"></circle>
<rect x="11" y="18" width="12" height="8" rx="1.5" fill="${CHROME}" ${O(2)}></rect><rect x="37" y="18" width="12" height="8" rx="1.5" fill="${CHROME}" ${O(2)}></rect>
<path d="M23 21 Q30 14 37 21" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"></path><path d="M23 21 Q30 14 37 21" fill="none" stroke="${CHROME}" stroke-width="2" stroke-dasharray="3 2.5"></path>` },
  train: { vb: "0 0 36 30", art: `<path d="M10 25 L6 29 M26 25 L30 29 M4 29 H32" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linecap="round"></path><path d="M13 4 L18 0.8 L23 4" fill="none" stroke="${CREAM}" stroke-width="2" stroke-linejoin="round"></path>
<path d="M7 9 Q7 4 12 4 H24 Q29 4 29 9 V21 Q29 25 25 25 H11 Q7 25 7 21 Z" fill="${CREAM}" ${O(2)}></path><path d="M10 8 H26 V15 H10 Z" fill="#5fb3d9" ${O(1.5)}></path><path d="M18 8 V15" stroke="${INK}" stroke-width="1.5"></path>
<path d="M8 18 H28" stroke="${YEL}" stroke-width="2.5"></path><circle cx="11.5" cy="21.5" r="1.7" fill="${RED}"></circle><circle cx="24.5" cy="21.5" r="1.7" fill="${RED}"></circle>` },
  kuryente: { vb: "0 0 36 30", art: `<path d="M9 6 Q3 12 0 9 M27 6 Q33 12 36 9 M11 11 Q5 16 0 14 M25 11 Q31 16 36 14" fill="none" stroke="${INK}" stroke-width="1.4"></path>
<path d="M18 29 V2 M9 6 H27 M11 11 H25" fill="none" ${O(2.8)}></path><rect x="20" y="14" width="7" height="9" rx="2" fill="#8a8f94" ${O(1.5)}></rect>
<path d="M10 13 L4 22 H8.5 L6.5 29 L14 19.5 H9.5 L12 13 Z" fill="${YEL}" ${O(1.6)}></path>` },
  tubig: { vb: "0 0 36 30", art: `<path d="M13 9 V3 M8 3 H18" fill="none" ${O(3)}></path><path d="M3 8 H19 Q28 8 28 16 V19 H22 V17 Q22 14 19 14 H3 Z" fill="#aab2b8" ${O(2)}></path><path d="M3 6.5 V15.5" fill="none" ${O(3)}></path>
<path d="M25 20.5 Q29.5 25.5 29.5 27 A4.5 4.5 0 0 1 20.5 27 Q20.5 25.5 25 20.5 Z" fill="#5fb3d9" ${O(1.6)}></path>` },
  clearance: { vb: "0 0 36 30", art: `<path d="M8 2 H23 L29 8 V28 H8 Z" fill="${CREAM}" ${O(2)}></path><path d="M23 2 V8 H29" fill="none" ${O(1.6)}></path>
<path d="M12 10 H20 M12 14 H25 M12 18 H18" stroke="${INK}" stroke-width="1.6" stroke-linecap="round"></path><circle cx="22" cy="21.5" r="4.6" fill="none" stroke="${RED}" stroke-width="2"></circle><path d="M19.8 21.5 L21.5 23.3 L24.4 19.8" fill="none" stroke="${RED}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"></path>` },
  traffic: { vb: "0 0 36 30", art: `<path d="M18 24 V30" stroke="${CREAM}" stroke-width="3"></path><rect x="11.5" y="1" width="13" height="24" rx="3.5" fill="${INK}" stroke="${CREAM}" stroke-width="1.6"></rect>
<circle cx="18" cy="6.5" r="3" fill="#ff5a4d"></circle><circle cx="18" cy="13" r="3" fill="${YEL}"></circle><circle cx="18" cy="19.5" r="3" fill="#4cc26a"></circle>
<path d="M4 8 L8 10 M4 15 H8 M32 8 L28 10 M32 15 H28" stroke="${YEL}" stroke-width="2" stroke-linecap="round"></path>` },
  tsismis: { vb: "0 0 36 30", art: `<path d="M17 9 H34 V22 H30 L31 27.5 L24.5 22 H17 Z" fill="${YEL}" ${O(2)}></path><text x="27.5" y="19.5" text-anchor="middle" font-family="Bowlby One, sans-serif" font-size="9" fill="${RED}">?!</text>
<path d="M2 2 H22 V15 H12 L6 20.5 L7 15 H2 Z" fill="${CREAM}" ${O(2)}></path><circle cx="7.5" cy="8.5" r="1.6" fill="${INK}"></circle><circle cx="12" cy="8.5" r="1.6" fill="${INK}"></circle><circle cx="16.5" cy="8.5" r="1.6" fill="${INK}"></circle>` },
  suerte: { vb: "0 0 36 30", art: `<path d="M18 15 Q20 24 27 28" fill="none" ${O(2.5)}></path>
${[[12.5, 9.5], [23.5, 9.5], [12.5, 20], [23.5, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="7.4" fill="${INK}"></circle>`).join("")}
${[[12.5, 9.5], [23.5, 9.5], [12.5, 20], [23.5, 20]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.6" fill="#2f9d57"></circle>`).join("")}<circle cx="18" cy="14.8" r="4" fill="#2f9d57"></circle>
<path d="M14 11 L22 18.5 M22 11 L14 18.5" stroke="#1f6f3d" stroke-width="1.5" stroke-linecap="round"></path>` },
};

/** Plain round marker for a token id that has no drawing. */
export const fallbackToken = (c: string): string => `<circle cx="70" cy="48" r="30" fill="${c}" ${O(4)}></circle><circle cx="70" cy="48" r="12" fill="${CREAM}" ${O(2)}></circle>`;

const crenels = (x0: number, x1: number, top: number, h: number, w: number): string => {
  let d = `M${x0} 46 V${top + h}`;
  for (let x = x0, up = true; x < x1; x += w, up = !up) d += up ? ` V${top} H${Math.min(x + w, x1)} V${top + h}` : ` H${Math.min(x + w, x1)}`;
  return `${d} V46 Z`;
};
const ground = `<path d="M3 46 H57" fill="none" ${O(2.5)}></path>`;
const GREEN = "#2f7d46", WOOD = "#8a5a2b", STONE = "#cfc2a4", SKY = "#5fb3d9";

/** District landmarks: viewBox 0 0 60 50, ground at y 46. Simple drawings made for this game. */
export const landmarkArt: Record<string, { label: string; art: string }> = {
  tondo: { label: "Cargo ship under a harbour crane", art: `<rect x="1" y="36" width="46" height="11" fill="${SKY}" ${O(2)}></rect><path d="M6 41 q3 -2 6 0 M26 44 q3 -2 6 0" fill="none" stroke="${CREAM}" stroke-width="1.6"></path>
<rect x="46" y="32" width="13" height="15" fill="${STONE}" ${O(2)}></rect><path d="M52 32 V6 M52 8 H24 M52 8 L58 14 M28 8 V18" fill="none" ${O(2.5)}></path><path d="M52 14 L46 8 M52 20 L58 14" fill="none" stroke="${INK}" stroke-width="1.4"></path><rect x="24.5" y="18" width="7" height="4" fill="${YEL}" ${O(1.4)}></rect>
<rect x="9" y="25" width="9" height="7" fill="${BLUE}" ${O(1.6)}></rect><rect x="18" y="25" width="9" height="7" fill="${YEL}" ${O(1.6)}></rect><rect x="27" y="25" width="9" height="7" fill="${GREEN}" ${O(1.6)}></rect><rect x="13" y="18" width="9" height="7" fill="${RED}" ${O(1.6)}></rect>
<path d="M4 32 H44 L39 41 H9 Z" fill="${RED}" ${O(2)}></path><path d="M7 36 H41" stroke="${CREAM}" stroke-width="1.6"></path>` },
  paco: { label: "Round walled garden with a chapel", art: `${ground}<path d="M22 30 Q30 12 38 30 Z" fill="${STONE}" ${O(2.5)}></path><path d="M30 13 V6 M27 8.5 H33" fill="none" ${O(2)}></path>
<circle cx="9" cy="28" r="6" fill="${GREEN}" ${O(2)}></circle><circle cx="51" cy="28" r="6" fill="${GREEN}" ${O(2)}></circle>
<path d="M3 46 V36 Q30 26 57 36 V46 Z" fill="${STONE}" ${O(2.5)}></path><path d="M24 46 V37 Q30 31 36 37 V46 Z" fill="${INK}"></path>
<path d="M8 40 H14 M44 40 H52 M10 44 H18 M42 44 H48" stroke="${INK}" stroke-width="1.2"></path>` },
  pandacan: { label: "Quill and open book, for the poet who lived here", art: `<rect x="9" y="27" width="11" height="10" rx="2" fill="${BLUE}" ${O(2)}></rect><rect x="11.5" y="23.5" width="6" height="3.5" fill="${INK}"></rect>
<path d="M4 40 Q17 34 30 40 Q43 34 56 40 V46 Q43 40 30 46 Q17 40 4 46 Z" fill="${CREAM}" ${O(2)}></path><path d="M30 40 V46 M10 41 Q17 38.5 25 41.5 M35 41.5 Q43 38.5 50 41" fill="none" stroke="${INK}" stroke-width="1.2"></path>
<path d="M29 37 Q31 19 50 3 Q52 14 43 21 Q38 29 29 37 Z" fill="${CREAM}" ${O(2)}></path><path d="M29 37 Q38 21 50 3 M40 14 L45 15 M36 20 L42 21.5" fill="none" stroke="${INK}" stroke-width="1.2"></path>` },
  baclaran: { label: "Street stall with shirts for sale under an umbrella", art: `${ground}<path d="M30 10 V46" fill="none" ${O(2.5)}></path><path d="M4 17 Q8 4 30 3 Q52 4 56 17 Z" fill="${YEL}" ${O(2.5)}></path><path d="M17 17 Q20 6 30 3 Q40 6 43 17 Z" fill="${RED}" ${O(1.6)}></path>
<path d="M6 22 H54 M6 22 V46 M54 22 V46" fill="none" ${O(2.2)}></path>
${[[16, BLUE], [30, CREAM], [44, GREEN]].map(([x, c]) => `<path d="M${x} 22 v2" stroke="${INK}" stroke-width="1.6"></path><path d="M${Number(x) - 2.5} 24 L${Number(x) - 7} 27 L${Number(x) - 5} 31 L${Number(x) - 4} 30 V37 H${Number(x) + 4} V30 L${Number(x) + 5} 31 L${Number(x) + 7} 27 L${Number(x) + 2.5} 24 Q${x} 26.5 ${Number(x) - 2.5} 24 Z" fill="${c}" ${O(1.6)}></path>`).join("")}
<path d="M11 40 H49 L46 46 H14 Z" fill="${WOOD}" ${O(2)}></path>` },
  sampaloc: { label: "Books and a graduation cap", art: `${ground}<rect x="9" y="38" width="42" height="8" rx="1" fill="${BLUE}" ${O(2)}></rect><rect x="13" y="30" width="36" height="8" rx="1" fill="${RED}" ${O(2)}></rect><rect x="10" y="22" width="38" height="8" rx="1" fill="${YEL}" ${O(2)}></rect>
<path d="M45 41 H48 M44 33 H46 M44 25 H45" stroke="${CREAM}" stroke-width="1.6"></path>
<path d="M20 13 V18 Q30 22 40 18 V13" fill="${INK}"></path><path d="M30 3 L51 10 L30 17 L9 10 Z" fill="${INK}"></path><path d="M47 11 V19" stroke="${YEL}" stroke-width="2"></path><circle cx="47" cy="20" r="2" fill="${YEL}"></circle>` },
  "santa-mesa": { label: "Railway crossing sign", art: `<path d="M2 46 H58" fill="none" ${O(2.5)}></path><path d="M6 43 V46 M16 43 V46 M26 43 V46 M36 43 V46 M46 43 V46 M56 43 V46" stroke="${INK}" stroke-width="2"></path>
<path d="M30 46 V10" fill="none" ${O(3.5)}></path><path d="M18 31 H42" fill="none" ${O(3)}></path><circle cx="20" cy="31" r="4.2" fill="${RED}" ${O(1.8)}></circle><circle cx="40" cy="31" r="4.2" fill="${RED}" ${O(1.8)}></circle>
<path d="M13 5 L47 21 M47 5 L13 21" stroke="${INK}" stroke-width="8.5"></path><path d="M13 5 L47 21 M47 5 L13 21" stroke="${CREAM}" stroke-width="5"></path>` },
  quiapo: { label: "Church with a bell tower", art: `${ground}<path d="M12 46 V22 H46 V46 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M10 22 L28 12 L46 22 Z" fill="${STONE}" ${O(2.5)}></path><path d="M28 12 V5 M25 7.5 H31" fill="none" ${O(2)}></path>
<circle cx="28" cy="18" r="2.4" fill="${GLASS}" ${O(1.2)}></circle><path d="M23 46 V34 Q28 28 33 34 V46 Z" fill="${WOOD}" ${O(2)}></path><path d="M16 27 H20 V32 H16 Z M36 27 H40 V32 H36 Z" fill="${GLASS}" ${O(1.4)}></path>
<rect x="46" y="15" width="10" height="31" fill="${CREAM}" ${O(2.5)}></rect><path d="M44.5 15 L51 6 L57.5 15 Z" fill="${RED}" ${O(2)}></path><path d="M49 20 H53 V26 H49 Z" fill="${INK}"></path>` },
  binondo: { label: "Arch with a curved roof", art: `${ground}<rect x="10" y="20" width="6" height="26" fill="${RED}" ${O(2)}></rect><rect x="44" y="20" width="6" height="26" fill="${RED}" ${O(2)}></rect>
<rect x="6" y="15" width="48" height="6" fill="${RED}" ${O(2)}></rect><path d="M2 15 Q30 9 58 15 L54 8 Q30 3 6 8 Z" fill="${YEL}" ${O(2)}></path>
<rect x="22" y="22" width="16" height="7" fill="${YEL}" ${O(1.8)}></rect><path d="M25 25.5 H35" stroke="${RED}" stroke-width="1.6"></path>
<path d="M22 29 V32 M38 29 V32" stroke="${INK}" stroke-width="1.2"></path><ellipse cx="22" cy="35" rx="3" ry="3.6" fill="${RED}" ${O(1.4)}></ellipse><ellipse cx="38" cy="35" rx="3" ry="3.6" fill="${RED}" ${O(1.4)}></ellipse>` },
  intramuros: { label: "Old stone wall and gate", art: `${ground}<path d="${crenels(4, 56, 16, 6, 6)}" fill="#b9a37a" ${O(2.5)}></path><path d="M23 46 V32 Q30 24 37 32 V46 Z" fill="${INK}"></path>
<path d="M8 28 H16 M44 30 H52 M10 38 H17 M43 40 H50" stroke="${INK}" stroke-width="1.3"></path><path d="M30 16 V5" fill="none" ${O(2)}></path><path d="M30 5 H40 L37 8 L40 11 H30 Z" fill="${RED}" ${O(1.4)}></path>` },
  ermita: { label: "Museum with columns", art: `${ground}<rect x="8" y="41" width="44" height="5" fill="${CREAM}" ${O(2)}></rect><rect x="11" y="37" width="38" height="4" fill="${CREAM}" ${O(1.8)}></rect>
${[15, 22.5, 30, 37.5, 45].map((x) => `<rect x="${x - 2}" y="21" width="4" height="16" fill="${CREAM}" ${O(1.6)}></rect>`).join("")}
<rect x="10" y="17" width="40" height="4" fill="${CREAM}" ${O(2)}></rect><path d="M8 17 L30 7 L52 17 Z" fill="${CREAM}" ${O(2.5)}></path><circle cx="30" cy="13" r="1.8" fill="${INK}"></circle>` },
  malate: { label: "Sunset over the bay with a palm tree", art: `<circle cx="34" cy="34" r="12" fill="#f29a30" ${O(2)}></circle><rect x="1" y="34" width="58" height="13" fill="${SKY}" ${O(2)}></rect>
<path d="M26 38 H42 M29 42 H39" stroke="#f9d27a" stroke-width="2" stroke-linecap="round"></path>
<path d="M12 47 Q9 32 16 16" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"></path><path d="M12 47 Q9 32 16 16" fill="none" stroke="${WOOD}" stroke-width="2.5" stroke-linecap="round"></path>
<path d="M16 16 Q8 10 2 16 M16 16 Q12 6 6 4 M16 16 Q22 6 28 8 M16 16 Q26 12 30 20" fill="none" stroke="${GREEN}" stroke-width="3.5" stroke-linecap="round"></path>` },
  pasay: { label: "Airplane taking off", art: `<path d="M8 40 q4 -4 8 0 h6 q4 -4 8 0" fill="none" stroke="${INK}" stroke-width="1.4"></path>
<path d="M4 32 Q4 25 12 25 H44 L53 13 H57 L55 27 Q55 32 50 32 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M47 16 L53 16" stroke="${RED}" stroke-width="3"></path>
<path d="M20 30 L34 42 H41 L33 30 Z" fill="${BLUE}" ${O(2)}></path>
${[14, 19, 24, 29, 34, 39].map((x) => `<circle cx="${x}" cy="27.5" r="1.3" fill="${INK}"></circle>`).join("")}<path d="M6 27 H10" stroke="${INK}" stroke-width="2"></path>` },
  cubao: { label: "Domed arena", art: `${ground}<path d="M6 38 Q30 4 54 38 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M16 38 Q20 20 30 14 M44 38 Q40 20 30 14 M30 14 V38" fill="none" stroke="${INK}" stroke-width="1.4"></path>
<rect x="4" y="37" width="52" height="9" fill="${RED}" ${O(2.5)}></rect>${[11, 21, 35, 45].map((x) => `<rect x="${x}" y="40" width="4" height="6" fill="${INK}"></rect>`).join("")}` },
  eastwood: { label: "Office towers lit at night", art: `${ground}<rect x="8" y="10" width="14" height="36" fill="${BLUE}" ${O(2)}></rect><rect x="24" y="19" width="12" height="27" fill="#2b5cb8" ${O(2)}></rect><rect x="38" y="5" width="14" height="41" fill="${BLUE}" ${O(2)}></rect>
${[[11, 14], [16, 20], [11, 28], [16, 36], [27, 24], [31, 32], [27, 39], [41, 10], [46, 18], [41, 26], [46, 33], [41, 40]].map(([x, y]) => `<rect x="${x}" y="${y}" width="3" height="3" fill="${YEL}"></rect>`).join("")}` },
  kapitolyo: { label: "Bowl of noodles", art: `<path d="M18 20 q-3 -4 0 -8 q3 -4 0 -8 M26 20 q-3 -4 0 -8" fill="none" stroke="${INK}" stroke-width="1.5" stroke-linecap="round"></path>
<path d="M34 3 L44 27 M41 2 L49 26" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"></path><path d="M34 3 L44 27 M41 2 L49 26" stroke="#c9954d" stroke-width="2" stroke-linecap="round"></path>
<path d="M7 27 H53 Q51 44 30 46 Q9 44 7 27 Z" fill="${RED}" ${O(2.5)}></path><path d="M10 27 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q4 -4 8 0 q3 -3 6 0" fill="none" stroke="${YEL}" stroke-width="2.5"></path>
<circle cx="20" cy="35" r="1.6" fill="${CREAM}"></circle><circle cx="30" cy="38" r="1.6" fill="${CREAM}"></circle><circle cx="40" cy="35" r="1.6" fill="${CREAM}"></circle>` },
  ortigas: { label: "Shrine statue among office towers", art: `<rect x="2" y="12" width="9" height="34" fill="${CREAM}" ${O(2)}></rect><rect x="49" y="7" width="9" height="39" fill="${CREAM}" ${O(2)}></rect><path d="M4.5 18 H8.5 M4.5 24 H8.5 M4.5 30 H8.5 M51.5 14 H55.5 M51.5 20 H55.5 M51.5 26 H55.5" stroke="${INK}" stroke-width="1.4"></path>
${ground}<path d="M10 46 V40 H15 V34 H20 V29 H40 V34 H45 V40 H50 V46 Z" fill="${STONE}" ${O(2)}></path>
<path d="M30 3.5 A5.5 5.5 0 0 1 30 14.5" fill="none" stroke="${YEL}" stroke-width="2"></path><path d="M30 3.5 A5.5 5.5 0 0 0 30 14.5" fill="none" stroke="${YEL}" stroke-width="2"></path>
<path d="M27 14 L19 19 M33 14 L41 19" fill="none" ${O(2.5)}></path><path d="M24 29 L27 13 H33 L36 29 Z" fill="#4f86c6" ${O(2)}></path><circle cx="30" cy="9" r="3.4" fill="${CREAM}" ${O(1.8)}></circle>` },
  rockwell: { label: "Old power plant with chimneys", art: `${ground}<rect x="12" y="7" width="6" height="22" fill="#b5543c" ${O(2)}></rect><rect x="21" y="11" width="6" height="18" fill="#b5543c" ${O(2)}></rect><path d="M12 12 H18 M21 16 H27" stroke="${CREAM}" stroke-width="2"></path>
<rect x="5" y="28" width="30" height="18" fill="#b5543c" ${O(2.5)}></rect>${[10, 18, 26].map((x) => `<path d="M${x} 46 V37 Q${x + 2.5} 33 ${x + 5} 37 V46 Z" fill="${INK}"></path>`).join("")}
<rect x="39" y="10" width="15" height="36" fill="${GLASS}" ${O(2)}></rect><path d="M39 18 H54 M39 26 H54 M39 34 H54 M46.5 10 V46" stroke="${INK}" stroke-width="1.2"></path>` },
  greenhills: { label: "Shopping bag with a pearl necklace", art: `<path d="M22 19 Q22 7 30 7 Q38 7 38 19" fill="none" ${O(2.5)}></path><path d="M11 18 H49 L53 46 H7 Z" fill="${CREAM}" ${O(2.5)}></path><path d="M10 26 H50" stroke="${RED}" stroke-width="4"></path>
${Array.from({ length: 11 }, (_, i) => { const a = Math.PI * (0.15 + (0.7 * i) / 10); return `<circle cx="${(30 - Math.cos(a) * 15).toFixed(1)}" cy="${(28 + Math.sin(a) * 12).toFixed(1)}" r="2.3" fill="#ffffff" ${O(1)}></circle>`; }).join("")}` },
  alabang: { label: "House behind a gate", art: `${ground}<rect x="14" y="27" width="32" height="19" fill="${CREAM}" ${O(2.5)}></rect><path d="M10 28 L30 11 L50 28 Z" fill="${RED}" ${O(2.5)}></path>
<rect x="26" y="33" width="8" height="13" fill="${WOOD}" ${O(1.8)}></rect><rect x="17" y="31" width="6" height="6" fill="${GLASS}" ${O(1.5)}></rect><rect x="37" y="31" width="6" height="6" fill="${GLASS}" ${O(1.5)}></rect>
<path d="M3 39 H57 ${Array.from({ length: 14 }, (_, i) => `M${5 + i * 4} 46 V37`).join(" ")}" fill="none" stroke="${INK}" stroke-width="1.6"></path>` },
  salcedo: { label: "Weekend market tent under the office towers", art: `<rect x="5" y="6" width="11" height="40" fill="${SKY}" ${O(2)}></rect><rect x="44" y="2" width="11" height="44" fill="${SKY}" ${O(2)}></rect><path d="M8 12 H13 M8 18 H13 M47 8 H52 M47 14 H52" stroke="${INK}" stroke-width="1.4"></path>
${ground}<path d="M11 27 V46 M49 27 V46" fill="none" ${O(2.5)}></path>
<path d="M7 27 L17 15 H43 L53 27 Z" fill="${CREAM}" ${O(2)}></path><path d="M22 15 L19 27 M30 15 V27 M38 15 L41 27" stroke="${RED}" stroke-width="3"></path><path d="M7 27 L17 15 H43 L53 27 Z" fill="none" ${O(2)}></path>
<path d="M7 27 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0 q2.5 4 5 0" fill="${RED}" ${O(1.6)}></path>
<rect x="15" y="37" width="30" height="5" fill="#8a5a2b" ${O(1.8)}></rect><circle cx="20" cy="34.5" r="2.6" fill="#f29a30" ${O(1.4)}></circle><circle cx="26" cy="34.5" r="2.6" fill="${GREEN}" ${O(1.4)}></circle><circle cx="32" cy="34.5" r="2.6" fill="${RED}" ${O(1.4)}></circle><circle cx="38" cy="34.5" r="2.6" fill="${YEL}" ${O(1.4)}></circle>` },
  bgc: { label: "Modern towers and a bicycle on the lawn", art: `<rect x="1" y="40" width="58" height="7" fill="${GREEN}" ${O(2)}></rect><rect x="12" y="16" width="12" height="24" fill="${CREAM}" ${O(2)}></rect><path d="M15 22 H21 M15 28 H21 M15 34 H21" stroke="${INK}" stroke-width="1.5"></path>
<path d="M28 40 V12 L44 5 V40 Z" fill="${GLASS}" ${O(2.5)}></path><path d="M28 20 L44 14 M28 28 L44 23 M28 35 L44 31" stroke="${INK}" stroke-width="1.2"></path>
<circle cx="42" cy="42" r="4" fill="none" stroke="${INK}" stroke-width="1.8"></circle><circle cx="54" cy="42" r="4" fill="none" stroke="${INK}" stroke-width="1.8"></circle><path d="M42 42 L46 36 H52 L54 42 M46 36 L48 42 H42 M51 33 H54" fill="none" stroke="${RED}" stroke-width="1.8" stroke-linejoin="round"></path>` },
  forbes: { label: "Mansion with tall trees", art: `${ground}<ellipse cx="7" cy="26" rx="5" ry="16" fill="${GREEN}" ${O(2)}></ellipse><ellipse cx="53" cy="26" rx="5" ry="16" fill="${GREEN}" ${O(2)}></ellipse>
<rect x="15" y="24" width="30" height="22" fill="${CREAM}" ${O(2.5)}></rect><path d="M12 24 L30 13 L48 24 Z" fill="${WOOD}" ${O(2.5)}></path>
<path d="M21 46 V30 M27 46 V30 M33 46 V30 M39 46 V30" stroke="${INK}" stroke-width="1.6"></path><rect x="27" y="36" width="6" height="10" fill="${WOOD}" ${O(1.4)}></rect><rect x="18" y="26" width="5" height="3" fill="${GLASS}"></rect><rect x="37" y="26" width="5" height="3" fill="${GLASS}"></rect>` },
};

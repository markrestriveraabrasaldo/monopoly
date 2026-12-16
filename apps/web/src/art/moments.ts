/* Drawings for the big moments (winner, bankruptcy, trade, payments), made for this game in the
 * same style as the vehicles: a thick ink outline and the signboard colours. Never emoji. */
import { P } from "./palette";

const INK = P.ink;
const O = (w: number = 3): string => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const wheel = (x: number, y: number, r: number = 11): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"></circle><circle cx="${x}" cy="${y}" r="${(r * 0.42).toFixed(1)}" fill="#cfd3d6"></circle>`;

export interface Drawing {
  vb: string;
  art: string;
  label: string;
}

const GOLD = "#e3ad1f", GOLD_LIGHT = "#ffe08a";
const KEY = `<circle cx="0" cy="-15" r="4.6"></circle><circle cx="-6" cy="-7.5" r="4.6"></circle><circle cx="6" cy="-7.5" r="4.6"></circle><path d="M0 -4V24M0 17H7.5M0 23.5H7.5"></path>`;

/** The release card's logo: a gold key on a round green and gold seal. */
export const releaseKey: Drawing = {
  vb: "0 0 72 72",
  label: "Release card",
  art: `<circle cx="36" cy="36" r="33" fill="${GOLD}" ${O(2.6)}></circle><circle cx="36" cy="36" r="27.5" fill="${P.tealDark}" ${O(1.8)}></circle><circle cx="36" cy="36" r="30.3" fill="none" stroke="${GOLD_LIGHT}" stroke-width="1.6" stroke-dasharray=".1 4.76" stroke-linecap="round"></circle><g transform="translate(37 34) rotate(38) scale(.88)" fill="none" stroke-linejoin="round" stroke-linecap="round"><g stroke="${INK}" stroke-width="8.4">${KEY}</g><g stroke="${GOLD}" stroke-width="4">${KEY}</g><path d="M-3.6 1H3.6" stroke="${INK}" stroke-width="6.5"></path><path d="M-3.6 1H3.6" stroke="${GOLD_LIGHT}" stroke-width="2.6"></path><path d="M-1 5V22" stroke="${GOLD_LIGHT}" stroke-width="1.2"></path></g>`,
};

/** The winner's crown: gold, cream tips, red, blue and green jewels. */
export const crown: Drawing = {
  vb: "0 0 64 46",
  label: "Crown",
  art: `<path d="M6 16 L18 28 L32 6 L46 28 L58 16 L54 38 H10 Z" fill="${P.yellow}" ${O(3.5)}></path><path d="M10 38 H54 V44 H10 Z" fill="#e0a91c" ${O(3.5)}></path><circle cx="6" cy="14" r="4" fill="${P.cream}" ${O(3)}></circle><circle cx="32" cy="5" r="4" fill="${P.cream}" ${O(3)}></circle><circle cx="58" cy="14" r="4" fill="${P.cream}" ${O(3)}></circle><circle cx="21" cy="33" r="3.2" fill="${P.red}" ${O(2)}></circle><path d="M32 28 l4 5 l-4 5 l-4 -5 Z" fill="${P.blue}" ${O(2)}></path><circle cx="43" cy="33" r="3.2" fill="${P.green}" ${O(2)}></circle>`,
};

const MEDAL_FACE = ["#f2c230", "#cfd3d6", "#c98a4b"] as const;
const MEDAL_RIM = ["#d39b12", "#9da4aa", "#9a6230"] as const;

/** A medal for 1st, 2nd or 3rd: red and blue ribbon, gold, silver or bronze disc with the place. */
export function medal(place: 1 | 2 | 3): Drawing {
  const face = MEDAL_FACE[place - 1], rim = MEDAL_RIM[place - 1];
  return {
    vb: "0 0 44 60",
    label: ["Gold medal", "Silver medal", "Bronze medal"][place - 1]!,
    art: `<path d="M8 2 H20 L26 24 H14 Z" fill="${P.red}" ${O(3)}></path><path d="M36 2 H24 L18 24 H30 Z" fill="${P.blue}" ${O(3)}></path><circle cx="22" cy="39" r="17" fill="${rim}" ${O(3.2)}></circle><circle cx="22" cy="39" r="12" fill="${face}" stroke="${INK}" stroke-width="2"></circle><text x="22" y="46" text-anchor="middle" font-family="Bowlby One, Arial Black, sans-serif" font-size="19" fill="${INK}">${place}</text>`,
  };
}

/** A gold peso coin. */
export const coin: Drawing = {
  vb: "0 0 40 40",
  label: "Peso coin",
  art: `<circle cx="20" cy="20" r="17" fill="#e0a91c" ${O(3)}></circle><circle cx="20" cy="20" r="12" fill="${P.yellow}" stroke="#b07d0e" stroke-width="2"></circle><text x="20" y="26.5" text-anchor="middle" font-family="Bowlby One, Arial Black, sans-serif" font-size="16" fill="#8a5f06">₱</text><path d="M10 13 a12 12 0 0 1 8 -5" stroke="#fff3b0" stroke-width="2.5" fill="none" stroke-linecap="round"></path>`,
};

/** A banknote with no amount on it: a trade's cash shows that it moved, never how much. */
export const banknote: Drawing = {
  vb: "0 0 96 48",
  label: "Cash",
  art: `<rect x="2" y="2" width="92" height="44" rx="5" fill="#9fd8b7" ${O(3)}></rect><rect x="8" y="8" width="80" height="32" rx="3" fill="none" stroke="${P.green}" stroke-width="2" stroke-dasharray="4 3"></rect><circle cx="48" cy="24" r="11" fill="${P.cream}" stroke="${INK}" stroke-width="2.5"></circle><text x="48" y="30" text-anchor="middle" font-family="Bowlby One, Arial Black, sans-serif" font-size="15" fill="${P.green}">₱</text><circle cx="18" cy="24" r="4" fill="${P.green}"></circle><circle cx="78" cy="24" r="4" fill="${P.green}"></circle>`,
};

/** The tow truck that hauls a bankrupt player's vehicle away. Faces left, like the vehicles. */
export const towTruck: Drawing = {
  vb: "0 0 170 90",
  label: "Tow truck",
  art: `<path d="M8 62 V44 Q8 40 12 39 L30 36 L38 20 H66 V62 Z" fill="#f08a1c" ${O(3)}></path><path d="M40 24 H62 V38 H34 Z" fill="#9fd3e6" ${O(2)}></path><rect x="44" y="12" width="14" height="7" rx="2" fill="${P.yellow}" ${O(2)}></rect><rect x="46" y="13" width="4" height="5" fill="${P.red}"></rect><path d="M66 46 H150 V62 H66 Z" fill="#555" ${O(3)}></path><path d="M70 46 L120 14 L126 20 L80 46 Z" fill="${P.yellow}" ${O(3)}></path><path d="M122 17 V40" stroke="${INK}" stroke-width="2.5" stroke-dasharray="3 3"></path><path d="M118 40 q4 8 8 0" fill="none" ${O(3)}></path><path d="M70 52 H148" stroke="${P.yellow}" stroke-width="3" stroke-dasharray="8 6"></path><path d="M8 48 H14 V60 H8 Z" fill="#cfd3d6" ${O(2)}></path><circle cx="18" cy="47" r="3.4" fill="#ffe27a" ${O(1.5)}></circle><rect x="2" y="59" width="15" height="5" rx="2" fill="#cfd3d6" ${O(2)}></rect><text x="40" y="56" font-family="Anton, Impact, sans-serif" font-size="11" fill="${INK}">TOW</text><path d="M14 63 A14 14 0 0 1 42 63 M110 63 A14 14 0 0 1 138 63" fill="none" ${O(3)}></path>${wheel(28, 66)}${wheel(124, 66)}`,
};

/** The fiesta colours: flags, confetti and fireworks. */
export const FIESTA = [P.red, P.yellow, P.blue, P.cream, P.green, "#ff7a1a"] as const;

/** A string of fiesta flags across a viewBox `w` wide. `sag` is how far it hangs down in the middle. */
export function bunting({ w = 1000, h = 110, n = 26, sag = 40, top = 8, half = 15, drop = 42, colors = FIESTA.length }: { w?: number; h?: number; n?: number; sag?: number; top?: number; half?: number; drop?: number; colors?: number } = {}): Drawing {
  let flags = "";
  for (let i = 0; i < n; i++) {
    const x = (i + 0.5) * (w / n);
    const t = (x / w) * 2 - 1;
    const y = top + sag * (1 - t * t);
    flags += `<path d="M${(x - half).toFixed(1)} ${y.toFixed(1)} L${(x + half).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + drop).toFixed(1)} Z" fill="${FIESTA[i % colors]}" ${O(2.5)}></path>`;
  }
  return {
    vb: `0 0 ${w} ${h}`,
    label: "Fiesta flags",
    art: `<path d="M0 ${top} Q${w / 2} ${top + sag * 2} ${w} ${top}" fill="none" stroke="${INK}" stroke-width="3"></path>${flags}`,
  };
}

/**
 * Sun rays that fade towards the edge. Drawn with the fade in their colour, because a mask over them is
 * slow on a TV. `n` rays, `alpha` strong in the middle, full up to `solid` of the way out and gone at `end`.
 */
export function rays(n: number, alpha: number, solid: number, end = 1, width = 0.5): Drawing {
  const step = (Math.PI * 2) / n;
  const pt = (a: number) => `${(500 + 500 * Math.sin(a)).toFixed(1)} ${(500 - 500 * Math.cos(a)).toFixed(1)}`;
  let d = "";
  for (let i = 0; i < n; i++) d += `M500 500 L${pt(i * step)} A500 500 0 0 1 ${pt((i + width) * step)} Z `;
  const id = `rays-${n}-${Math.round(alpha * 100)}`;
  return {
    vb: "0 0 1000 1000",
    label: "Sun rays",
    art: `<radialGradient id="${id}" gradientUnits="userSpaceOnUse" cx="500" cy="500" r="500"><stop offset="${solid}" stop-color="${P.yellow}" stop-opacity="${alpha}"></stop><stop offset="${end}" stop-color="${P.yellow}" stop-opacity="0"></stop></radialGradient><path d="${d.trim()}" fill="url(#${id})"></path>`,
  };
}

/** A television that has dozed off: a moon and a small star on its dark screen. */
export const sleepyTv: Drawing = {
  vb: "0 0 72 60",
  label: "Sleeping TV",
  art: `<path d="M24 52 L20 57 M48 52 L52 57" fill="none" ${O(4)}></path><rect x="4" y="5" width="64" height="47" rx="7" fill="${P.red}" ${O(3)}></rect><rect x="11" y="12" width="50" height="33" rx="3" fill="${P.blue}" ${O(2.5)}></rect><path d="M39 17 A12 12 0 1 0 45 35 A10 10 0 0 1 39 17 Z" fill="${P.yellow}" ${O(2)}></path><path d="M51 17 l1.8 3.7 l3.7 1.8 l-3.7 1.8 l-1.8 3.7 l-1.8 -3.7 l-3.7 -1.8 l3.7 -1.8 Z" fill="${P.cream}"></path>`,
};

/** A television showing a small game board. */
export const boardTv: Drawing = {
  vb: "0 0 72 60",
  label: "TV with the game board",
  art: `<path d="M24 52 L20 57 M48 52 L52 57" fill="none" ${O(4)}></path><rect x="4" y="5" width="64" height="47" rx="7" fill="${P.red}" ${O(3)}></rect><rect x="11" y="12" width="50" height="33" rx="3" fill="${P.teal}" ${O(2.5)}></rect><path d="M11 19.5 H61 M11 37.5 H61 M18.5 12 V45 M53.5 12 V45 M27 12 V19.5 M36 12 V19.5 M45 12 V19.5 M27 37.5 V45 M36 37.5 V45 M45 37.5 V45" fill="none" stroke="${P.cream}" stroke-width="1.6"></path><rect x="28" y="12" width="7" height="6.6" fill="${P.yellow}"></rect><rect x="46" y="38.4" width="6.6" height="6" fill="${P.blue}"></rect><circle cx="36" cy="28.5" r="5" fill="${P.yellow}" ${O(2)}></circle>`,
};

/** A phone looking at a join code. */
export const scanPhone: Drawing = {
  vb: "0 0 72 60",
  label: "Phone scanning a code",
  art: `<rect x="19" y="2" width="34" height="56" rx="6" fill="${P.blue}" ${O(3)}></rect><rect x="23.5" y="9" width="25" height="40" rx="2" fill="${P.cream}" ${O(2)}></rect><circle cx="36" cy="53.4" r="1.7" fill="${P.cream}"></circle><path d="M27 18 V14.5 H30.5 M41.5 14.5 H45 V18 M45 40 V43.5 H41.5 M30.5 43.5 H27 V40" fill="none" stroke="${P.red}" stroke-width="2.4"></path><path d="M29.5 21 h5 v5 h-5 Z M37.5 21 h5 v5 h-5 Z M29.5 32 h5 v5 h-5 Z M37.5 29 h2.5 v2.5 h-2.5 Z M40 32 h2.5 v5 h-5 v-2.5 h2.5 Z M29.5 28 h3 v2 h-3 Z" fill="${INK}"></path>`,
};

/** Every moment drawing, for the content checks. */
export const MOMENT_DRAWINGS: readonly Drawing[] = [sleepyTv, boardTv, scanPhone, crown, medal(1), medal(2), medal(3), coin, banknote, towTruck, bunting(), releaseKey];

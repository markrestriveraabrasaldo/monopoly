/* Drawings for the big moments (winner, bankruptcy, trade, payments), made for this game in the
 * same style as the vehicles: a thick ink outline and the signboard colours. Never emoji. */
import { P } from "./palette";

const INK = P.ink;
const O = (w: number = 3): string => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const wheel = (x: number, y: number, r: number = 11): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${INK}"></circle><circle cx="${x}" cy="${y}" r="${(r * 0.42).toFixed(1)}" fill="${P.chrome}"></circle>`;

export interface Drawing {
  vb: string;
  art: string;
  label: string;
}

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
  art: `<path d="M8 62 V44 Q8 40 12 39 L30 36 L38 20 H66 V62 Z" fill="#f08a1c" ${O(3)}></path><path d="M40 24 H62 V38 H34 Z" fill="${P.glass}" ${O(2)}></path><rect x="44" y="12" width="14" height="7" rx="2" fill="${P.yellow}" ${O(2)}></rect><rect x="46" y="13" width="4" height="5" fill="${P.red}"></rect><path d="M66 46 H150 V62 H66 Z" fill="#555" ${O(3)}></path><path d="M70 46 L120 14 L126 20 L80 46 Z" fill="${P.yellow}" ${O(3)}></path><path d="M122 17 V40" stroke="${INK}" stroke-width="2.5" stroke-dasharray="3 3"></path><path d="M118 40 q4 8 8 0" fill="none" ${O(3)}></path><path d="M70 52 H148" stroke="${P.yellow}" stroke-width="3" stroke-dasharray="8 6"></path><path d="M8 48 H14 V60 H8 Z" fill="${P.chrome}" ${O(2)}></path><circle cx="18" cy="47" r="3.4" fill="#ffe27a" ${O(1.5)}></circle><rect x="2" y="59" width="15" height="5" rx="2" fill="${P.chrome}" ${O(2)}></rect><text x="40" y="56" font-family="Anton, Impact, sans-serif" font-size="11" fill="${INK}">TOW</text><path d="M14 63 A14 14 0 0 1 42 63 M110 63 A14 14 0 0 1 138 63" fill="none" ${O(3)}></path>${wheel(28, 66)}${wheel(124, 66)}`,
};

/** A puff of black smoke from a broken-down vehicle. */
export const smokePuff: Drawing = {
  vb: "0 0 40 32",
  label: "Smoke",
  art: `<path d="M8 26 Q2 26 3 19 Q4 12 11 13 Q13 5 21 6 Q29 4 31 12 Q38 12 37 20 Q37 27 30 26 Z" fill="#3a3a3a" ${O(2)}></path>`,
};

/** The cardboard "Sira!" (broken down) sign. */
export const siraSign: Drawing = {
  vb: "0 0 90 44",
  label: "Sira! (broken down)",
  art: `<path d="M4 6 L86 3 L84 40 L6 41 Z" fill="#d9b98a" ${O(3)}></path><path d="M12 10 L22 9 M70 35 L80 34" stroke="#b08a58" stroke-width="2"></path><text x="45" y="31" text-anchor="middle" font-family="Kaushan Script, cursive" font-size="24" fill="${P.red}">Sira!</text>`,
};

const BUNTING = [P.red, P.yellow, P.blue, P.cream, P.green] as const;

/** A string of fiesta bunting, n flags across a 1000-wide viewBox. */
export function bunting(n: number = 24, sag: number = 14): Drawing {
  let flags = "";
  for (let i = 0; i < n; i++) {
    const x = 20 + (i * 960) / (n - 1);
    const t = x / 1000;
    const y = 8 + 4 * sag * t * (1 - t);
    flags += `<path d="M${(x - 15).toFixed(1)} ${y.toFixed(1)} L${(x + 15).toFixed(1)} ${y.toFixed(1)} L${x.toFixed(1)} ${(y + 42).toFixed(1)} Z" fill="${BUNTING[i % BUNTING.length]}" ${O(2.5)}></path>`;
  }
  return {
    vb: "0 0 1000 70",
    label: "Fiesta bunting",
    art: `<path d="M0 8 Q500 ${8 + sag * 2} 1000 8" fill="none" stroke="${INK}" stroke-width="3"></path>${flags}`,
  };
}

/** Every moment drawing, for the content checks. */
export const MOMENT_DRAWINGS: readonly Drawing[] = [crown, medal(1), medal(2), medal(3), coin, banknote, towTruck, smokePuff, siraSign, bunting()];

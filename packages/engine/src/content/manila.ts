import type { Card, ColorSet, GameContent, Square, Token } from "./types";

/**
 * Manila Tycoon Exposed: original board, names, card text and tokens.
 * Places are real Metro Manila neighbourhoods and transit stations; utilities,
 * taxes, decks and corner squares are invented for this game.
 */

const sets: ColorSet[] = [
  { id: "maroon", name: "Maroon", color: "#7a2e2e", buildingCost: 500 },
  { id: "sky", name: "Sky", color: "#5fb3d9", buildingCost: 500 },
  { id: "rose", name: "Rose", color: "#d9628f", buildingCost: 1000 },
  { id: "mango", name: "Mango", color: "#f0a030", buildingCost: 1000 },
  { id: "chili", name: "Chili", color: "#d63a2f", buildingCost: 1500 },
  { id: "gold", name: "Gold", color: "#d9b92b", buildingCost: 1500 },
  { id: "navy", name: "Navy", color: "#24346b", buildingCost: 2000 },
];

const d = (
  index: number,
  name: string,
  set: ColorSet["id"],
  price: number,
  rent: [number, number, number, number, number, number],
): Square => ({ kind: "district", index, name, set, price, mortgageValue: price / 2, rent });

const squares: Square[] = [
  { kind: "start", index: 0, name: "Kilometer Zero" },
  d(1, "Tondo", "maroon", 600, [40, 200, 560, 1520, 2000, 2480]),
  { kind: "card", index: 2, name: "Tsismis", deck: "tsismis" },
  d(3, "Paco", "maroon", 600, [40, 200, 560, 1520, 2000, 2480]),
  d(4, "Pandacan", "maroon", 800, [60, 300, 840, 2280, 3000, 3720]),
  { kind: "tax", index: 5, name: "Barangay Clearance Fee", amount: 2000 },
  { kind: "transit", index: 6, name: "LRT-1 Carriedo", price: 2000, mortgageValue: 1000 },
  d(7, "Sampaloc", "sky", 1000, [70, 350, 980, 2660, 3500, 4340]),
  d(8, "Santa Mesa", "sky", 1000, [70, 350, 980, 2660, 3500, 4340]),
  { kind: "detention", index: 9, name: "Presinto" },
  d(10, "Quiapo", "sky", 1200, [80, 400, 1120, 3040, 4000, 4960]),
  { kind: "utility", index: 11, name: "Kuryente Co-op", price: 1500, mortgageValue: 750 },
  d(12, "Binondo", "rose", 1400, [100, 500, 1400, 3800, 5000, 6200]),
  d(13, "Intramuros", "rose", 1400, [100, 500, 1400, 3800, 5000, 6200]),
  { kind: "card", index: 14, name: "Suerte", deck: "suerte" },
  d(15, "Ermita", "rose", 1600, [110, 550, 1540, 4180, 5500, 6820]),
  d(16, "Malate", "mango", 1800, [130, 650, 1820, 4940, 6500, 8060]),
  d(17, "Pasay", "mango", 1800, [130, 650, 1820, 4940, 6500, 8060]),
  { kind: "rest", index: 18, name: "Luneta Rest Stop" },
  d(19, "Cubao", "mango", 2000, [140, 700, 1960, 5320, 7000, 8680]),
  { kind: "card", index: 20, name: "Tsismis", deck: "tsismis" },
  d(21, "Eastwood", "chili", 2200, [150, 750, 2100, 5700, 7500, 9300]),
  d(22, "Kapitolyo", "chili", 2200, [150, 750, 2100, 5700, 7500, 9300]),
  { kind: "transit", index: 23, name: "LRT-2 Recto", price: 2000, mortgageValue: 1000 },
  d(24, "Ortigas", "chili", 2400, [170, 850, 2380, 6460, 8500, 10540]),
  d(25, "Rockwell", "gold", 2600, [180, 900, 2520, 6840, 9000, 11160]),
  { kind: "utility", index: 26, name: "Tubig Works", price: 1500, mortgageValue: 750 },
  { kind: "goToDetention", index: 27, name: "Huli Ka!" },
  d(28, "Greenhills", "gold", 2600, [180, 900, 2520, 6840, 9000, 11160]),
  d(29, "Alabang", "gold", 2800, [200, 1000, 2800, 7600, 10000, 12400]),
  { kind: "card", index: 30, name: "Suerte", deck: "suerte" },
  d(31, "Salcedo Village", "navy", 3200, [220, 1100, 3080, 8360, 11000, 13640]),
  { kind: "transit", index: 32, name: "MRT-3 Ayala", price: 2000, mortgageValue: 1000 },
  { kind: "tax", index: 33, name: "Traffic Fine", amount: 1000 },
  d(34, "Bonifacio Global City", "navy", 3200, [220, 1100, 3080, 8360, 11000, 13640]),
  d(35, "Forbes Park", "navy", 4000, [280, 1400, 3920, 10640, 14000, 17360]),
];

const tsismis: Card[] = [
  { id: "t1", deck: "tsismis", text: "Your viral food vlog got sponsored. Collect ₱2,000.", effect: { type: "gain", amount: 2000 } },
  { id: "t2", deck: "tsismis", text: "Your tita sent pasalubong money from abroad. Collect ₱1,000.", effect: { type: "gain", amount: 1000 } },
  { id: "t3", deck: "tsismis", text: "The barangay fiesta needs a sponsor. Pay ₱500.", effect: { type: "pay", amount: 500 } },
  { id: "t4", deck: "tsismis", text: "Your phone fell into a canal. Pay ₱1,500 for a new one.", effect: { type: "pay", amount: 1500 } },
  { id: "t5", deck: "tsismis", text: "The kapitbahay filmed your parking job and it went viral. Walk yourself to Presinto, no Kilometer Zero pay on the way.", effect: { type: "goToDetention" } },
  { id: "t6", deck: "tsismis", text: "Your ninong is the desk sergeant's cousin. Hold on to this card and use it to walk out of Presinto once.", effect: { type: "releaseCard" } },
  { id: "t7", deck: "tsismis", text: "Typhoon season flooded your rentals. Pay ₱250 for each house and ₱1,000 for each tower you own.", effect: { type: "repairs", perHouse: 250, perTower: 1000 } },
  { id: "t8", deck: "tsismis", text: "Your boss wants you at the head office. Ride to Kilometer Zero and collect your pay.", effect: { type: "moveTo", square: 0 } },
  { id: "t9", deck: "tsismis", text: "Wrong jeep! Go back 3 squares.", effect: { type: "moveBy", steps: -3 } },
  { id: "t10", deck: "tsismis", text: "You won the office raffle. Collect ₱1,500.", effect: { type: "gain", amount: 1500 } },
  { id: "t11", deck: "tsismis", text: "Grab a fishball merienda in Quiapo. Advance to Quiapo.", effect: { type: "moveTo", square: 10 } },
  { id: "t12", deck: "tsismis", text: "Hospital bills for a sprained ankle. Pay ₱1,000.", effect: { type: "pay", amount: 1000 } },
];

const suerte: Card[] = [
  { id: "s1", deck: "suerte", text: "Rush hour: hop off at whichever train station is closest ahead of you.", effect: { type: "nearestTransit" } },
  { id: "s2", deck: "suerte", text: "Weekend in Intramuros. Advance to Intramuros.", effect: { type: "moveTo", square: 13 } },
  { id: "s3", deck: "suerte", text: "Mall sale at Bonifacio Global City. Advance to Bonifacio Global City.", effect: { type: "moveTo", square: 34 } },
  { id: "s4", deck: "suerte", text: "Your lotto ticket matched four numbers. Collect ₱3,000.", effect: { type: "gain", amount: 3000 } },
  { id: "s5", deck: "suerte", text: "Your GCash refund finally came through. Collect ₱2,000.", effect: { type: "gain", amount: 2000 } },
  { id: "s6", deck: "suerte", text: "Parking ticket in Makati. Pay ₱300.", effect: { type: "pay", amount: 300 } },
  { id: "s7", deck: "suerte", text: "Caught beating the red light on EDSA. Off to Presinto you go, no Kilometer Zero pay on the way.", effect: { type: "goToDetention" } },
  { id: "s8", deck: "suerte", text: "A lawyer from your barkada owes you a favour. Hold on to this card and use it to walk out of Presinto once.", effect: { type: "releaseCard" } },
  { id: "s9", deck: "suerte", text: "The city building inspector found cracks. Pay ₱400 for each house and ₱1,200 for each tower you own.", effect: { type: "repairs", perHouse: 400, perTower: 1200 } },
  { id: "s10", deck: "suerte", text: "Take a tricycle shortcut. Advance 2 squares.", effect: { type: "moveBy", steps: 2 } },
  { id: "s11", deck: "suerte", text: "Your startup got seed funding. Collect ₱1,500.", effect: { type: "gain", amount: 1500 } },
  { id: "s12", deck: "suerte", text: "Late-night karaoke fine from the HOA. Pay ₱800.", effect: { type: "pay", amount: 800 } },
];

const tokens: Token[] = [
  { id: "jeepney", name: "Jeepney", color: "#c0392b" },
  { id: "tricycle", name: "Tricycle", color: "#2980b9" },
  { id: "bangka", name: "Bangka", color: "#16a085" },
  { id: "kalesa", name: "Kalesa", color: "#8e5a2b" },
  { id: "pedicab", name: "Pedicab", color: "#8e44ad" },
  { id: "bus", name: "Provincial Bus", color: "#f39c12" },
  { id: "taxi", name: "Taxi", color: "#e6c229" },
  { id: "habal", name: "Habal-habal", color: "#2c3e50" },
];

export const manilaContent: GameContent = {
  title: "Manila Tycoon Exposed",
  currency: "₱",
  startingCash: 15000,
  startPay: 2000,
  releaseFee: 500,
  transitRent: [250, 500, 1000],
  utilityMultiplier: [40, 100],
  sets,
  squares,
  decks: {
    tsismis: { name: "Tsismis", cards: tsismis },
    suerte: { name: "Suerte", cards: suerte },
  },
  tokens,
};

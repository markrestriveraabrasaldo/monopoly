/**
 * The voice tutorial's words: eight chapters and five first-time tips, in English and friendly Taglish.
 * Game words and button names stay exactly as they appear on screen. Lines use made-up players
 * (Lito and Nena) and example amounts, never a real player's cash. The audio for each line is
 * generated from this file by tools/tutorial-voice and shipped as static files.
 */

export type Lang = "en" | "tl";
export type PhoneTab = "hand" | "manage" | "trade" | "options";

/** What a step lights up. */
export type Target =
  | { kind: "square"; index: number }
  | { kind: "squares"; indexes: number[] }
  | { kind: "placard" }
  | { kind: "dice" }
  | { kind: "center" }
  | { kind: "clock" }
  | { kind: "history" }
  | { kind: "board" }
  /** The example player's ping: their square and the sign that points at it. */
  | { kind: "ping" }
  /** The example phone. `press` is the start of the label of the button the line is about, which gets its own ring. */
  | { kind: "phone"; tab: PhoneTab | null; press?: string };

/** How a Tagalog line should sound. Lines without one are spoken in a calm, friendly voice. */
export type Mood = "happy" | "excited" | "sad";

export interface Line {
  id: string;
  target: Target;
  /** Also light the big sign or card in the middle of the board. */
  center?: true;
  en: string;
  tl: string;
  /** What the voice is given instead of `tl`, when it says a word wrong: the same words, with that one in IPA between slashes. The caption still shows `tl`. */
  tlSay?: string;
  mood?: Mood;
}

export interface Chapter {
  id: string;
  title: Record<Lang, string>;
  steps: Line[];
}

export type { TipId } from "@mte/engine";
import { squareIndex, type TipId } from "@mte/engine";

export interface Tip extends Line {
  id: TipId;
}

/** Squares are named, so a line keeps pointing at the place it talks about when the board changes. */
const sq = (name: string): Target => ({ kind: "square", index: squareIndex(name) });
const sqs = (...names: string[]): Target => ({ kind: "squares", indexes: names.map(squareIndex) });
const phone = (tab: PhoneTab | null, press?: string): Target => (press ? { kind: "phone", tab, press } : { kind: "phone", tab });

export const CHAPTERS: Chapter[] = [
  {
    id: "goal",
    title: { en: "The goal", tl: "Paano manalo" },
    steps: [
      {
        id: "goal-1",
        target: { kind: "board" },
        en: "Welcome to Manila Tycoon Exposed! You travel around Manila, buy places, and collect rent from everyone who lands on them.",
        tl: "Welcome sa Manila Tycoon Exposed! Iikot ka sa buong Maynila, bibili ng mga lugar, at kikita ng renta kapag may ibang napadpad doon!",
        mood: "excited",
      },
      {
        id: "goal-2",
        target: { kind: "placard" },
        en: "Everyone starts with fifteen thousand pesos. Each player's vehicle and name are on these cards, but your cash stays private on your own phone.",
        tl: "May fifteen thousand pesos ang bawat player sa simula. Nasa mga card na 'to ang sasakyan at pangalan ninyo. Pero secret ang pera mo, sa phone mo lang makikita.",
      },
      {
        id: "goal-3",
        target: { kind: "center" },
        en: "The richest player when time runs out wins. Or be the last one standing when everyone else goes bankrupt.",
        tl: "Paano manalo? Dapat ikaw ang pinakamayaman pag naubos ang oras. O kaya, ikaw na lang ang natitira kasi bankrupt na ang lahat!",
        mood: "excited",
      },
    ],
  },
  {
    id: "phone",
    title: { en: "Your phone", tl: "Ang phone mo" },
    steps: [
      {
        id: "phone-1",
        target: phone(null),
        en: "Your phone is your hand. The board shows what everyone can see; your phone shows what only you can see, and the buttons you can press.",
        tl: "Sa phone mo ka magro-roll, bibili, at makikipag-trade. Nandoon din ang pera mo, kaya 'wag mong ipapasilip sa iba! 'Yung nasa board naman, kita ng lahat.",
      },
      {
        id: "phone-2",
        target: phone("hand", "Roll dice"),
        en: "Hand shows your cash and what you can do right now: Roll dice, Buy, or End turn.",
        tl: "Sa Hand, makikita mo ang pera mo at kung ano ang puwede mong gawin: Roll dice, Buy, o End turn.",
      },
      {
        id: "phone-3",
        target: phone("manage", "Details"),
        en: "Properties lists what you own. Here you build houses, sell them, and mortgage places for cash. Tap Details to see a place's full card, with its price and every rent.",
        tl: "Nasa Properties ang mga lugar mo. Dito ka magtatayo o magbebenta ng bahay, at magsasangla kung kailangan mo ng cash. I-tap ang Details para makita ang presyo at lahat ng renta.",
      },
      {
        id: "phone-4",
        target: phone("trade", "Trade with"),
        en: "Trade is where you make offers to other players: places, cash, or a release card.",
        tl: "May gusto kang lugar ng iba? Sa Trade, puwede kang mag-offer ng lugar, cash, o release card.",
        mood: "happy",
      },
      {
        id: "phone-5",
        target: phone("options", "Pause game"),
        en: "In Options, the host can pause the game and change the board's sound and motion. You can also leave the game here.",
        tl: "Sa Options, puwedeng i-pause ng host ang game at ayusin ang sound at galaw ng board. Dito ka rin pupunta kung kailangan mo nang umalis.",
      },
    ],
  },
  {
    id: "turn",
    title: { en: "Your turn", tl: "Ang turn mo" },
    steps: [
      {
        id: "turn-1",
        target: { kind: "center" },
        en: "First, everyone rolls to see who goes first, and ties roll again. Then, on your turn, tap Roll dice, and your vehicle moves that many squares.",
        tl: "Una, magro-roll ang lahat. Ang pinakamataas, siya ang mauuna! Pag tie, roll ulit. Pag turn mo na, i-tap ang Roll dice at aandar na ang sasakyan mo.",
        mood: "happy",
      },
      {
        id: "turn-2",
        target: { kind: "dice" },
        en: "Roll doubles, and you roll again. But three doubles in a row send you straight to Presinto.",
        tl: "Pag pareho ang dalawang dice, doubles 'yan! Roll ka ulit! Pero ingat, pag tatlong sunod na doubles, diretso ka sa Presinto.",
        mood: "excited",
      },
      {
        id: "turn-3",
        target: sq("Kilometer Zero"),
        center: true,
        en: "Every time you pass Kilometer Zero, you collect two thousand pesos.",
        tl: "Tuwing dadaan ka sa Kilometer Zero, may two thousand pesos ka. Sweldo day!",
        mood: "excited",
      },
      {
        id: "turn-5",
        target: { kind: "ping" },
        en: "Cannot find your vehicle? On your turn, tap Find my token, and the board points at it. On a place's card, Show on board points at that place.",
        tl: "Nawawala ang sasakyan mo? Pag turn mo, i-tap ang Find my token at ituturo 'yan ng board. Pag lugar naman ang hanap mo, buksan ang card nito at i-tap ang Show on board.",
      },
      {
        id: "turn-4",
        target: { kind: "history" },
        en: "When you are done, tap End turn. The board always says whose turn it is and what just happened.",
        tl: "Tapos ka na? I-tap ang End turn. Dito sa board, makikita mo palagi kung kaninong turn na at kung ano ang nangyari.",
      },
    ],
  },
  {
    id: "property",
    title: { en: "Properties and rent", tl: "Mga lugar at renta" },
    steps: [
      {
        id: "property-1",
        target: sq("Sampaloc"),
        center: true,
        en: "Land on a place nobody owns, and you may buy it for the price shown. Here, Sampaloc costs one thousand pesos.",
        tl: "Napunta ka sa lugar na wala pang may-ari? Puwede mo 'yang bilhin! Itong Sampaloc, one thousand pesos lang.",
        mood: "happy",
      },
      {
        id: "property-2",
        target: sq("Sampaloc"),
        center: true,
        en: "Once it is yours, the square shows your badge and its rent right now. Anyone else who lands here pays you that rent.",
        tl: "Pag nabili mo na, lalabas dito ang badge mo at kung magkano ang renta. Lahat ng ibang mapapadpad dito, magbabayad sa 'yo!",
        mood: "excited",
      },
      {
        id: "property-3",
        target: sqs("Sampaloc", "Santa Mesa", "Quiapo"),
        en: "Own every place of one colour, and the rent doubles. Then you can build houses on them, evenly, up to a tower.",
        tl: "Pag nakumpleto mo ang isang kulay, doble na ang renta! Puwede ka na ring magtayo ng mga bahay. Pantay-pantay lang dapat, hanggang maging tower.",
        mood: "excited",
      },
      {
        id: "property-4",
        target: sqs("LRT-1 Carriedo", "Kuryente Co-op"),
        en: "Train stations and utilities can be bought too. Their rent grows the more of them you own.",
        tl: "Puwede mo ring bilhin ang mga train station at utility. Pag mas marami kang hawak, mas malaki ang renta.",
      },
    ],
  },
  {
    id: "special",
    title: { en: "Special squares", tl: "Mga special na square" },
    steps: [
      {
        id: "special-1",
        target: sqs("Tsismis", "Suerte"),
        center: true,
        en: "Suerte and Tsismis give you a card. It might pay you, cost you, or move you somewhere else.",
        tl: "Suerte o Tsismis? Kukuha ka ng card! Baka magkapera ka, baka magbayad ka, o baka mapunta ka sa ibang lugar.",
        mood: "happy",
      },
      {
        id: "special-2",
        target: sqs("Barangay Clearance Fee", "Traffic Fine"),
        center: true,
        en: "Barangay Clearance Fee and Traffic Fine are paid to the bank.",
        tl: "Sa Barangay Clearance Fee at Traffic Fine, magbabayad ka sa bangko. Ganyan talaga ang buhay!",
        mood: "happy",
      },
      {
        id: "special-3",
        target: sq("Huli Ka!"),
        center: true,
        en: "Land on Huli Ka!, and you go straight to Presinto.",
        tl: "Naku! Pag napunta ka sa Huli Ka!, diretso ka sa Presinto.",
        mood: "excited",
      },
      {
        id: "special-4",
        target: sq("Presinto"),
        en: "In Presinto, you get three tries to roll doubles. Or pay five hundred pesos, or use a release card, to get out at once.",
        tl: "Paano lumabas sa Presinto? May tatlong try ka para maka-doubles. Kung ayaw mong maghintay, magbayad ng five hundred pesos o gumamit ng release card.",
      },
      {
        id: "special-5",
        target: sq("Luneta Rest Stop"),
        center: true,
        en: "Luneta Rest Stop is a free stop. Nothing happens there.",
        tl: "Sa Luneta Rest Stop, pahinga ka muna. Walang bayad, walang mangyayari.",
        mood: "happy",
      },
    ],
  },
  {
    id: "money",
    title: { en: "Money trouble", tl: "Pag kapos sa pera" },
    steps: [
      {
        id: "money-1",
        target: phone("hand", "Sell or mortgage"),
        en: "If your rent is more than your cash, the game waits while you raise it. Your phone shows how much you still need.",
        tl: "Kulang ang pera mo sa renta? Okay lang 'yan, hihintayin ka ng game habang nag-iipon ka. Nasa phone mo kung magkano pa ang kulang.",
      },
      {
        id: "money-2",
        target: phone("manage", "Sell building"),
        en: "Sell buildings back for half their cost, or mortgage a place for half its price. A mortgaged place earns no rent until you lift the mortgage.",
        tl: "Puwede mong ibenta ang mga bahay sa kalahati ng presyo. Puwede mo ring isangla ang lugar mo, kalahati rin ng presyo ang makukuha mo. Pero walang renta ang nakasangla hangga't hindi mo natutubos.",
      },
      {
        id: "money-4",
        target: phone("hand", "Pay rent"),
        en: "When you have enough for the rent, your phone shows Pay rent, and how much you will have left. Tap it when you are ready.",
        tl: "May pambayad ka na? Ayos! Lalabas sa phone mo ang Pay rent at kung magkano ang matitira sa 'yo. I-tap mo pag ready ka na.",
        mood: "happy",
      },
      {
        id: "money-3",
        target: { kind: "placard" },
        en: "If you still cannot pay, you are bankrupt and out of the game. Everything you own goes to the player you owed.",
        tl: "Pag hindi mo talaga kayang bayaran, bankrupt ka na at out ka na sa game. Lahat ng sa 'yo, mapupunta sa player na pinagkakautangan mo.",
        mood: "sad",
      },
    ],
  },
  {
    id: "trade",
    title: { en: "Trading", tl: "Trade tayo!" },
    steps: [
      {
        id: "trade-1",
        target: phone("trade", "Send offer"),
        en: "Even when it is not your turn, you can offer a trade to the player whose turn it is. Choose what you give and what you get, and send the offer.",
        tl: "Trade tayo! Kahit hindi mo turn, puwede kang mag-offer sa player na naka-turn. Piliin ang ibibigay mo at ang gusto mong makuha, tapos i-send ang offer.",
        mood: "happy",
      },
      {
        id: "trade-2",
        target: phone("trade", "Accept"),
        en: "They can accept, decline, or send a counter offer. Cash in a trade stays private: the board only says that cash was included.",
        tl: "Puwede nilang i-accept, i-decline, o sagutin ng ibang offer. Secret din ang cash. Sasabihin lang ng board na may kasamang cash, pero hindi kung magkano.",
      },
      {
        id: "trade-3",
        target: sq("Ermita"),
        en: "If you receive a mortgaged place, you pay the bank a fee of ten percent of its mortgage value.",
        tl: "Tandaan lang: pag nakatanggap ka ng lugar na nakasangla, may fee sa bangko. Ten percent 'yon ng mortgage value.",
      },
    ],
  },
  {
    id: "end",
    title: { en: "How it ends", tl: "Paano matatapos" },
    steps: [
      {
        id: "end-1",
        target: { kind: "clock" },
        en: "The game clock counts down. When it reaches zero, the current turn is the final turn.",
        tl: "Bantayan ang orasan! Pag naubos na ang oras, ang turn na 'yon ang huling turn.",
        tlSay: "/bantaˈjan/ ang orasan! Pag naubos na ang oras, ang turn na 'yon ang huling turn.",
        mood: "excited",
      },
      {
        id: "end-2",
        target: { kind: "placard" },
        en: "Then everyone's net worth is counted: cash, plus the value of places and buildings. The highest wins.",
        tl: "Tapos, bibilangin ang yaman ng bawat isa: cash, mga lugar, at mga bahay. Ang pinakamayaman, siya ang panalo!",
        mood: "excited",
      },
      {
        id: "end-3",
        target: { kind: "center" },
        en: "You are ready! The host can start the game.",
        tl: "Ready ka na! Host, simulan mo na ang game!",
        mood: "excited",
      },
    ],
  },
];

/** Short tips the first time something happens in a game. */
export const TIPS: Tip[] = [
  {
    id: "doubles",
    target: { kind: "dice" },
    en: "Doubles! Roll again. But three doubles in a row send you to Presinto.",
    tl: "Doubles! Roll ka ulit! Pero ingat, pag tatlong sunod, diretso sa Presinto.",
    mood: "excited",
  },
  {
    id: "presinto",
    target: sq("Presinto"),
    en: "In Presinto, try to roll doubles, up to three tries. Or pay five hundred pesos, or use a release card.",
    tl: "Nasa Presinto ka! Subukan mong maka-doubles, may tatlong try ka. O magbayad ng five hundred pesos, o gumamit ng release card.",
  },
  {
    id: "build",
    target: { kind: "placard" },
    en: "A full colour set! Rent doubles, and you can now build houses on the Properties tab.",
    tl: "Wow, kumpleto ang kulay! Doble na ang renta, at puwede nang magtayo ng mga bahay sa Properties.",
    mood: "excited",
  },
  {
    id: "debt",
    target: { kind: "placard" },
    en: "Not enough cash. Sell buildings or mortgage places on the Properties tab. If you owe rent, tap Pay rent when you are ready.",
    tl: "Kulang ang cash! Magbenta ng bahay o magsangla ng lugar sa Properties. Kung renta ang utang mo, i-tap ang Pay rent pag ready ka na.",
  },
  {
    id: "offer",
    target: { kind: "center" },
    en: "A trade offer! Open the Trade tab to accept, decline, or send a counter offer.",
    tl: "Uy, may trade offer! Buksan ang Trade para i-accept, i-decline, o sagutin ng ibang offer.",
    mood: "happy",
  },
];

/** Lines only the help topics in Options play. The other topics use the tutorial's own lines. */
export const HELP_LINES: Line[] = [
  {
    id: "help-bank",
    target: { kind: "center" },
    en: "The bank pays you when you pass Kilometer Zero, sell a house, or mortgage a place. You pay the bank when you buy, and for fees and fines. But it never lends money.",
    tl: "Sa bangko galing ang pera pag dumaan ka sa Kilometer Zero, nagbenta ng bahay, o nagsangla. Sa bangko ka rin magbabayad pag bumili ka, o pag may fee at multa. Pero hindi ito nagpapautang!",
  },
];

/** Every line, chapters first, then tips, then the help topics' own. */
export function allLines(): Line[] {
  return [...CHAPTERS.flatMap((c) => c.steps), ...TIPS, ...HELP_LINES];
}

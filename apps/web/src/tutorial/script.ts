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
  /** Whose turn it is, and the history of what just happened. */
  | { kind: "turn" }
  | { kind: "board" }
  /** The example player's ping: their square and the sign that points at it. */
  | { kind: "ping" }
  /** The example phone. `press` is the start of the label of the button or setting the line is about, which gets its own ring. `lobby` shows the page before the game starts. */
  | { kind: "phone"; tab: PhoneTab | null; press?: string; lobby?: true };

/** How a line should sound, in both languages. Lines without one are spoken in a calm, friendly voice. */
export type Mood = "happy" | "excited" | "sad";

export interface Line {
  id: string;
  target: Target;
  /** Also light the big sign or card in the middle of the board. */
  center?: true;
  en: string;
  tl: string;
  /** What the voice is given instead of `tl`, when it says a word wrong: the same words, with that one respelled, or in IPA between slashes. The caption still shows `tl`. */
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
        en: "Welcome to Manila Tycoon Exposed! Travel around Manila, buy places, and collect rent from everyone who lands on them!",
        tl: "Welcome sa Manila Tycoon Exposed! Iikot ka sa buong Maynila, bibili ng mga lugar, at kikita ng renta kapag may ibang napadpad doon!",
        mood: "excited",
      },
      {
        id: "goal-2",
        target: { kind: "placard" },
        en: "Everyone starts with fifteen thousand pesos. Your vehicle and name are on these cards, but your cash is a secret. Only your own phone shows it.",
        tl: "May fifteen thousand pesos ang bawat player sa simula. Nasa mga card na 'to ang sasakyan at pangalan ninyo. Pero secret ang pera mo, sa phone mo lang makikita.",
      },
      {
        id: "goal-3",
        target: { kind: "center" },
        en: "How do you win? Be the richest player when time runs out! Or be the last one standing when everyone else goes bankrupt!",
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
        en: "You roll, buy, and trade on your phone. Your cash is there too, so don't let anyone peek! What's on the board, everyone can see.",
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
        en: "Properties lists what you own. Here you build houses, sell them, and mortgage places for cash. Tap Details to see a place's full card, with its price and every rent. Not your turn yet? You can plan these while you wait, and they happen when the turn ends.",
        tl: "Nasa Properties ang mga lugar mo. Dito ka magtatayo o magbebenta ng bahay, at magsasangla kung kailangan mo ng cash. I-tap ang Details para makita ang presyo at lahat ng renta. Hindi mo pa turn? Puwede ka nang magplano habang naghihintay, at matutuloy 'yon pag natapos ang turn.",
      },
      {
        id: "phone-4",
        target: phone("trade", "Trade with"),
        en: "Want a place someone else owns? In Trade, you can offer places, cash, or a release card!",
        tl: "May gusto kang lugar ng iba? Sa Trade, puwede kang mag-offer ng lugar, cash, o release card.",
        mood: "happy",
      },
      {
        id: "phone-5",
        target: phone("options", "Pause game"),
        en: "In Options, the host can pause the game, change the board's sound and motion, or pass the host to someone else. You can also leave the game here.",
        tl: "Sa Options, puwedeng i-pause ng host ang game, ayusin ang sound at galaw ng board, o ipasa sa iba ang pagiging host. Dito ka rin pupunta kung kailangan mo nang umalis.",
      },
      {
        id: "phone-6",
        // The mark in front of the words, which are in the language of the tour.
        target: phone("options", "?"),
        en: "Confused by a rule? No worries! Tap How does this work for a short answer. And if your phone is too noisy, turn off Phone sounds here.",
        tl: "Nalilito sa rules? Okay lang 'yan! I-tap ang Paano 'to para sa maikling paliwanag. At kung maingay ang phone mo, i-off mo lang dito ang Phone sounds.",
        mood: "happy",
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
        en: "First, everyone rolls, and the highest goes first! If it's a tie, roll again. Then, on your turn, tap Roll dice, and off your vehicle goes!",
        tl: "Una, magro-roll ang lahat. Ang pinakamataas, siya ang mauuna! Pag tie, roll ulit. Pag turn mo na, i-tap ang Roll dice at aandar na ang sasakyan mo.",
        mood: "happy",
      },
      {
        id: "turn-2",
        target: { kind: "dice" },
        en: "Both dice the same? That's doubles! Roll again! But careful: three doubles in a row, and you go straight to Presinto.",
        tl: "Pag pareho ang dalawang dice, doubles 'yan! Roll ka ulit! Pero ingat, pag tatlong sunod na doubles, diretso ka sa Presinto.",
        mood: "excited",
      },
      {
        id: "turn-3",
        target: sq("Kilometer Zero"),
        center: true,
        en: "Every time you pass Kilometer Zero, you collect two thousand pesos. It's payday!",
        tl: "Tuwing dadaan ka sa Kilometer Zero, may two thousand pesos ka. Sweldo day!",
        mood: "excited",
      },
      {
        id: "turn-5",
        target: { kind: "ping" },
        en: "Can't find your vehicle? On your turn, tap Find my token, and the board points right at it. Looking for a place? Open its card and tap Show on board.",
        tl: "Nawawala ang sasakyan mo? Pag turn mo, i-tap ang Find my token at ituturo 'yan ng board. Pag lugar naman ang hanap mo, buksan ang card nito at i-tap ang Show on board.",
      },
      {
        id: "turn-4",
        target: { kind: "turn" },
        en: "All done? Tap End turn. The board always says whose turn it is and what just happened.",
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
        en: "Landed on a place nobody owns? You can buy it! Sampaloc here is only one thousand pesos.",
        tl: "Napunta ka sa lugar na wala pang may-ari? Puwede mo 'yang bilhin! Itong Sampaloc, one thousand pesos lang.",
        mood: "happy",
      },
      {
        id: "property-2",
        target: sq("Sampaloc"),
        center: true,
        en: "Once it's yours, the square shows your badge and its rent right now. Anyone else who lands here pays you!",
        tl: "Pag nabili mo na, lalabas dito ang badge mo at kung magkano ang renta. Lahat ng ibang mapapadpad dito, magbabayad sa 'yo!",
        mood: "excited",
      },
      {
        id: "property-3",
        target: sqs("Sampaloc", "Santa Mesa", "Quiapo"),
        en: "Own every place of one colour, and the rent doubles! Then you can build houses on them, evenly, all the way up to a tower!",
        tl: "Pag nakumpleto mo ang isang kulay, doble na ang renta! Puwede ka na ring magtayo ng mga bahay. Pantay-pantay lang dapat, hanggang maging tower.",
        mood: "excited",
      },
      {
        id: "property-4",
        target: sqs("LRT-1 Carriedo", "Kuryente Co-op"),
        en: "You can buy train stations and utilities too. The more of them you own, the bigger the rent.",
        tl: "Puwede mo ring bilhin ang mga train station at utility. Pag mas marami kang hawak, mas malaki ang renta.",
      },
      {
        id: "property-5",
        target: { kind: "center" },
        en: "Nobody bought the place? Then it's an auction! Everyone can bid on their phone, and the highest bid wins. You pay only if you win, and sometimes it's less than the price!",
        tl: "Walang bumili ng lugar? Auction na 'yan! Puwedeng mag-bid ang lahat sa phone, at ang pinakamataas ang panalo. Magbabayad ka lang pag nanalo ka, at minsan mas mura pa sa presyo!",
        mood: "excited",
      },
      {
        id: "property-6",
        target: phone("hand", "+"),
        en: "Tap how much you want to add to the highest bid. Be quick, because when the time runs out, it's sold! Don't want it anymore? Tap I'm out.",
        tl: "I-tap kung magkano ang idadagdag mo sa pinakamataas na bid. Bilisan mo, kasi pag naubos ang oras, sold na! Ayaw mo na? I-tap ang I'm out.",
        mood: "happy",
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
        en: "Suerte or Tsismis? You get a card! It might pay you, cost you, or move you somewhere else.",
        tl: "Suerte o Tsismis? Kukuha ka ng card! Baka magkapera ka, baka magbayad ka, o baka mapunta ka sa ibang lugar.",
        mood: "happy",
      },
      {
        id: "special-2",
        target: sqs("Barangay Clearance Fee", "Traffic Fine"),
        center: true,
        en: "On Barangay Clearance Fee and Traffic Fine, you pay the bank. That's life!",
        tl: "Sa Barangay Clearance Fee at Traffic Fine, magbabayad ka sa bangko. Ganyan talaga ang buhay!",
        mood: "happy",
      },
      {
        id: "special-3",
        target: sq("Huli Ka!"),
        center: true,
        en: "Uh oh! Land on Huli Ka!, and you go straight to Presinto!",
        tl: "Naku! Pag napunta ka sa Huli Ka!, diretso ka sa Presinto.",
        mood: "excited",
      },
      {
        id: "special-4",
        target: sq("Presinto"),
        en: "How do you get out of Presinto? You have three tries to roll doubles. Don't want to wait? Pay five hundred pesos, or use a release card.",
        tl: "Paano lumabas sa Presinto? May tatlong try ka para maka-doubles. Kung ayaw mong maghintay, magbayad ng five hundred pesos o gumamit ng release card.",
      },
      {
        id: "special-5",
        target: sq("Luneta Rest Stop"),
        center: true,
        en: "Luneta Rest Stop is a free stop. Take a break! Nothing to pay, and nothing happens.",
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
        en: "Not enough cash for the rent? Don't worry, the game waits while you raise it. Your phone shows how much you still need.",
        tl: "Kulang ang pera mo sa renta? Okay lang 'yan, hihintayin ka ng game habang nag-iipon ka. Nasa phone mo kung magkano pa ang kulang.",
      },
      {
        id: "money-2",
        target: phone("manage", "Sell a house"),
        en: "You can sell buildings back for half their cost, or mortgage a place for half its price. But a mortgaged place earns no rent until you lift the mortgage.",
        tl: "Puwede mong ibenta ang mga bahay sa kalahati ng presyo. Puwede mo ring isangla ang lugar mo, kalahati rin ng presyo ang makukuha mo. Pero walang renta ang nakasangla hangga't hindi mo natutubos.",
      },
      {
        id: "money-4",
        target: phone("hand", "Pay rent"),
        en: "Got enough for the rent? Great! Your phone shows Pay rent, and how much you'll have left. Tap it when you're ready.",
        tl: "May pambayad ka na? Ayos! Lalabas sa phone mo ang Pay rent at kung magkano ang matitira sa 'yo. I-tap mo pag ready ka na.",
        mood: "happy",
      },
      {
        id: "money-3",
        target: { kind: "placard" },
        en: "If you really can't pay, you're bankrupt and out of the game. Everything you own goes to the player you owe.",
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
        en: "Let's trade! While you wait for your turn, you can trade with anyone! Choose what you give and what you get, and send the offer. If you two are both waiting, the trade happens when the turn ends.",
        tl: "Trade tayo! Habang naghihintay ka, puwede kang makipag-trade kahit kanino. Piliin ang ibibigay mo at ang gusto mong makuha, tapos i-send ang offer. Pag pareho kayong naghihintay, matutuloy ang trade pag natapos ang turn.",
        mood: "happy",
      },
      {
        id: "trade-2",
        target: phone("trade", "Accept"),
        en: "They can accept, decline, or send a counter offer. Cash is a secret too: the board only says that cash was included, not how much.",
        tl: "Puwede nilang i-accept, i-decline, o sagutin ng ibang offer. Secret din ang cash. Sasabihin lang ng board na may kasamang cash, pero hindi kung magkano.",
      },
      {
        id: "trade-3",
        target: sq("Ermita"),
        en: "Remember: if you receive a mortgaged place, you pay the bank a fee of ten percent of its mortgage value.",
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
        en: "Watch the clock! When it reaches zero, the current turn is the final turn!",
        tl: "Bantayan ang orasan! Pag naubos na ang oras, ang turn na 'yon ang huling turn.",
        tlSay: "Ban-tayan ang orasan! Pag naubos na ang oras, ang turn na 'yon ang huling turn.",
        mood: "excited",
      },
      {
        id: "end-2",
        target: { kind: "placard" },
        en: "Then everyone's wealth is counted: cash, places, and buildings. The richest player wins!",
        tl: "Tapos, bibilangin ang yaman ng bawat isa: cash, mga lugar, at mga bahay. Ang pinakamayaman, siya ang panalo!",
        mood: "excited",
      },
      {
        id: "end-4",
        target: { kind: "phone", tab: null, lobby: true, press: "Auctions" },
        en: "Host, check the game settings before you start. You choose how long the game and each turn can be, and if you want auctions or not.",
        tl: "Host, silipin mo muna ang game settings bago magsimula. Ikaw ang pipili kung gaano katagal ang game at bawat turn, at kung gusto n'yo ng auction o hindi.",
      },
      {
        id: "end-3",
        target: { kind: "center" },
        en: "You're ready! Host, start the game!",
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
    en: "Doubles! Roll again! But careful: three in a row, and it's straight to Presinto.",
    tl: "Doubles! Roll ka ulit! Pero ingat, pag tatlong sunod, diretso sa Presinto.",
    tlSay: "Doubles! /roʊl/ ka ulit! Pero ingat, pag tatlong sunod, diretso sa Presinto.",
    mood: "excited",
  },
  {
    id: "presinto",
    target: sq("Presinto"),
    en: "You're in Presinto! Try to roll doubles, you have three tries. Or pay five hundred pesos, or use a release card.",
    tl: "Nasa Presinto ka! Subukan mong maka-doubles, may tatlong try ka. O magbayad ng five hundred pesos, o gumamit ng release card.",
  },
  {
    id: "build",
    target: { kind: "placard" },
    en: "Wow, a full colour! The rent doubles, and you can now build houses in Properties!",
    tl: "Wow, kumpleto ang kulay! Doble na ang renta, at puwede nang magtayo ng mga bahay sa Properties.",
    mood: "excited",
  },
  {
    id: "debt",
    target: { kind: "placard" },
    en: "Not enough cash! Sell buildings or mortgage places in Properties. If you owe rent, tap Pay rent when you're ready.",
    tl: "Kulang ang cash! Magbenta ng bahay o magsangla ng lugar sa Properties. Kung renta ang utang mo, i-tap ang Pay rent pag ready ka na.",
  },
  {
    id: "offer",
    target: { kind: "center" },
    en: "Ooh, a trade offer! Open Trade to accept, decline, or send a counter offer.",
    tl: "Uy, may trade offer! Buksan ang Trade para i-accept, i-decline, o sagutin ng ibang offer.",
    mood: "happy",
  },
];

/** Lines only the help topics in Options play. The other topics use the tutorial's own lines. */
export const HELP_LINES: Line[] = [
  {
    id: "help-bank",
    target: { kind: "center" },
    en: "The bank pays you when you pass Kilometer Zero, sell a house, or mortgage a place. You pay the bank when you buy, and for fees and fines. But it never lends money!",
    tl: "Sa bangko galing ang pera pag dumaan ka sa Kilometer Zero, nagbenta ng bahay, o nagsangla. Sa bangko ka rin magbabayad pag bumili ka, o pag may fee at multa. Pero hindi ito nagpapautang!",
  },
];

/** Every line, chapters first, then tips, then the help topics' own. */
export function allLines(): Line[] {
  return [...CHAPTERS.flatMap((c) => c.steps), ...TIPS, ...HELP_LINES];
}

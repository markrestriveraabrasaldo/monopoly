/**
 * The voice tutorial's words: eight chapters and five first-time tips, in English and formal Tagalog.
 * Game words and button names stay exactly as they appear on screen. Lines use made-up players
 * (Lito and Nena) and example amounts, never a real player's cash. The audio for each line is
 * generated from this file by tools/tutorial-voice and shipped as static files.
 */

export type Lang = "en" | "tl";
export type PhoneTab = "hand" | "manage" | "trade" | "options";
/** What the drawn phone shows when it is not just the tab's usual screen: rent still short, or enough to pay it. */
export type PhoneView = "short" | "ready";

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
  | { kind: "phone"; tab: PhoneTab | null; view?: PhoneView };

export interface Line {
  id: string;
  target: Target;
  en: string;
  tl: string;
}

export interface Chapter {
  id: string;
  title: Record<Lang, string>;
  steps: Line[];
}

export type { TipId } from "@mte/engine";
import type { TipId } from "@mte/engine";

export interface Tip extends Line {
  id: TipId;
}

const sq = (index: number): Target => ({ kind: "square", index });
const phone = (tab: PhoneTab | null, view?: PhoneView): Target => (view ? { kind: "phone", tab, view } : { kind: "phone", tab });

export const CHAPTERS: Chapter[] = [
  {
    id: "goal",
    title: { en: "The goal", tl: "Ang layunin" },
    steps: [
      {
        id: "goal-1",
        target: { kind: "board" },
        en: "Welcome to Manila Tycoon Exposed! You travel around Manila, buy places, and collect rent from everyone who lands on them.",
        tl: "Maligayang pagdating sa Manila Tycoon Exposed! Maglalakbay kayo sa paligid ng Maynila, bibili ng mga lugar, at maniningil ng upa sa sinumang tumapak sa mga ito.",
      },
      {
        id: "goal-2",
        target: { kind: "placard" },
        en: "Everyone starts with fifteen thousand pesos. Each player's vehicle and name are on these cards, but your cash stays private on your own phone.",
        tl: "Bawat isa ay nagsisimula sa labinlimang libong piso. Nasa mga kard na ito ang sasakyan at pangalan ng bawat manlalaro, ngunit ang inyong pera ay makikita lamang sa sarili ninyong telepono.",
      },
      {
        id: "goal-3",
        target: { kind: "center" },
        en: "The richest player when time runs out wins. Or be the last one standing when everyone else goes bankrupt.",
        tl: "Ang pinakamayamang manlalaro pagkaubos ng oras ang mananalo. O kaya, kayo ang matirang nakatayo kapag nabangkarote na ang lahat.",
      },
    ],
  },
  {
    id: "phone",
    title: { en: "Your phone", tl: "Ang inyong telepono" },
    steps: [
      {
        id: "phone-1",
        target: phone(null),
        en: "Your phone is your hand. The board shows what everyone can see; your phone shows what only you can see, and the buttons you can press.",
        tl: "Ang inyong telepono ang inyong hawak na baraha. Ipinapakita ng board ang nakikita ng lahat; ipinapakita naman ng inyong telepono ang kayo lamang ang nakakakita, at ang mga button na maaari ninyong pindutin.",
      },
      {
        id: "phone-2",
        target: phone("hand"),
        en: "Hand shows your cash and what you can do right now: Roll dice, Buy, or End turn.",
        tl: "Ipinapakita ng Hand ang inyong pera at ang maaari ninyong gawin ngayon: Roll dice, Buy, o End turn.",
      },
      {
        id: "phone-3",
        target: phone("manage"),
        en: "Properties lists what you own. Here you build houses, sell them, and mortgage places for cash. Tap Details to see a place's full card, with its price and every rent.",
        tl: "Nakalista sa Properties ang inyong mga pag-aari. Dito kayo nagtatayo ng mga bahay, nagbebenta ng mga ito, at nagsasangla ng mga lugar kapalit ng pera. Pindutin ang Details upang makita ang buong kard ng isang lugar, kasama ang presyo at ang lahat ng upa nito.",
      },
      {
        id: "phone-4",
        target: phone("trade"),
        en: "Trade is where you make offers to other players: places, cash, or a release card.",
        tl: "Sa Trade kayo nag-aalok sa ibang manlalaro: mga lugar, pera, o release card.",
      },
      {
        id: "phone-5",
        target: phone("options"),
        en: "Options has sound and motion. The host can also pause the game here.",
        tl: "Nasa Options ang tunog at galaw. Dito rin maaaring i-pause ng host ang laro.",
      },
    ],
  },
  {
    id: "turn",
    title: { en: "Your turn", tl: "Ang inyong tira" },
    steps: [
      {
        id: "turn-1",
        target: { kind: "dice" },
        en: "First, everyone rolls to see who goes first, and ties roll again. Then, on your turn, tap Roll dice, and your vehicle moves that many squares.",
        tl: "Una, titira ang lahat upang malaman kung sino ang mauuna, at titirang muli ang mga magkapareho. Pagkatapos, sa inyong tira, pindutin ang Roll dice, at uusad ang inyong sasakyan nang ganoong karaming parisukat.",
      },
      {
        id: "turn-2",
        target: { kind: "dice" },
        en: "Roll doubles, and you roll again. But three doubles in a row send you straight to Presinto.",
        tl: "Kapag pareho ang dalawang dice, titira kayong muli. Ngunit kapag tatlong beses na sunod-sunod, diretso kayo sa Presinto.",
      },
      {
        id: "turn-3",
        target: sq(0),
        en: "Every time you pass Kilometer Zero, you collect two thousand pesos.",
        tl: "Tuwing lalampas kayo sa Kilometer Zero, tatanggap kayo ng dalawang libong piso.",
      },
      {
        id: "turn-5",
        target: { kind: "ping" },
        en: "Cannot find your vehicle? On your turn, tap Find my token, and the board points at it. On a place's card, Show on board points at that place.",
        tl: "Hindi ninyo makita ang inyong sasakyan? Sa inyong tira, pindutin ang Find my token, at ituturo ito ng board. Sa kard ng isang lugar, ituturo naman ng Show on board ang lugar na iyon.",
      },
      {
        id: "turn-4",
        target: { kind: "history" },
        en: "When you are done, tap End turn. The board always says whose turn it is and what just happened.",
        tl: "Kapag tapos na kayo, pindutin ang End turn. Laging sinasabi ng board kung kanino ang tira at kung ano ang katatapos na nangyari.",
      },
    ],
  },
  {
    id: "property",
    title: { en: "Properties and rent", tl: "Mga pag-aari at upa" },
    steps: [
      {
        id: "property-1",
        target: sq(7),
        en: "Land on a place nobody owns, and you may buy it for the price shown. Here, Sampaloc costs one thousand pesos.",
        tl: "Kapag tumapak kayo sa lugar na wala pang may-ari, maaari ninyo itong bilhin sa presyong nakasulat. Dito, ang Sampaloc ay isang libong piso.",
      },
      {
        id: "property-2",
        target: sq(7),
        en: "Once it is yours, the square shows your badge and its rent right now. Anyone else who lands here pays you that rent.",
        tl: "Kapag sa inyo na ito, makikita sa parisukat ang inyong tsapa at ang kasalukuyang upa nito. Ang sinumang ibang tumapak dito ay magbabayad sa inyo ng upang iyon.",
      },
      {
        id: "property-3",
        target: { kind: "squares", indexes: [7, 8, 10] },
        en: "Own every place of one colour, and the rent doubles. Then you can build houses on them, evenly, up to a tower.",
        tl: "Kapag nasa inyo ang lahat ng lugar na iisa ang kulay, dodoble ang upa. Saka kayo makapagtatayo ng mga bahay sa mga ito, nang pantay-pantay, hanggang tore.",
      },
      {
        id: "property-4",
        target: { kind: "squares", indexes: [6, 11] },
        en: "Train stations and utilities can be bought too. Their rent grows the more of them you own.",
        tl: "Maaari ring bilhin ang mga istasyon ng tren at ang mga utility. Lumalaki ang upa ng mga ito habang dumarami ang inyong pag-aari.",
      },
    ],
  },
  {
    id: "special",
    title: { en: "Special squares", tl: "Mga natatanging parisukat" },
    steps: [
      {
        id: "special-1",
        target: { kind: "squares", indexes: [2, 14] },
        en: "Suerte and Tsismis give you a card. It might pay you, cost you, or move you somewhere else.",
        tl: "Ang Suerte at Tsismis ay nagbibigay sa inyo ng kard. Maaari kayong mabayaran, magbayad, o mailipat sa ibang lugar.",
      },
      {
        id: "special-2",
        target: { kind: "squares", indexes: [5, 33] },
        en: "Barangay Clearance Fee and Traffic Fine are paid to the bank.",
        tl: "Ang Barangay Clearance Fee at Traffic Fine ay binabayaran sa bangko.",
      },
      {
        id: "special-3",
        target: sq(27),
        en: "Land on Huli Ka!, and you go straight to Presinto.",
        tl: "Kapag tumapak kayo sa Huli Ka!, diretso kayo sa Presinto.",
      },
      {
        id: "special-4",
        target: sq(9),
        en: "In Presinto, you get three tries to roll doubles. Or pay five hundred pesos, or use a release card, to get out at once.",
        tl: "Sa Presinto, may tatlo kayong pagkakataong makakuha ng magkaparehong dice. O magbayad ng limandaang piso, o gumamit ng release card, upang makalabas agad.",
      },
      {
        id: "special-5",
        target: sq(18),
        en: "Luneta Rest Stop is a free stop. Nothing happens there.",
        tl: "Ang Luneta Rest Stop ay libreng hintuan. Walang nangyayari roon.",
      },
    ],
  },
  {
    id: "money",
    title: { en: "Money trouble", tl: "Problema sa pera" },
    steps: [
      {
        id: "money-1",
        target: phone("manage", "short"),
        en: "If your rent is more than your cash, the game waits while you raise it. Your phone shows how much you still need.",
        tl: "Kapag higit ang upa kaysa sa inyong pera, maghihintay ang laro habang nag-iipon kayo. Ipinapakita ng inyong telepono kung magkano pa ang kulang.",
      },
      {
        id: "money-2",
        target: phone("manage"),
        en: "Sell buildings back for half their cost, or mortgage a place for half its price. A mortgaged place earns no rent until you lift the mortgage.",
        tl: "Ibenta ang mga gusali sa kalahati ng halaga nito, o isangla ang isang lugar sa kalahati ng presyo nito. Ang nakasanglang lugar ay walang upa hanggang tubusin ninyo ito.",
      },
      {
        id: "money-4",
        target: phone("hand", "ready"),
        en: "When you have enough for the rent, your phone shows Pay rent, and how much you will have left. Tap it when you are ready.",
        tl: "Kapag sapat na ang inyong pera para sa upa, lilitaw sa inyong telepono ang Pay rent at kung magkano ang matitira sa inyo. Pindutin ito kapag handa na kayo.",
      },
      {
        id: "money-3",
        target: { kind: "placard" },
        en: "If you still cannot pay, you are bankrupt and out of the game. Everything you own goes to the player you owed.",
        tl: "Kapag hindi pa rin kayo makabayad, kayo ay bangkarote at wala na sa laro. Lahat ng inyong pag-aari ay mapupunta sa manlalarong inyong pinagkakautangan.",
      },
    ],
  },
  {
    id: "trade",
    title: { en: "Trading", tl: "Pakikipagpalitan" },
    steps: [
      {
        id: "trade-1",
        target: phone("trade"),
        en: "You can trade at any time, even when it is not your turn. Pick a player, choose what you give and what you get, and send the offer.",
        tl: "Maaari kayong makipagpalitan anumang oras, kahit hindi ninyo tira. Pumili ng manlalaro, piliin ang inyong ibibigay at kukunin, at ipadala ang alok.",
      },
      {
        id: "trade-2",
        target: phone("trade"),
        en: "They can accept, decline, or send a counter offer. Cash in a trade stays private: the board only says that cash was included.",
        tl: "Maaari nilang tanggapin, tanggihan, o tapatan ito ng ibang alok. Lihim ang perang kasama sa palitan: sinasabi lamang ng board na may kasamang pera.",
      },
      {
        id: "trade-3",
        target: { kind: "center" },
        en: "If you receive a mortgaged place, you pay the bank a fee of ten percent of its mortgage value.",
        tl: "Kapag nakatanggap kayo ng lugar na nakasangla, magbabayad kayo sa bangko ng bayad na sampung porsiyento ng halaga ng sangla nito.",
      },
    ],
  },
  {
    id: "end",
    title: { en: "How it ends", tl: "Paano nagtatapos" },
    steps: [
      {
        id: "end-1",
        target: { kind: "clock" },
        en: "The game clock counts down. When it reaches zero, the current turn is the final turn.",
        tl: "Bumibilang pababa ang orasan ng laro. Pagdating nito sa sero, ang kasalukuyang tira ang huling tira.",
      },
      {
        id: "end-2",
        target: { kind: "placard" },
        en: "Then everyone's net worth is counted: cash, plus the value of places and buildings. The highest wins.",
        tl: "Saka bibilangin ang kabuuang yaman ng bawat isa: pera, kasama ang halaga ng mga lugar at gusali. Ang pinakamataas ang mananalo.",
      },
      {
        id: "end-3",
        target: { kind: "center" },
        en: "You are ready! The host can start the game. Voice by Bella, made with ElevenLabs.",
        tl: "Handa na kayo! Maaari nang simulan ng host ang laro. Boses ni Bella, ginawa gamit ang ElevenLabs.",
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
    tl: "Magkapareho! Tumira muli. Ngunit ang tatlong sunod-sunod ay magdadala sa inyo sa Presinto.",
  },
  {
    id: "presinto",
    target: sq(9),
    en: "In Presinto, try to roll doubles, up to three tries. Or pay five hundred pesos, or use a release card.",
    tl: "Sa Presinto, subukang makakuha ng magkaparehong dice, hanggang tatlong beses. O magbayad ng limandaang piso, o gumamit ng release card.",
  },
  {
    id: "build",
    target: { kind: "placard" },
    en: "A full colour set! Rent doubles, and you can now build houses on the Properties tab.",
    tl: "Buong kulay! Doble na ang upa, at maaari na kayong magtayo ng mga bahay sa Properties.",
  },
  {
    id: "debt",
    target: { kind: "placard" },
    en: "Not enough cash. Sell buildings or mortgage places on the Properties tab. If you owe rent, tap Pay rent when you are ready.",
    tl: "Kulang ang pera. Magbenta ng gusali o magsangla ng lugar sa Properties. Kung upa ang utang, pindutin ang Pay rent kapag handa na kayo.",
  },
  {
    id: "offer",
    target: { kind: "center" },
    en: "A trade offer! Open the Trade tab to accept, decline, or send a counter offer.",
    tl: "May alok na palitan! Buksan ang Trade upang tanggapin, tanggihan, o tapatan ito ng ibang alok.",
  },
];

/** Every line, chapters first, then tips. */
export function allLines(): Line[] {
  return [...CHAPTERS.flatMap((c) => c.steps), ...TIPS];
}

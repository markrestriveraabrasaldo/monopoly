import { AUCTION_STEP, liftCost, manilaContent as C, squareIndex, transferFee, type DistrictSquare } from "@mte/engine";
import { money } from "../lib/format";
import type { Lang } from "../tutorial/script";

/**
 * The "Paano 'to?" topics: one short page for each rule that confuses new players. The wording and the order
 * of the blocks are the approved design (openspec change add-help-topics). Amounts are read from the game's own
 * content, so a page can never show a price the game does not charge.
 */
export type Words = Record<Lang, string>;
export type Tone = "good" | "bad" | "plain" | "muted";

export interface DiceExample {
  dice: [number, number];
  says: Words;
  tone: Tone;
}
export interface Step {
  title: Words;
  text: Words;
  dice?: DiceExample[];
  /** Shows the release card's logo beside the step. */
  release?: true;
}
export interface Row {
  label: Words;
  value: Words;
  tone: Tone;
  /** Little cards in front of the row: how many stations or utilities it is about. */
  cards?: { kind: "transit" | "utility"; n: number };
}
export type Block =
  | { kind: "steps"; title: Words; steps: Step[] }
  | { kind: "table"; title: Words; before?: Words; rows: Row[]; after?: Words; dice?: DiceExample };

export type TopicId = "doubles" | "presinto" | "colour" | "stations" | "short" | "mortgage" | "bank" | "auction" | "trade" | "time";

export interface Topic {
  id: TopicId;
  title: Words;
  /** What the topic answers, shown under its name in the list. */
  about: Words;
  intro: Words;
  blocks: Block[];
  note?: { lead: Words; text: Words };
  /** The recordings Listen plays, in order. */
  voice: string[];
  /** Shown first when the host turned this off. */
  off?: Words;
}

const same = (s: string): Words => ({ en: s, tl: s });
const plus = (n: number) => `+${money(n)}`;
const minus = (n: number) => `−${money(n)}`;

/** The place the examples use. */
export const EXAMPLE = squareIndex("Sampaloc");
const place = C.squares[EXAMPLE] as DistrictSquare;
const taxRows: Row[] = C.squares.flatMap((s) => (s.kind === "tax" ? [{ label: same(s.name), value: same(minus(s.amount)), tone: "bad" as const }] : []));
const HALF: Words = { en: "½ price", tl: "½ presyo" };
const UTILITY_ROLL: [number, number] = [3, 4];
const rollTotal = UTILITY_ROLL[0] + UTILITY_ROLL[1];
const perPip = C.utilityMultiplier[0];

export const TOPICS: Topic[] = [
  {
    id: "doubles",
    title: same("Doubles"),
    about: { en: "When you roll again", tl: "Kailan ka magro-roll ulit" },
    intro: { en: "Doubles means both dice show the same number.", tl: "Doubles ang tawag pag pareho ang lumabas sa dalawang dice." },
    blocks: [
      {
        kind: "steps",
        title: { en: "When you roll doubles", tl: "Pag naka-doubles ka" },
        steps: [
          {
            title: { en: "First doubles", tl: "Unang doubles" },
            text: { en: "Finish what happens where you landed, then roll again.", tl: "Tapusin muna ang gagawin sa napuntahan mo, tapos roll ka ulit." },
            dice: [{ dice: [4, 4], says: { en: "Roll again!", tl: "Roll ulit!" }, tone: "good" }],
          },
          {
            title: { en: "Second in a row", tl: "Pangalawang sunod" },
            text: { en: "The same: roll again.", tl: "Pareho lang, roll ka ulit." },
            dice: [{ dice: [1, 1], says: { en: "Roll again!", tl: "Roll ulit!" }, tone: "good" }],
          },
          {
            title: { en: "Third in a row", tl: "Pangatlong sunod" },
            text: { en: "You do not move. You go straight to Presinto.", tl: "Hindi ka na aandar. Diretso ka sa Presinto." },
            dice: [{ dice: [6, 6], says: same("Presinto!"), tone: "bad" }],
          },
        ],
      },
    ],
    note: {
      lead: { en: "In Presinto:", tl: "Sa Presinto:" },
      text: { en: "doubles only get you out. They do not give you another roll.", tl: "ang doubles ay para makalabas ka lang. Wala itong dagdag na roll." },
    },
    voice: ["turn-2"],
  },
  {
    id: "presinto",
    title: same("Presinto"),
    about: { en: "How to get out", tl: "Paano makalabas" },
    intro: {
      en: "You go to Presinto when you land on Huli Ka!, roll three doubles in a row, or a card sends you.",
      tl: "Nasa Presinto ka kapag napunta ka sa Huli Ka!, naka-tatlong sunod na doubles, o sinabi ng card.",
    },
    blocks: [
      {
        kind: "steps",
        title: { en: "Three ways to get out", tl: "Tatlong paraan para makalabas" },
        steps: [
          {
            title: { en: "Roll doubles", tl: "Maka-doubles" },
            text: {
              en: "You get three tries, one each turn. Roll doubles and you are out, and you move right away.",
              tl: "May tatlong try ka, isa bawat turn. Pag naka-doubles ka, labas ka na at aandar agad.",
            },
            dice: [
              { dice: [5, 5], says: { en: "You're out!", tl: "Labas na!" }, tone: "good" },
              { dice: [3, 6], says: { en: "Try again next turn", tl: "Try ulit sa susunod na turn" }, tone: "muted" },
            ],
          },
          {
            title: { en: `Pay ${money(C.releaseFee)}`, tl: `Magbayad ng ${money(C.releaseFee)}` },
            text: { en: "Pay before you roll, then roll as usual.", tl: "Bayaran bago mag-roll, tapos roll ka na gaya ng dati." },
          },
          {
            title: { en: "Use a release card", tl: "Gumamit ng release card" },
            text: { en: "If you have one, use it before you roll.", tl: "Kung may hawak ka, gamitin ito bago mag-roll." },
            release: true,
          },
        ],
      },
    ],
    note: {
      lead: { en: "Remember:", tl: "Tandaan:" },
      text: {
        en: `if your third try is not doubles, you have to pay ${money(C.releaseFee)}.`,
        tl: `pag hindi ka naka-doubles sa ikatlong try, kailangan mo nang magbayad ng ${money(C.releaseFee)}.`,
      },
    },
    voice: ["special-3", "special-4"],
  },
  {
    id: "colour",
    title: { en: "Full colour and houses", tl: "Kumpletong kulay at bahay" },
    about: { en: "When rent doubles", tl: "Kailan dodoble ang renta" },
    intro: {
      en: "A colour is complete when you own every place in it. Its rent doubles, and you can build.",
      tl: "Kumpleto ang kulay pag sa 'yo ang lahat ng lugar na may ganitong kulay. Doble na ang renta, at puwede ka nang magtayo.",
    },
    blocks: [
      {
        kind: "table",
        title: { en: `Example: rent on ${place.name}`, tl: `Halimbawa: renta sa ${place.name}` },
        rows: [
          { label: { en: "Place only", tl: "Lugar lang" }, value: same(money(place.rent[0])), tone: "plain" },
          { label: { en: "Full colour", tl: "Kumpletong kulay" }, value: same(money(place.rent[0] * 2)), tone: "plain" },
          { label: { en: "1 house", tl: "1 bahay" }, value: same(money(place.rent[1]!)), tone: "plain" },
          { label: { en: "2 houses", tl: "2 bahay" }, value: same(money(place.rent[2]!)), tone: "plain" },
          { label: { en: "3 houses", tl: "3 bahay" }, value: same(money(place.rent[3]!)), tone: "plain" },
          { label: { en: "4 houses", tl: "4 na bahay" }, value: same(money(place.rent[4]!)), tone: "plain" },
          { label: same("Tower"), value: same(money(place.rent[5]!)), tone: "plain" },
        ],
      },
      {
        kind: "steps",
        title: { en: "When you build", tl: "Pag magtatayo ka" },
        steps: [
          { title: { en: "On your turn or while waiting", tl: "Sa turn mo o habang naghihintay" }, text: { en: "Go to Properties and tap Build. If you are waiting, it happens when the turn ends.", tl: "Pumunta sa Properties at i-tap ang Build. Kung naghihintay ka, matutuloy 'yon pag natapos ang turn." } },
          { title: { en: "Build evenly", tl: "Pantay-pantay dapat" }, text: { en: "Every place gets one before any place gets two.", tl: "Tig-isa muna ang lahat bago magdalawa ang isa." } },
          { title: { en: "Nothing mortgaged", tl: "Walang nakasangla" }, text: { en: "First lift any mortgage in that colour.", tl: "Tubusin muna ang nakasangla sa kulay na 'yon." } },
        ],
      },
    ],
    note: {
      lead: { en: "Remember:", tl: "Tandaan:" },
      text: { en: "only a place without houses gets double rent.", tl: "nagdodoble lang ang renta ng lugar na wala pang bahay." },
    },
    voice: ["property-3"],
  },
  {
    id: "stations",
    title: { en: "Stations and utilities", tl: "Train at utility" },
    about: { en: "How their rent is worked out", tl: "Paano kinukuwenta ang renta" },
    intro: { en: "You cannot build here. Rent grows as you own more of them.", tl: "Walang bahay dito. Lumalaki ang renta kapag mas marami kang hawak." },
    blocks: [
      {
        kind: "table",
        title: { en: "Train stations", tl: "Train station" },
        rows: C.transitRent.map((rent, i) => ({
          label: { en: `${i + 1} station${i ? "s" : ""}`, tl: `${i + 1} station` },
          value: same(money(rent)),
          tone: "plain" as const,
          cards: { kind: "transit" as const, n: i + 1 },
        })),
      },
      {
        kind: "table",
        title: { en: "Power and water", tl: "Kuryente at tubig" },
        before: { en: "It depends on the dice of whoever lands there.", tl: "Depende sa dice ng napadpad." },
        rows: C.utilityMultiplier.map((m, i) => ({
          label: { en: `${i + 1} ${i ? "utilities" : "utility"}`, tl: `${i + 1} utility` },
          value: same(`dice × ${money(m)}`),
          tone: "plain" as const,
          cards: { kind: "utility" as const, n: i + 1 },
        })),
        dice: { dice: UTILITY_ROLL, says: same(`${rollTotal} × ${money(perPip)} = ${money(rollTotal * perPip)}`), tone: "good" },
      },
    ],
    voice: ["property-4"],
  },
  {
    id: "short",
    title: { en: "Short on rent", tl: "Kulang sa renta" },
    about: { en: "What to do, and when you're bankrupt", tl: "Ano'ng gagawin at kailan bankrupt" },
    intro: { en: "You are not bankrupt right away. You can raise the money first.", tl: "Hindi ka agad bankrupt. Puwede ka munang mag-ipon ng pambayad." },
    blocks: [
      {
        kind: "steps",
        title: { en: "What you can do", tl: "Ano'ng puwede mong gawin" },
        steps: [
          { title: { en: "Sell houses", tl: "Magbenta ng bahay" }, text: { en: "You get back half of what they cost.", tl: "Kalahati ng presyo ang babalik sa 'yo." } },
          { title: { en: "Mortgage a place", tl: "Magsangla ng lugar" }, text: { en: "You get half its price too.", tl: "Kalahati rin ng presyo ang makukuha mo." } },
          { title: { en: "Trade", tl: "Makipag-trade" }, text: { en: "Offer a place for cash.", tl: "Mag-offer ng lugar kapalit ng cash." } },
          { title: { en: "Tap Pay rent", tl: "I-tap ang Pay rent" }, text: { en: "It shows in Hand once you have enough cash.", tl: "Lalabas ito sa Hand pag sapat na ang cash mo." } },
        ],
      },
    ],
    note: {
      lead: { en: "If your turn runs out of time:", tl: "Pag naubos ang oras ng turn mo:" },
      text: {
        en: "the game sells and mortgages for you. If it is still not enough, you are bankrupt, and what is left goes to the player you owe.",
        tl: "ang game na ang magbebenta at magsasangla para sa 'yo. Pag kulang pa rin, bankrupt ka na, at mapupunta ang natitira sa player na pinagkakautangan mo.",
      },
    },
    voice: ["money-1", "money-4", "money-3"],
  },
  {
    id: "mortgage",
    title: { en: "Mortgage", tl: "Sangla" },
    about: { en: "What happens to your place", tl: "Ano'ng mangyayari sa lugar mo" },
    intro: {
      en: "Need cash? Mortgage a place to the bank. It is still yours, but it earns no rent.",
      tl: "Kailangan ng cash? Isangla ang lugar mo sa bangko. Sa 'yo pa rin ito, pero walang renta habang nakasangla.",
    },
    blocks: [
      {
        kind: "table",
        title: { en: `Example: ${place.name}, ${money(place.price)}`, tl: `Halimbawa: ${place.name}, ${money(place.price)}` },
        rows: [
          { label: { en: "When you mortgage it", tl: "Pag isinangla mo" }, value: same(plus(place.mortgageValue)), tone: "good" },
          { label: { en: "When you lift it", tl: "Pag tinubos mo" }, value: same(minus(liftCost(EXAMPLE))), tone: "bad" },
        ],
        after: {
          en: "You get half the price. To lift the mortgage, you return that plus 10%.",
          tl: "Kalahati ng presyo ang makukuha mo. Pag tinubos, ibabalik mo 'yon at may dagdag na 10%.",
        },
      },
      {
        kind: "steps",
        title: { en: "Before you mortgage", tl: "Bago magsangla" },
        steps: [
          {
            title: { en: "Sell the houses first", tl: "Ibenta muna ang mga bahay" },
            text: { en: "No place of the same colour may have a house.", tl: "Dapat walang bahay ang lahat ng lugar na kapareho ng kulay." },
          },
          {
            title: { en: "On your turn or while waiting", tl: "Sa turn mo o habang naghihintay" },
            text: { en: "If you are waiting, it happens when the turn ends. If you are paying off a debt, it happens right away.", tl: "Kung naghihintay ka, matutuloy 'yon pag natapos ang turn. Kung may utang kang binabayaran, agad 'yon." },
          },
        ],
      },
    ],
    note: {
      lead: { en: "In a trade:", tl: "Sa trade:" },
      text: {
        en: `whoever receives a mortgaged place pays the bank 10%. For ${place.name}, ${money(transferFee(EXAMPLE))}. It stays mortgaged.`,
        tl: `ang tatanggap ng nakasanglang lugar ay magbabayad ng 10% sa bangko. Sa ${place.name}, ${money(transferFee(EXAMPLE))}. Nakasangla pa rin ito.`,
      },
    },
    voice: ["money-2", "trade-3"],
  },
  {
    id: "bank",
    title: { en: "The bank", tl: "Ang bangko" },
    about: { en: "When it pays you, and when you pay", tl: "Kailan ka babayaran at magbabayad" },
    intro: { en: "The bank is not a player. The game runs it.", tl: "Hindi player ang bangko. Ang game ang humahawak nito." },
    blocks: [
      {
        kind: "table",
        title: { en: "The bank pays you", tl: "Babayaran ka ng bangko" },
        rows: [
          { label: { en: "Passing Kilometer Zero", tl: "Pagdaan sa Kilometer Zero" }, value: same(plus(C.startPay)), tone: "good" },
          { label: { en: "Selling a house", tl: "Pagbenta ng bahay" }, value: HALF, tone: "good" },
          { label: { en: "Mortgaging a place", tl: "Pagsangla ng lugar" }, value: HALF, tone: "good" },
        ],
      },
      {
        kind: "table",
        title: { en: "You pay the bank", tl: "Magbabayad ka sa bangko" },
        rows: [
          { label: { en: "Buying a place or house", tl: "Pagbili ng lugar o bahay" }, value: { en: "its price", tl: "presyo nito" }, tone: "bad" },
          ...taxRows,
          { label: { en: "Leaving Presinto", tl: "Paglabas sa Presinto" }, value: same(minus(C.releaseFee)), tone: "bad" },
          { label: { en: "Lifting a mortgage (return what you got)", tl: "Pagtubos ng sangla (ibalik ang nakuha)" }, value: same("+10%"), tone: "bad" },
        ],
      },
    ],
    note: {
      lead: { en: "The bank does not lend money.", tl: "Hindi nagpapautang ang bangko." },
      text: { en: "If you are short, sell houses, mortgage or trade.", tl: "Pag kulang ang pera mo, magbenta ng bahay, magsangla, o makipag-trade." },
    },
    voice: ["help-bank"],
  },
  {
    id: "auction",
    title: same("Auction"),
    about: { en: "When nobody buys a place", tl: "Pag walang bumili ng lugar" },
    intro: {
      en: "When a player doesn't buy the place they landed on, everyone can bid for it. The highest bid wins.",
      tl: "Pag hindi binili ng player ang napuntahan niyang lugar, puwede itong i-bid ng lahat. Ang pinakamataas na bid ang panalo.",
    },
    blocks: [
      {
        kind: "steps",
        title: { en: "How to bid", tl: "Paano mag-bid" },
        steps: [
          {
            title: { en: "Tap how much to add", tl: "I-tap kung magkano ang idadagdag" },
            text: {
              en: `Bidding starts at ${money(AUCTION_STEP)}. Each bid is at least ${money(AUCTION_STEP)} higher than the last.`,
              tl: `Sa ${money(AUCTION_STEP)} nagsisimula ang bid. Bawat bagong bid, mas mataas ng ${money(AUCTION_STEP)} o higit pa.`,
            },
          },
          {
            title: { en: "Watch the time", tl: "Bantayan ang oras" },
            text: {
              en: "You have 15 seconds. A late bid leaves at least 8 seconds for the others.",
              tl: "May 15 segundo kayo. Pag may nag-bid sa dulo, may 8 segundo pa ang iba.",
            },
          },
          {
            title: { en: "Pay only if you win", tl: "Magbabayad ka lang pag nanalo" },
            text: { en: "You pay the bank what you bid, even if it is less than the price.", tl: "Babayaran mo sa bangko ang bid mo, kahit mas mababa pa sa presyo." },
          },
        ],
      },
      {
        kind: "steps",
        title: { en: "Good to know", tl: "Dapat tandaan" },
        steps: [
          {
            title: { en: "Everyone can join", tl: "Puwedeng sumali ang lahat" },
            text: { en: "Also the player who did not buy it. Not if you owe money.", tl: "Pati ang player na hindi bumili. Hindi puwede kung may utang ka." },
          },
          {
            title: { en: "You can't bid more than your cash", tl: "Hanggang sa cash mo lang" },
            text: { en: "Building, mortgages and trades wait until the auction is over.", tl: "Hintayin munang matapos ang auction bago magtayo, magsangla o makipag-trade." },
          },
          {
            title: { en: "Bankrupt to the bank", tl: "Pag may na-bankrupt sa bangko" },
            text: { en: "That player's places are auctioned too, one after another.", tl: "Isa-isa ring ia-auction ang mga lugar ng player na 'yon." },
          },
        ],
      },
    ],
    note: {
      lead: { en: "Nobody bids?", tl: "Walang nag-bid?" },
      text: { en: "The place stays with the bank.", tl: "Sa bangko pa rin ang lugar." },
    },
    voice: ["property-5", "property-6"],
    off: {
      en: "The host turned auctions off for this game, so a place nobody buys stays unowned.",
      tl: "Naka-off ang auction sa game na 'to, kaya walang may-ari ang lugar na hindi binili.",
    },
  },
  {
    id: "trade",
    title: same("Trade"),
    about: { en: "When you can, and with whom", tl: "Kailan at kanino puwede" },
    intro: { en: "You can trade places, cash and release cards.", tl: "Puwedeng i-trade ang lugar, cash, at release card." },
    blocks: [
      {
        kind: "steps",
        title: { en: "When you can trade", tl: "Kailan puwede" },
        steps: [
          {
            title: { en: "Any time, with anyone", tl: "Kahit kailan, kahit kanino" },
            text: {
              en: "You can trade on your turn and while you wait. Only a pause or an auction stops it.",
              tl: "Puwede kang makipag-trade pag turn mo at habang naghihintay ka. Bawal lang pag naka-pause o may auction.",
            },
          },
          {
            title: { en: "When it happens", tl: "Kailan matutuloy" },
            text: {
              en: "With the player on turn, it happens at once. Between two waiting players, it happens when the turn ends, and nobody can take it back.",
              tl: "Pag kasama ang naka-turn, tuloy agad. Pag pareho kayong naghihintay, matutuloy pag natapos ang turn, at wala nang bawian.",
            },
          },
          {
            title: { en: "One offer per player", tl: "Isang offer bawat player" },
            text: {
              en: "You and another player can have one offer open at a time. It stays open for one round, until everyone has had a turn.",
              tl: "Isang offer lang ang bukas sa pagitan ninyong dalawa. Bukas 'yon nang isang ikot, hanggang maka-turn ang lahat.",
            },
          },
          {
            title: { en: "No houses in the colour", tl: "Walang bahay sa kulay" },
            text: {
              en: "A place cannot be traded while any place of its colour has a house.",
              tl: "Hindi puwedeng i-trade ang lugar kung may bahay ang kahit alin sa kulay nito.",
            },
          },
        ],
      },
    ],
    note: {
      lead: { en: "Cash is secret.", tl: "Secret ang cash." },
      text: { en: "The board only says that cash was included, not how much.", tl: "Sasabihin lang ng board na may kasamang cash, pero hindi kung magkano." },
    },
    voice: ["trade-1", "trade-2"],
  },
  {
    id: "time",
    title: { en: "When time runs out", tl: "Pag naubos ang oras" },
    about: { en: "How the winner is chosen", tl: "Paano pinipili ang panalo" },
    intro: {
      en: "When the clock reaches zero, the current turn is finished. Then everyone's wealth is counted.",
      tl: "Pag zero na ang orasan, tatapusin lang ang turn na 'yon. Tapos, bibilangin ang yaman ng bawat isa.",
    },
    blocks: [
      {
        kind: "table",
        title: { en: "How wealth is counted", tl: "Paano binibilang ang yaman" },
        rows: [
          { label: same("Cash"), value: { en: "all of it", tl: "buo" }, tone: "good" },
          { label: { en: "Places", tl: "Lugar" }, value: { en: "full price", tl: "buong presyo" }, tone: "good" },
          { label: { en: "Mortgaged places", tl: "Nakasanglang lugar" }, value: HALF, tone: "good" },
          { label: { en: "Houses and towers", tl: "Bahay at tower" }, value: { en: "full cost", tl: "buong halaga" }, tone: "good" },
        ],
      },
      {
        kind: "steps",
        title: { en: "Who wins", tl: "Sino ang panalo" },
        steps: [
          { title: { en: "The richest player", tl: "Ang pinakamayaman" }, text: { en: "In a tie, they share the win.", tl: "Pag tie, pareho silang panalo." } },
          {
            title: { en: "Or the last one left", tl: "O ang huling natira" },
            text: { en: "If everyone else is bankrupt, you win at once, even with time left.", tl: "Pag bankrupt na ang lahat ng iba, panalo na agad kahit may oras pa." },
          },
        ],
      },
    ],
    note: {
      lead: { en: "No time limit?", tl: "Walang time limit?" },
      text: { en: "The game goes on until one player is left.", tl: "Tuloy ang game hanggang isa na lang ang natitira." },
    },
    voice: ["end-1", "end-2"],
  },
];

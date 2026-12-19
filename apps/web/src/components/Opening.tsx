import { useEffect, useState } from "react";
import { manilaContent as C } from "@mte/engine";
import { DISTRICT_LANDMARKS, Landmark, TokenArt } from "../art";
import { LobbyFlags } from "../board/Moments";

/** What the screen is waiting for, in order: the server makes the room, this screen connects, the room's state (with its QR code) arrives. */
export type OpeningStep = 0 | 1 | 2;

const STEPS = [
  { title: "Making your game room", why: "The game server sets up a private room just for this game." },
  { title: "Connecting this screen", why: "This screen links up with the room, so it can show the board." },
  { title: "Getting the QR code ready", why: "Next, everyone scans it with their phone to join." },
];
/** Classic lines painted on real jeepneys, shown on the route sign: three different ones each game, one per step. */
export const SIGN_LINES: readonly string[] = [
  "GOD KNOWS HUDAS NOT PAY",
  "BARYA LANG PO SA UMAGA",
  "BASTA DRIVER, SWEET LOVER",
  "KATAS NG SAUDI",
  "PASSING SIDE, SUICIDE",
  "GOD IS MY CO-PILOT",
];
const VIA = ["SERVER", "WI-FI", "QR CODE"];
const SKYLINE = ["tondo", "quiapo", "binondo", "intramuros", "ermita", "malate", "cubao", "rockwell", "ortigas", "bgc"];
const landmarkIndex = (key: string) => Number(Object.keys(DISTRICT_LANDMARKS).find((i) => DISTRICT_LANDMARKS[Number(i)] === key));

function Check() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="11" fill="#2f7d46" stroke="#1b1b1b" strokeWidth="2" />
      <path d="M6.5 12.5l3.6 3.6 7.4-8" fill="none" stroke="#fbf6e6" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** The steps as a list: done ones ticked, the current one busy with a line on why, later ones waiting. */
function StepList({ step }: { step: OpeningStep }) {
  return (
    <ol className="opening-steps">
      {STEPS.map((s, i) => (
        <li key={s.title} className={i < step ? "done" : i === step ? "now" : "later"} aria-current={i === step ? "step" : undefined}>
          <span className="opening-mark">{i < step ? <Check /> : <b>{i + 1}</b>}</span>
          <span>
            <b>{s.title}</b>
            {i === step && <small>{s.why}</small>}
          </span>
        </li>
      ))}
    </ol>
  );
}

/**
 * A night-to-morning drive through Manila: the sky brightens at each step while the city scrolls past a jeepney whose route sign flips.
 * Light enough for a TV: only slides (transform) and fades (opacity) move, and no filters.
 */
function Drive({ step }: { step: OpeningStep }) {
  // Three different lines, shuffled once when the screen opens.
  const [jokes] = useState(() => [...SIGN_LINES].sort(() => Math.random() - 0.5).slice(0, 3));
  const jeep = C.tokens.find((t) => t.id === "jeepney") ?? { id: "jeepney", color: "#c81e1e" };
  return (
    <div className={`opening-drive s${step}`} aria-hidden="true">
      <i className="sky dawn" />
      <i className="sky day" />
      <i className="sun" />
      {Array.from({ length: 14 }, (_, i) => (
        <i key={i} className="star" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 45}%` }} />
      ))}
      <div className="city">
        {/* Twice, so the strip can start over without a gap. */}
        <div className="strip">
          {[...SKYLINE, ...SKYLINE].map((k, i) => (
            <Landmark key={i} index={landmarkIndex(k)} />
          ))}
        </div>
      </div>
      <i className="dim" />
      <div className="road" />
      <div className="rig">
        <div className="route">
          <small>VIA {VIA[step]}</small>
          <b key={step}>{jokes[step]}</b>
        </div>
        <TokenArt id={jeep.id} color={jeep.color} />
      </div>
      <span className="km">{step + 1}/3</span>
    </div>
  );
}

/** Shown on the shared screen from the moment "Start a new game" is pressed until the lobby and its QR code appear. Says what is happening, and what to do if it takes long. */
export function Opening({ step, trying = 0 }: { step: OpeningStep; trying?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    setSlow(false);
    const t = setTimeout(() => setSlow(true), 7000);
    return () => clearTimeout(t);
  }, [step]);
  return (
    <main className="opening" aria-busy="true">
      <LobbyFlags />
      <section className="opening-card" role="status" aria-live="polite">
        <h1 className="opening-title">Opening your game</h1>
        <Drive step={step} />
        <StepList step={step} />
        {(slow || trying > 1) && (
          <p className="opening-slow">
            {trying > 1 ? `Still trying to connect (try ${trying}). ` : "This is taking longer than usual. "}
            Check that this screen is on the internet. It keeps trying by itself.
          </p>
        )}
      </section>
    </main>
  );
}

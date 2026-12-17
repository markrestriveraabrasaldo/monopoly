import { useLayoutEffect, useRef } from "react";
import { formatClock } from "../components/Countdown";
import { HelpDesk } from "../help/HelpDesk";
import { AuctionCard } from "../phone/AuctionCard";
import { Hand } from "../phone/Hand";
import { Lobby } from "../phone/Lobby";
import { Manage } from "../phone/Manage";
import { Session } from "../phone/Session";
import { onResize } from "../lib/onResize";
import { PHONE_TABS } from "../phone/tabs";
import { Trade } from "../phone/Trade";
import type { Lang, PhoneTab } from "../tutorial/script";
import { DEMO_DRAFT, DEMO_PLACE, type Scene } from "../tutorial/demo";

const nothing = () => Promise.resolve({ ok: true });
const ignore = () => {};
/** The width the phone's screens are laid out at before they are scaled to fit the drawn phone. */
const WIDTH = 345;

/**
 * The phone on the board during the tour. It shows the game's own phone screens with the example game in them,
 * so it can never fall behind what players have in their hands. Nothing on it can be pressed.
 */
export function TutorialPhone({ scene, tab, press, drafting = false, lobby = false, lang = "en", label }: { scene: Scene; tab: PhoneTab | null; press?: string; drafting?: boolean; /** The page before the game starts. */ lobby?: boolean; /** The tour's language, which help on this phone is in too. */ lang?: Lang; label: string }) {
  const screen = useRef<HTMLDivElement | null>(null);
  const page = useRef<HTMLDivElement | null>(null);
  const { pub, priv } = scene;
  const props = { pub, priv, act: nothing, point: nothing, openCard: ignore, goTo: ignore };
  const shownTab = tab ?? "hand";

  // After every draw: a screen that redraws itself can replace the button that had the ring.
  useLayoutEffect(() => {
    const box = screen.current;
    const el = page.current;
    if (!box || !el) return;
    const fit = () => {
      const scale = box.clientWidth / WIDTH || 1;
      el.style.transform = `scale(${scale})`;
      for (const b of el.querySelectorAll("[data-press]")) b.removeAttribute("data-press");
      const button = press ? [...el.querySelectorAll("button, .setting-row")].find((b) => b.textContent?.trim().startsWith(press)) : undefined;
      button?.setAttribute("data-press", "");
      // A long screen is scrolled, as a thumb would, until the button the voice talks about can be seen.
      const bottom = button ? button.getBoundingClientRect().bottom - el.getBoundingClientRect().top + 24 * scale : 0;
      const up = Math.max(0, bottom - box.clientHeight);
      el.style.top = `${-up}px`;
    };
    // The page too: its text gets taller or shorter when the game's letters arrive.
    const stops = [onResize(box, fit), onResize(el, fit)];
    return () => stops.forEach((stop) => stop?.());
  });

  return (
    <div className="drawn-phone" data-tutorial-phone aria-label={label}>
      <div className="dp-screen" ref={screen} inert>
        <div className="phone dp-page" ref={page} style={{ width: WIDTH }}>
          <header className="phone-top">
            <span>{pub.players.find((p) => p.id === priv.seat)?.nickname}</span>
            {!lobby && <span>{formatClock(scene.gameMs)} left</span>}
          </header>
          {lobby ? (
            <Lobby pub={scene.lobby} seat={priv.seat} act={nothing} />
          ) : (
            <HelpDesk at={shownTab} auctions myTurn={false} hostLang={lang} goToHand={ignore}>
              {pub.auction && <AuctionCard pub={pub} priv={priv} act={nothing} ms={pub.auction.endsInMs} />}
              {shownTab === "hand" && <Hand {...props} />}
              {shownTab === "manage" && <Manage {...props} start={DEMO_PLACE} />}
              {shownTab === "trade" && <Trade key={String(drafting)} {...props} start={drafting ? DEMO_DRAFT : undefined} />}
              {shownTab === "options" && <Session {...props} roomId="" transfer={null} requestTransfer={ignore} sound setSound={ignore} motion="full" setMotion={ignore} phoneSounds={{ on: true, set: ignore }} />}
            </HelpDesk>
          )}
        </div>
      </div>
      {!lobby && (
        <nav className="dp-tabs">
          {PHONE_TABS.map(([id, name]) => (
            <span key={id} data-tab={id} className={`dp-tab${tab === id ? " lit" : ""}`}>
              {name}
            </span>
          ))}
        </nav>
      )}
    </div>
  );
}

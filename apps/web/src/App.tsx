import { lazy, Suspense, useEffect, useState } from "react";
import { ConfirmProvider } from "./components/ConfirmDialog";
import { Home } from "./Home";
import { Opening } from "./components/Opening";
import { parseRoute } from "./lib/routes";
import { boardStore } from "./lib/storage";
import { useKeysLost, useRemote } from "./lib/remote";

// Each screen fetches only its own part of the game.
const BoardApp = lazy(() => import("./board/BoardApp").then((m) => ({ default: m.BoardApp })));
const PhoneApp = lazy(() => import("./phone/PhoneApp").then((m) => ({ default: m.PhoneApp })));

/** The shared screens can be used with a TV remote; phones are touched. */
function Remote({ board = false }: { board?: boolean }) {
  useRemote();
  const keys = useKeysLost();
  if (!keys) return null;
  return (
    <p className={board ? "banner remote-lost on-board" : "banner remote-lost"} role="status">
      {keys === "wait" ? "One moment. The remote works again in about 3 seconds." : "Remote not working? Point at the game and press OK once."}
    </p>
  );
}

export function App() {
  return (
    <Suspense fallback={null}>
      <Screen />
    </Suspense>
  );
}

function Screen() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const route = parseRoute(hash);
  switch (route.name) {
    case "board":
      return (
        <ConfirmProvider tv key={route.roomId}>
          <Remote board />
          <Suspense fallback={<Opening step={1} />}>
            <BoardApp roomId={route.roomId} boardSecret={route.boardSecret} joinSecret={route.joinSecret ?? boardStore.get(route.roomId)?.joinSecret ?? null} />
          </Suspense>
        </ConfirmProvider>
      );
    case "join":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} joinSecret={route.joinSecret} />;
    case "move":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} moveCode={route.code} />;
    case "play":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} />;
    default:
      return (
        <>
          <Remote />
          <Home />
        </>
      );
  }
}

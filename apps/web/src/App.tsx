import { useEffect, useState } from "react";
import { BoardApp } from "./board/BoardApp";
import { Home } from "./Home";
import { parseRoute } from "./lib/routes";
import { boardStore } from "./lib/storage";
import { PhoneApp } from "./phone/PhoneApp";

export function App() {
  const [hash, setHash] = useState(() => location.hash);
  useEffect(() => {
    const on = () => setHash(location.hash);
    window.addEventListener("hashchange", on);
    return () => window.removeEventListener("hashchange", on);
  }, []);
  const route = parseRoute(hash);
  switch (route.name) {
    case "board":
      return <BoardApp key={route.roomId} roomId={route.roomId} boardSecret={route.boardSecret} joinSecret={route.joinSecret ?? boardStore.get(route.roomId)?.joinSecret ?? null} />;
    case "join":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} joinSecret={route.joinSecret} />;
    case "move":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} moveCode={route.code} />;
    case "play":
      return <PhoneApp key={`p${route.roomId}`} roomId={route.roomId} />;
    default:
      return <Home />;
  }
}

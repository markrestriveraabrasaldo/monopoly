import { apply, createGame, publicView, type Action, type GameState, type PublicView } from "@mte/engine";

/**
 * The made-up game the tutorial shows on the board: two example players, Lito and Nena, a few places owned,
 * houses on the sky-blue set, and the clock running. Built with the real rules engine, so it looks exactly like
 * a game, but it is never sent anywhere and holds no real player's data.
 */
export function demoView(skyBlueUnowned = false): PublicView {
  let s: GameState = createGame(0);
  const act = (actor: string | null, action: Action, random = () => 0.9999) => {
    const r = apply(s, action, { actor, now: 0, random });
    if (r.ok) s = r.state;
  };
  act(null, { type: "join", seat: "d1", nickname: "Lito", token: "jeepney" });
  act(null, { type: "join", seat: "d2", nickname: "Nena", token: "bangka" });
  act("d1", { type: "start" });
  for (let i = 0; i < 6 && s.opening; i++) act("d1", { type: "rollForRest", confirmed: true });
  const own = (seat: string, squares: number[], level = 0) => {
    for (const i of squares) s.properties[i] = { owner: seat, level, mortgaged: false };
  };
  if (!skyBlueUnowned) own("d2", [7, 8, 10], 2);
  own("d1", [1, 6, 16]);
  own("d2", [11]);
  s.properties[15] = { owner: "d1", level: 0, mortgaged: true };
  const lito = s.players.find((p) => p.id === "d1")!;
  const nena = s.players.find((p) => p.id === "d2")!;
  lito.position = 4;
  nena.position = 12;
  if (s.turn) s.turn = { ...s.turn, player: "d1", lastDice: [3, 4] };
  return publicView(s);
}

/** History lines for the example game, newest first. */
export const DEMO_HISTORY = ["Lito rolled 3 and 4", "Nena paid ₱250 rent to Lito for LRT-1 Carriedo", "Nena built a house on Quiapo", "Lito's turn"];

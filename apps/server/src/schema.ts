import { z } from "zod";
import { manilaContent, MAX_LEVEL, PLAYLIST_ID, SONG_ID, TUTORIAL_CHAPTER_STEPS, type Action, type ClientMessage } from "@mte/engine";

const secret = z.string().min(10).max(200);
const seat = z.string().min(1).max(64);
const square = z.number().int().min(0).max(manilaContent.squares.length - 1);
const bundle = z.object({
  properties: z.array(square).max(30),
  cash: z.number().int().min(0).max(100_000_000),
  releaseCards: z.array(z.string().max(16)).max(10),
});
const offerId = z.number().int().min(1).max(Number.MAX_SAFE_INTEGER);
const confirmed = z.boolean().optional();

const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("setSettings"), turnSeconds: z.number().int().optional(), timeLimitMinutes: z.number().int().optional(), auctions: z.boolean().optional() }),
  z.object({ type: z.literal("rename"), seat, nickname: z.string().max(64) }),
  z.object({ type: z.literal("changeMe"), nickname: z.string().max(64), token: z.string().max(32) }),
  z.object({ type: z.literal("kick"), seat, confirmed }),
  z.object({ type: z.literal("start") }),
  z.object({ type: z.literal("rollForRest"), confirmed }),
  z.object({ type: z.literal("newGame"), confirmed }),
  z.object({ type: z.literal("roll") }),
  z.object({ type: z.literal("buy"), confirmed }),
  z.object({ type: z.literal("decline") }),
  z.object({ type: z.literal("endTurn") }),
  z.object({ type: z.literal("payRelease") }),
  z.object({ type: z.literal("useReleaseCard") }),
  z.object({ type: z.literal("bid"), square, amount: z.number().int().min(1).max(100_000_000) }),
  z.object({ type: z.literal("passAuction"), square }),
  z.object({ type: z.literal("skipAuctions"), confirmed }),
  z.object({ type: z.literal("build"), square, confirmed }),
  z.object({ type: z.literal("sellBuilding"), square }),
  z.object({ type: z.literal("mortgage"), square, confirmed }),
  z.object({ type: z.literal("liftMortgage"), square }),
  z.object({ type: z.literal("plan"), kind: z.enum(["build", "sellBuilding", "mortgage", "liftMortgage"]), square, confirmed }),
  z.object({ type: z.literal("takeBackPlan"), plan: offerId }),
  z.object({ type: z.literal("offer"), to: seat, give: bundle, get: bundle }),
  z.object({ type: z.literal("acceptOffer"), offer: offerId, confirmed }),
  z.object({ type: z.literal("declineOffer"), offer: offerId }),
  z.object({ type: z.literal("counterOffer"), offer: offerId, give: bundle, get: bundle }),
  z.object({ type: z.literal("withdrawOffer"), offer: offerId }),
  z.object({ type: z.literal("payDebt") }),
  z.object({ type: z.literal("raiseForMe") }),
  z.object({ type: z.literal("declareBankruptcy"), confirmed }),
  z.object({ type: z.literal("leave"), confirmed }),
  z.object({ type: z.literal("pause") }),
  z.object({ type: z.literal("resume") }),
  z.object({ type: z.literal("skipTurn") }),
  z.object({ type: z.literal("remove"), seat, confirmed }),
  z.object({ type: z.literal("handHost"), seat }),
]);

/** Only the server makes these; a phone that sends one is refused. "connect" to "tick" are the system's own. */
type ServerOnly = "join" | "connect" | "disconnect" | "tick";
/** Fails to compile when the engine has an action this list forgot: phones could then send it and always be refused. */
type Forgotten = Exclude<Action["type"], z.infer<typeof action>["type"] | ServerOnly>;
const nothingForgotten: [Forgotten] extends [never] ? true : Forgotten = true;
void nothingForgotten;

const message = z.discriminatedUnion("t", [
  z.object({ t: z.literal("hello"), join: secret.optional(), board: secret.optional(), seat: secret.optional(), transfer: secret.optional(), v: z.number().int().optional(), since: z.number().int().nonnegative().optional() }),
  z.object({ t: z.literal("join"), nickname: z.string().max(64), token: z.string().max(32) }),
  z.object({ t: z.literal("act"), id: z.string().min(1).max(64), action }),
  z.object({ t: z.literal("transfer"), seat }),
  z.object({ t: z.literal("rejoin"), seat }),
  z.object({ t: z.literal("rejoinAnswer"), requestId: z.string().min(1).max(64), allow: z.boolean() }),
  z.object({ t: z.literal("sound"), on: z.boolean(), level: z.number().int().min(1).max(MAX_LEVEL).optional() }),
  z.object({ t: z.literal("closeForNewGame") }),
  z.object({ t: z.literal("rematch"), id: z.string().min(1).max(64), confirmed }),
  z.object({ t: z.literal("askRematch") }),
  z.object({ t: z.literal("keepPlaying") }),
  z.object({ t: z.literal("rematchAnswer"), yes: z.boolean(), nickname: z.string().max(64).optional(), token: z.string().max(32).optional() }),
  z.object({ t: z.literal("music"), on: z.boolean().optional(), playlist: z.string().regex(PLAYLIST_ID).nullable().optional(), song: z.string().regex(SONG_ID).optional(), level: z.number().int().min(1).max(MAX_LEVEL).optional() }),
  z.object({ t: z.literal("musicControl"), cmd: z.enum(["play", "pause", "next", "previous"]) }),
  z.object({ t: z.literal("nowPlaying"), title: z.string().max(200), artist: z.string().max(200), playing: z.boolean(), needsTap: z.boolean(), skipped: z.boolean().optional() }),
  z.object({ t: z.literal("motion"), level: z.enum(["full", "simple", "off"]) }),
  z.object({ t: z.literal("point"), id: z.string().min(1).max(64), at: z.union([z.literal("token"), z.number().int()]) }),
  z.object({ t: z.literal("tutorial"), cmd: z.enum(["start", "pause", "resume", "next", "prev", "stop"]) }),
  z.object({ t: z.literal("tutorialLang"), lang: z.enum(["en", "tl"]) }),
  z.object({ t: z.literal("tutorialTips"), on: z.boolean() }),
  z.object({ t: z.literal("cancelLobby") }),
  z.object({ t: z.literal("tutorialStep"), chapter: z.number().int().min(0).max(TUTORIAL_CHAPTER_STEPS.length), step: z.number().int().min(0).max(20) }),
  z.object({ t: z.literal("tutorialTipPlayed"), tip: z.enum(["doubles", "presinto", "build", "debt", "offer"]) }),
  z.object({ t: z.literal("ping") }),
]);

/** Parses and validates one client message; unknown fields are dropped. */
export function parseClientMessage(raw: unknown): ClientMessage | null {
  if (typeof raw !== "string") return null;
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch {
    return null;
  }
  const r = message.safeParse(json);
  return r.success ? (r.data as ClientMessage) : null;
}

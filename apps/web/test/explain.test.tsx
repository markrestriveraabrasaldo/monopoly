import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ConfirmProvider } from "../src/components/ConfirmDialog";
import { boardHint, nextStep } from "../src/lib/explain";
import { describeEvent, nameOf } from "../src/lib/format";
import { Hand } from "../src/phone/Hand";
import { dice, fakeAct, started, place } from "./fixtures";

const btn = (name: string | RegExp) => screen.getByRole("button", { name }) as HTMLButtonElement;

/** s1's turn in Presinto, having missed `missed` tries. */
function detained(missed = 0) {
  const f = started(3);
  f.player("s1").position = place("Presinto");
  f.player("s1").detention = missed;
  return f;
}

describe("telling players what they can do (add-turn-explanations)", () => {
  it("tells a waiting player whose turn it is and what they may do meanwhile", () => {
    const f = started(3);
    expect(nextStep(f.pub(), "s2")).toBe("While you wait, you can plan houses and mortgages in Properties, or trade with anyone.");
    const offer = { give: { properties: [], cash: 10, releaseCards: [] }, get: { properties: [], cash: 0, releaseCards: [] } };
    f.do("s3", { type: "offer", to: "s2", ...offer });
    expect(nextStep(f.pub(), "s2")).toBe("Carla sent you a trade offer. Answer it in Trade.");
    f.do("s1", { type: "offer", to: "s2", ...offer });
    expect(nextStep(f.pub(), "s2")).toBe("2 offers are waiting for your answer in Trade.");
    // On their own turn the next step stays, whatever waits in Trade.
    f.do("s3", { type: "offer", to: "s1", ...offer });
    expect(nextStep(f.pub(), "s1")).toBe("Roll the dice to move.");
  });

  it("walks the current player through roll, buy and end of turn", () => {
    const f = started(3);
    expect(nextStep(f.pub(), "s1")).toBe("Roll the dice to move.");
    f.do("s1", { type: "roll" }, dice(1, 3));
    expect(nextStep(f.pub(), "s1")).toBe("Buy Pandacan for ₱800, or don't buy and it stays unowned.");
    expect(boardHint(f.pub())).toBe("Deciding whether to buy Pandacan");
    f.do("s1", { type: "decline" });
    expect(nextStep(f.pub(), "s1")).toBe("You can build, mortgage or offer a trade, or end your turn.");
    expect(boardHint(f.pub())).toBeNull();
  });

  it("says doubles mean another roll, and warns before the third", () => {
    const f = started(3);
    f.do("s1", { type: "roll" }, dice(2, 2)).do("s1", { type: "decline" });
    expect(nextStep(f.pub(), "s1")).toBe("Doubles! Roll again.");
    expect(boardHint(f.pub())).toBe("Doubles! Ana rolls again");
    f.rollTo("s1", "Sampaloc", 3, 3).do("s1", { type: "decline" });
    expect(nextStep(f.pub(), "s1")).toBe("Doubles! Roll again. One more double sends you to Presinto.");
    expect(boardHint(f.pub())).toBe("Doubles! Ana rolls again. One more sends them to Presinto");
  });

  it("lists the ways out of Presinto and numbers the try", () => {
    expect(nextStep(detained(0).pub(), "s1")).toBe(
      "You're in Presinto. To leave now, pay ₱500, then roll. Or roll for doubles (try 1 of 3): doubles get you out. A miss ends your turn.",
    );
    expect(nextStep(detained(2).pub(), "s1", 1)).toBe(
      "You're in Presinto. To leave now, pay ₱500 or use your release card, then roll. Or roll for doubles (try 3 of 3): doubles get you out. This is your last try: if you miss, you pay ₱500 and move.",
    );
    expect(boardHint(detained(1).pub())).toBe("In Presinto: pays ₱500 or rolls for doubles (try 2 of 3)");
  });

  it("shows the paused, out-of-game and incoming-offer states instead of an action", () => {
    const f = started(3);
    f.state.paused = true;
    expect(nextStep(f.pub(), "s1")).toBe("The host paused the game. Wait for them to resume it.");
    expect(boardHint(f.pub())).toBeNull();
    f.state.paused = false;
    f.player("s3").inGame = false;
    expect(nextStep(f.pub(), "s3")).toBe("You're out of this game. You can keep watching the board.");
    f.do("s1", { type: "offer", to: "s2", give: { cash: 100, properties: [], releaseCards: [] }, get: { cash: 0, properties: [], releaseCards: [] } });
    expect(nextStep(f.pub(), "s2")).toBe("Ana sent you a trade offer. Answer it in Trade.");
    // On their own turn the next step stays: the notice says an offer is waiting.
    f.do("s2", { type: "declineOffer", offer: 1 });
    f.do("s2", { type: "offer", to: "s1", give: { cash: 100, properties: [], releaseCards: [] }, get: { cash: 0, properties: [], releaseCards: [] } });
    expect(nextStep(f.pub(), "s1")).toBe("Roll the dice to move.");
  });

  it("history lines say why", () => {
    const f = started(3);
    const say = (e: Parameters<typeof describeEvent>[0]) => describeEvent(e, nameOf(f.pub()));
    expect(say({ type: "rolled", player: "s1", dice: [4, 4] })).toBe("Ana rolled 4 and 4 (doubles!)");
    expect(say({ type: "detained", player: "s1", reason: "threeDoubles" })).toBe("Ana rolled doubles three times in a row and went to Presinto");
    expect(say({ type: "stayedDetained", player: "s1", tries: 2 })).toBe("Ana missed doubles (try 2 of 3) and stays in Presinto");
    expect(say({ type: "released", player: "s1", how: "doubles" })).toBe("Ana rolled doubles and got out of Presinto");
    expect(say({ type: "released", player: "s1", how: "fee" })).toBe("Ana paid ₱500 to get out of Presinto");
    expect(say({ type: "released", player: "s1", how: "forced" })).toBe("Ana missed a third time, paid ₱500 and got out of Presinto");
    expect(say({ type: "paidBank", player: "s1", amount: 500, reason: "releaseFee" })).toBeNull();
  });

  it("the phone shows the hint and labels the Presinto roll as a try for doubles", () => {
    const f = detained(1);
    render(
      <ConfirmProvider>
        <Hand pub={f.pub()} priv={f.priv("s1")} act={fakeAct()} />
      </ConfirmProvider>,
    );
    expect(screen.getByLabelText("What you can do now").textContent).toContain("try 2 of 3");
    expect(btn(/Roll dice/).textContent).toBe("Roll dicefor doubles, try 2 of 3");
  });
});

describe("history names wear their token colour", () => {
  it("splits out whole player names only", async () => {
    const { colourNames } = await import("../src/board/History");
    const ps = [
      { nickname: "Me", color: "#c0392b" },
      { nickname: "Mark", color: "#2980b9" },
    ];
    expect(colourNames("Me's turn", ps)).toEqual([{ ...ps[0], text: "Me's" }, " turn"]);
    expect(colourNames("Mark paid ₱50 to Me", ps)).toEqual([{ ...ps[1], text: "Mark" }, " paid ₱50 to ", { ...ps[0], text: "Me" }]);
    expect(colourNames("Meralco bill", ps)).toEqual(["Meralco bill"]);
  });
});

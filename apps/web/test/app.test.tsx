import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "../src/App";
import { parseRoute } from "../src/lib/routes";

describe("app shell", () => {
  it("shows the home page by default", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: "Manila Tycoon Exposed" })).toBeTruthy();
  });
  it("reads room links from the URL fragment", () => {
    expect(parseRoute("#/join/room1/secret%2F1")).toEqual({ name: "join", roomId: "room1", joinSecret: "secret/1" });
    expect(parseRoute("#/play/room1")).toEqual({ name: "play", roomId: "room1" });
    expect(parseRoute("#/move/room1/code")).toEqual({ name: "move", roomId: "room1", code: "code" });
    expect(parseRoute("#/nope")).toEqual({ name: "home" });
  });
});

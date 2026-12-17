/** Per-room secrets kept on this device only. */
const key = (kind: string, roomId: string) => `mte.${kind}.${roomId}`;

export const seatStore = {
  get: (roomId: string): string | null => localStorage.getItem(key("seat", roomId)),
  set: (roomId: string, secret: string): void => localStorage.setItem(key("seat", roomId), secret),
  clear: (roomId: string): void => localStorage.removeItem(key("seat", roomId)),
};

export const boardStore = {
  get: (roomId: string): { boardSecret: string; joinSecret: string } | null => {
    const raw = localStorage.getItem(key("board", roomId));
    return raw ? (JSON.parse(raw) as { boardSecret: string; joinSecret: string }) : null;
  },
  set: (roomId: string, v: { boardSecret: string; joinSecret: string }): void => localStorage.setItem(key("board", roomId), JSON.stringify(v)),
};

/** Whether this phone plays its own short sounds. On until the player turns it off; kept for every game on this phone. */
export const phoneSoundStore = {
  get: (): boolean => {
    try {
      return localStorage.getItem("mte.phoneSounds") !== "off";
    } catch {
      return true;
    }
  },
  set: (on: boolean): void => {
    try {
      localStorage.setItem("mte.phoneSounds", on ? "on" : "off");
    } catch {
      // Private browsing can refuse storage; the choice then lasts until the page closes.
    }
  },
};

/** The language this phone reads help in. Kept for every game on this phone; anything unknown counts as not chosen. */
export const helpLangStore = {
  get: (): "en" | "tl" | null => {
    try {
      const v = localStorage.getItem("mte.helpLang");
      return v === "en" || v === "tl" ? v : null;
    } catch {
      return null;
    }
  },
  set: (lang: "en" | "tl"): void => {
    try {
      localStorage.setItem("mte.helpLang", lang);
    } catch {
      // Private browsing can refuse storage; the choice then lasts until help is closed.
    }
  },
};

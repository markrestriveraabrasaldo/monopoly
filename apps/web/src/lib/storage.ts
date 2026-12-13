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

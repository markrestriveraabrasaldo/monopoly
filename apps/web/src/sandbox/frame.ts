/**
 * The board and every phone of the sandbox run in one browser, which would give them one shared memory.
 * Each screen says who it is in its address (`?as=p1`), and then keeps its own.
 */
export function ownMemory(who: string): void {
  for (const name of ["getItem", "setItem", "removeItem"] as const) {
    const was = Storage.prototype[name] as (this: Storage, key: string, value?: string) => string | null;
    Storage.prototype[name] = function (this: Storage, key: string, value?: string) {
      return name === "setItem" ? was.call(this, `${who}:${key}`, value) : was.call(this, `${who}:${key}`);
    } as never;
  }
}

/** A phone's link holds its seat, so nobody has to join. It is kept, so reloading the page brings the seat back. */
export function takeSeat(): void {
  const [, room, secret] = location.hash.match(/^#\/seat\/([a-z0-9]+)\/([a-z0-9]+)$/) ?? [];
  if (room && secret) {
    localStorage.setItem("seat-link", `${room}/${secret}`);
    history.replaceState(null, "", `${location.pathname}${location.search}#/play/${room}`);
  }
  const [at, kept] = (localStorage.getItem("seat-link") ?? "").split("/");
  if (at && kept && location.hash === `#/play/${at}`) localStorage.setItem(`mte.seat.${at}`, kept);
}

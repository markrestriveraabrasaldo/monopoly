import { useState } from "react";
import type { PublicView, SeatId } from "@mte/engine";
import { TokenArt } from "../art";
import { useConfirm } from "../components/ConfirmDialog";
import { Icon } from "../components/Icon";
import { SettingRow } from "../components/SettingRow";
import { listNames, tokenOf } from "../lib/format";

/** The host's "Pass the host" card in Options: what the host can do, who can take over, and a question before it happens. */
/** In the lobby the host's buttons are the settings and Start game, so the card says that instead. */
export function PassHost({ pub, seat, busy, pass, lobby = false }: { pub: PublicView; seat: SeatId; busy: boolean; pass: (to: SeatId) => Promise<boolean>; lobby?: boolean }) {
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const others = pub.players.filter((p) => p.inGame && p.id !== seat);
  const here = others.filter((p) => p.connected);
  const away = others.filter((p) => !p.connected).map((p) => p.nickname);
  const me = pub.players.find((p) => p.id === seat)?.nickname;
  const nobody = here.length === 0;

  return (
    <section className="settings-card pass-host" aria-label="Pass the host">
      <h3 className="settings-card-title">
        <Icon name="crown" /> Host
      </h3>
      <SettingRow
        title="Pass the host"
        hint={
          nobody
            ? "There is nobody to pass it to. Nobody else is connected right now."
            : lobby
              ? `${me}, you're the host. The host changes the game settings and starts the game.`
              : `${me}, you're the host. The host can pause, skip an offline player, change the board's sound and start a new game.`
        }
      >
        {!nobody && (
          <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Choose"}
          </button>
        )}
      </SettingRow>
      {open && !nobody && (
        <div className="pass-list">
          <p className="setting-hint">Who should be the host?</p>
          {here.map((p) => (
            <button
              key={p.id}
              type="button"
              className="pass-to"
              disabled={busy}
              onClick={async () => {
                if (
                  await confirm(`Make ${p.nickname} the host?`, {
                    body: `${p.nickname} gets the host buttons and yours go away. ${p.nickname} can pass them back to you.`,
                    confirmLabel: `Make ${p.nickname} host`,
                  })
                )
                  await pass(p.id);
              }}
            >
              <TokenArt id={p.token} color={tokenOf(p.token)?.color ?? "#888"} />
              <span>{p.nickname}</span>
            </button>
          ))}
          {away.length > 0 && <p className="setting-hint">{listNames(away)} {away.length > 1 ? "are" : "is"} offline and can't be the host now.</p>}
        </div>
      )}
    </section>
  );
}

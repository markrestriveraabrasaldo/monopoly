/** An on/off switch. The accessible name says the current state ("Board sound on"), as the old buttons did. */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (on: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" className={`toggle${on ? " on" : ""}`} aria-pressed={on} aria-label={`${label} ${on ? "on" : "off"}`} disabled={disabled} onClick={() => onChange(!on)}>
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-knob" />
      </span>
      <span className="toggle-text" aria-hidden="true">
        {on ? "On" : "Off"}
      </span>
    </button>
  );
}

/** A row in a settings card: what it is (and a short why), and its control on the right. */
export function SettingRow({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="setting-row">
      <div className="setting-text">
        <span className="setting-title">{title}</span>
        {hint && <span className="setting-hint">{hint}</span>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  );
}

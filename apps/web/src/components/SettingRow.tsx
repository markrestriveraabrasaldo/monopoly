/** A row in a settings card: what it is (and a short why), and its control on the right, or below it when it is `wide`. */
export function SettingRow({ title, hint, wide, children }: { title: string; hint?: string; wide?: boolean; children: React.ReactNode }) {
  return (
    <div className={`setting-row${wide ? " wide" : ""}`}>
      <div className="setting-text">
        <span className="setting-title">{title}</span>
        {hint && <span className="setting-hint">{hint}</span>}
      </div>
      <div className="setting-control">{children}</div>
    </div>
  );
}

const INK = "var(--ink)";
const LINE = { stroke: INK, strokeWidth: 1.1, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/**
 * A small house: a two-tone terracotta roof with a tiled ridge, warm cream walls shaded on one side,
 * an arched door and a lit window. Drawn for 20 to 40 pixels, so the lines stay fine and the shapes few.
 */
export function HouseIcon() {
  return (
    <svg className="house" viewBox="0 0 24 24" aria-hidden="true">
      {/* walls, with the right side in shade */}
      <path d="M4.6 11.2h14.8v10.3H4.6Z" fill="#fbf1dc" {...LINE} />
      <path d="M15.2 11.2h4.2v10.3h-4.2Z" fill="#ead7b4" />
      {/* roof: lit left slope, shaded right slope, a thin ridge cap */}
      <path d="M12 3 2 11.6h20Z" fill="#c8553d" {...LINE} />
      <path d="M12 3 22 11.6h-10Z" fill="#a8402c" />
      <path d="M12 3 2 11.6h20Z" fill="none" {...LINE} />
      <path d="M3.4 11.6h17.2" stroke="#7d2e1f" strokeWidth="1.1" strokeLinecap="round" />
      {/* arched door and a lit window */}
      <path d="M10.2 21.5v-4a1.8 1.8 0 0 1 3.6 0v4Z" fill="#6b4226" {...LINE} strokeWidth={0.9} />
      <rect x="5.9" y="13.4" width="2.8" height="2.8" rx="0.4" fill="#ffd66b" {...LINE} strokeWidth={0.8} />
      <rect x="15.8" y="13.4" width="2.8" height="2.8" rx="0.4" fill="#ffd66b" {...LINE} strokeWidth={0.8} />
      {/* outline last so it sits on top */}
      <path d="M4.6 11.6v9.9h14.8v-9.9" fill="none" {...LINE} />
    </svg>
  );
}

/** A tower (the top building level): a slim two-tone tower with a stepped crown, gold windows and a spire. */
export function TowerIcon() {
  const rows = [9.6, 12.8, 16, 19.2, 22.4];
  return (
    <svg className="house tower" viewBox="0 0 24 32" aria-hidden="true">
      {/* spire and stepped crown */}
      <path d="M12 0.8v3.6" stroke={INK} strokeWidth="1" strokeLinecap="round" />
      <path d="M9.2 7.2 12 4.2l2.8 3Z" fill="#e8b33c" {...LINE} />
      {/* body: lit left face, shaded right face */}
      <path d="M6 7.2h12v23.6H6Z" fill="#2d5fb8" />
      <path d="M12 7.2h6v23.6h-6Z" fill="#1d3f82" />
      {rows.map((y) => (
        <g key={y}>
          <rect x="7.6" y={y} width="2.6" height="1.8" rx="0.3" fill="#ffe08a" />
          <rect x="13.8" y={y} width="2.6" height="1.8" rx="0.3" fill="#e6b84f" />
        </g>
      ))}
      {/* gold band under the crown and a glass entrance */}
      <path d="M6 8.4h12" stroke="#e8b33c" strokeWidth="1.2" />
      <path d="M10.4 30.8v-3.2h3.2v3.2" fill="#bfe3f2" {...LINE} strokeWidth={0.9} />
      <path d="M6 7.2h12v23.6H6Z" fill="none" {...LINE} />
    </svg>
  );
}

/** The buildings on a sign: 1 to 4 houses, or a tower at level 5. */
export function Buildings({ level }: { level: number }) {
  if (level <= 0) return null;
  if (level >= 5) return <TowerIcon />;
  return (
    <>
      {Array.from({ length: level }, (_, i) => (
        <HouseIcon key={i} />
      ))}
    </>
  );
}

/** A small house drawn as a picture: red roof, cream walls, a door and a window. */
export function HouseIcon() {
  return (
    <svg className="house" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.5 1.8 11.2h3V21.5h14.4V11.2h3Z" fill="var(--cream)" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M12 2.5 1.8 11.2h20.4Z" fill="var(--red)" stroke="var(--ink)" strokeWidth="1.8" strokeLinejoin="round" />
      <rect x="10" y="14.5" width="4.2" height="7" fill="#7a4a24" stroke="var(--ink)" strokeWidth="1.2" />
      <rect x="15.6" y="13" width="2.6" height="2.6" fill="#8fd3f4" stroke="var(--ink)" strokeWidth="1" />
    </svg>
  );
}

/** A tower (the top building level): a tall block with a flag and rows of lit windows. */
export function TowerIcon() {
  const windows = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) windows.push(<rect key={`${r}-${c}`} x={7.6 + c * 5.4} y={8.6 + r * 3.6} width="3.4" height="2.2" fill="var(--yellow)" />);
  return (
    <svg className="house tower" viewBox="0 0 24 32" aria-hidden="true">
      <path d="M12 1.2v4.6" stroke="var(--ink)" strokeWidth="1.4" />
      <path d="M12 1.2h5l-1.4 1.4 1.4 1.4h-5Z" fill="var(--yellow)" stroke="var(--ink)" strokeWidth="0.9" strokeLinejoin="round" />
      <rect x="5" y="5.8" width="14" height="25" rx="1.2" fill="var(--blue, #1f4fa3)" stroke="var(--ink)" strokeWidth="1.8" />
      {windows}
      <rect x="10.3" y="24.6" width="3.4" height="6.2" fill="var(--cream)" stroke="var(--ink)" strokeWidth="1" />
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

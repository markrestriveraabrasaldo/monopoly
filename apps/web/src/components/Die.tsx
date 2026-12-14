const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [[28, 28], [72, 72]],
  3: [[25, 25], [50, 50], [75, 75]],
  4: [[28, 28], [72, 28], [28, 72], [72, 72]],
  5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
  6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]],
};

/** One die face, drawn as a vector so it stays sharp at any size. */
export function Die({ n, className = "die", label = String(n) }: { n: number; className?: string; label?: string | null }) {
  return (
    <svg className={className} viewBox="0 0 100 100" role={label === null ? undefined : "img"} aria-label={label ?? undefined} aria-hidden={label === null ? true : undefined}>
      <rect x="4" y="4" width="92" height="92" rx="18" />
      {(PIPS[n] ?? []).map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="9" />
      ))}
    </svg>
  );
}

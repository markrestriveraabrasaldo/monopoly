import { P } from "../art/palette";

/* Small icons for buttons and headings, drawn for this game in the same style as the vehicles:
 * a thick ink outline and the signboard colours. Never use emoji or stock icon fonts instead. */

const INK = P.ink;
const line = { stroke: INK, strokeWidth: 2, strokeLinejoin: "round", strokeLinecap: "round" } as const;

const drawings = {
  /** Settings: a cream cog with a yellow hub. */
  gear: (
    <>
      <path
        d="M10.3 2h3.4l.5 2.6 1.9.8 2.2-1.5 2.4 2.4-1.5 2.2.8 1.9 2.6.5v3.4l-2.6.5-.8 1.9 1.5 2.2-2.4 2.4-2.2-1.5-1.9.8-.5 2.6h-3.4l-.5-2.6-1.9-.8-2.2 1.5-2.4-2.4 1.5-2.2-.8-1.9L2 13.7v-3.4l2.6-.5.8-1.9-1.5-2.2 2.4-2.4 2.2 1.5 1.9-.8z"
        fill={P.cream}
        {...line}
      />
      <circle cx="12" cy="12" r="3.6" fill={P.yellow} {...line} />
    </>
  ),
  /** The board screen: a television on a stand, showing the teal board. */
  tv: (
    <>
      <path d="M8 2.5 12 6l4-3.5" fill="none" {...line} />
      <rect x="2.5" y="6" width="19" height="13" rx="2.5" fill={P.cream} {...line} />
      <rect x="5" y="8.5" width="14" height="8" rx="1" fill={P.teal} {...line} strokeWidth={1.5} />
      <path d="M8 22h8M12 19v3" fill="none" {...line} />
    </>
  ),
  /** The game itself: two dice. */
  dice: (
    <>
      <rect x="2.5" y="8" width="11" height="11" rx="2.5" fill={P.cream} {...line} transform="rotate(-12 8 13.5)" />
      <rect x="10.5" y="4" width="11" height="11" rx="2.5" fill={P.yellow} {...line} transform="rotate(10 16 9.5)" />
      <circle cx="6" cy="12.6" r="1.1" fill={INK} />
      <circle cx="9.8" cy="15.6" r="1.1" fill={INK} />
      <circle cx="13.8" cy="6.7" r="1.1" fill={INK} />
      <circle cx="16" cy="9.5" r="1.1" fill={INK} />
      <circle cx="18.2" cy="12.3" r="1.1" fill={INK} />
    </>
  ),
  /** Music: a pair of yellow notes. */
  music: (
    <>
      <path d="M9 18V5.5l11-2.5v12.5" fill="none" {...line} strokeWidth={2.2} />
      <path d="M9 7.8 20 5.3" fill="none" {...line} strokeWidth={3.2} />
      <ellipse cx="6.3" cy="18.2" rx="3.3" ry="2.6" fill={P.yellow} {...line} transform="rotate(-18 6.3 18.2)" />
      <ellipse cx="17.3" cy="15.7" rx="3.3" ry="2.6" fill={P.yellow} {...line} transform="rotate(-18 17.3 15.7)" />
    </>
  ),
  previous: (
    <>
      <path d="M5 5v14" fill="none" {...line} strokeWidth={2.6} />
      <path d="M19 5 8 12l11 7z" fill={P.yellow} {...line} />
    </>
  ),
  play: <path d="M7 4.5v15l12.5-7.5z" fill={P.yellow} {...line} />,
  pause: (
    <>
      <rect x="5.5" y="4.5" width="4.5" height="15" rx="1.2" fill={P.yellow} {...line} />
      <rect x="14" y="4.5" width="4.5" height="15" rx="1.2" fill={P.yellow} {...line} />
    </>
  ),
  next: (
    <>
      <path d="M5 5l11 7-11 7z" fill={P.yellow} {...line} />
      <path d="M19 5v14" fill="none" {...line} strokeWidth={2.6} />
    </>
  ),
  /** The host: a small crown. */
  crown: (
    <>
      <path d="M2.5 7.5 7 12l5-8 5 8 4.5-4.5L20 19H4z" fill={P.yellow} {...line} />
      <circle cx="12" cy="15.2" r="1.7" fill={P.red} {...line} strokeWidth={1.2} />
    </>
  ),
  /** The turn timer: a stopwatch. */
  timer: (
    <>
      <path d="M10 2.5h4M12 2.5V5M18.5 6.5l1.5-1.5" fill="none" {...line} />
      <circle cx="12" cy="13.5" r="8" fill={P.cream} {...line} />
      <path d="M12 13.5V9" fill="none" {...line} strokeWidth={2.4} />
      <circle cx="12" cy="13.5" r="1.3" fill={P.red} />
    </>
  ),
} as const;

export type IconName = keyof typeof drawings;
export const ICON_NAMES = Object.keys(drawings) as IconName[];

/** A drawn icon, sized to the text around it. Decorative: the words next to it carry the meaning. */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`icon${className ? ` ${className}` : ""}`} aria-hidden="true" focusable="false" data-icon={name}>
      {drawings[name]}
    </svg>
  );
}

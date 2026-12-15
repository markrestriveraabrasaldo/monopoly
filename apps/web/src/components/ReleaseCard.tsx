import { Drawn } from "../art";
import { releaseKey } from "../art/moments";
import { releaseCardText } from "../lib/format";

/** The release card's logo. Decorative: the words "Release card" are always next to it. */
export function ReleaseLogo({ className = "" }: { className?: string }) {
  return <Drawn d={releaseKey} className={`release-logo${className ? ` ${className}` : ""}`} />;
}

/** The release card a player is holding, near the top of their Hand. It only informs: using it is offered in Presinto. */
export function HeldReleaseCard({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <div className="release-card" role="group" aria-label="Release card you hold">
      <ReleaseLogo />
      <div>
        <b>{releaseCardText(count)}</b>
        <span>{count === 1 ? "Gets you out of Presinto free, once. You can also trade it." : "Each gets you out of Presinto free, once. You can also trade them."}</span>
      </div>
    </div>
  );
}

import { manilaContent as C } from "@mte/engine";

/** The game title painted like a jeepney's name board. */
export function TitleSign() {
  const words = C.title.split(" ");
  const last = words.pop()!;
  return (
    <h1 className="title-sign" aria-label={C.title}>
      <span className="title-main" aria-hidden="true">
        {words.join(" ")}
      </span>
      <span className="title-script" aria-hidden="true">
        {last}!
      </span>
    </h1>
  );
}

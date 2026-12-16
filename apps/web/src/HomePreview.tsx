import { memo, useLayoutEffect, useRef } from "react";
import { Drawn } from "./art";
import { rays } from "./art/moments";
import { Board } from "./board/Board";
import { CenterPanel } from "./board/BoardApp";
import { TutorialPhone } from "./board/TutorialPhone";
import { onResize } from "./lib/onResize";
import { sceneFor } from "./tutorial/demo";

const BOARD_PX = 1000;
const RAYS = rays(24, 0.16, 0.55);

/** The real board and a real phone screen, showing the tutorial's made-up game. A picture only. */
export default memo(function HomePreview() {
  const board = sceneFor("turn-4");
  const frame = useRef<HTMLDivElement | null>(null);
  const full = useRef<HTMLDivElement | null>(null);
  // Laid out at its TV size, then shrunk, so small screens show the same picture.
  useLayoutEffect(() => {
    const box = frame.current;
    const board = full.current;
    if (!box || !board) return;
    return onResize(box, () => void (board.style.transform = `scale(${box.clientWidth / BOARD_PX || 1})`));
  }, []);
  return (
    <div className="home-preview" aria-hidden="true" inert>
      <Drawn d={RAYS} className="home-rays" />
      <div className="home-board" ref={frame}>
        <div className="home-board-full" ref={full}>
          <Board pub={board.pub}>
            <CenterPanel pub={board.pub} shown={board.shown} />
          </Board>
        </div>
      </div>
      <TutorialPhone scene={board} tab="hand" label="Example phone" />
    </div>
  );
});

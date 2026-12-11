import React, { useEffect, useRef, useState } from "react";
import { stickerDataUrl } from "../data/stickers";
import type { Sticker, StickerLang } from "../data/stickers";


interface Props {
  sticker: Sticker;
  lang: StickerLang;
  origin: { x: number; y: number; size: number }; // size = on-screen px of the thumbnail it was picked from
  hint: string;
  onPlace: (clientX: number, clientY: number) => void;
  onDone: () => void;
}

// "Peeled sticker" that follows the cursor until the board is clicked, then settles with a pop.
export const StickerHold: React.FC<Props> = ({ sticker, lang, origin, hint, onPlace, onDone }) => {
  const ref = useRef<HTMLDivElement>(null);
  const [placed, setPlaced] = useState(false);
  const placedRef = useRef(false);
  const pos = useRef({ x: origin.x, y: origin.y });

  const move = (x: number, y: number) => {
    pos.current = { x, y };
    if (ref.current) ref.current.style.transform = `translate(${x}px, ${y}px)`;
  };

  useEffect(() => {
    move(origin.x, origin.y);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onDone();
    const onMove = (e: PointerEvent) => !placedRef.current && move(e.clientX, e.clientY);
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointermove", onMove);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointermove", onMove);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!placed) return;
    const id = window.setTimeout(onDone, 560);
    return () => window.clearTimeout(id);
  }, [placed, onDone]);

  const px = origin.size;

  return (
    <>
    <div
      className="kairo-stk-hold"
      onClick={(e) => {
        if (placed) return;
        move(e.clientX, e.clientY);
        placedRef.current = true;
        setPlaced(true);
        onPlace(e.clientX, e.clientY);
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onDone();
      }}
    >
      {!placed && <div className="kairo-stk-hint">{hint}</div>}
    </div>
    <div ref={ref} className="kairo-stk-ghost-pos">
        <div className={`kairo-stk-ghost ${placed ? "settle" : "lift"}`}>
          <img src={stickerDataUrl(sticker, lang)} width={px} height={px} alt="" draggable={false} />
        </div>
      </div>
    </>
  );
};

import React, { useEffect, useState } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

interface MinimapProps {
  api: ExcalidrawImperativeAPI | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  onNavigate: (sceneX: number, sceneY: number) => void;
}

const W = 220;
const H = 140;
const PAD = 8;

type Box = { x: number; y: number; w: number; h: number };

export const Minimap: React.FC<MinimapProps> = ({ api, viewport, onNavigate }) => {
  const [boxes, setBoxes] = useState<Box[]>([]);

  // shortcut: polls the scene every 400ms; switch to onChange-driven updates if boards get huge.
  useEffect(() => {
    if (!api) return;
    const read = () =>
      setBoxes(
        api
          .getSceneElements()
          .filter((e) => !e.isDeleted)
          .map((e) => ({ x: e.x, y: e.y, w: Math.abs(e.width), h: Math.abs(e.height) })),
      );
    read();
    const id = setInterval(read, 400);
    return () => clearInterval(id);
  }, [api]);

  const vw = window.innerWidth / viewport.zoom;
  const vh = window.innerHeight / viewport.zoom;
  const view: Box = { x: -viewport.scrollX, y: -viewport.scrollY, w: vw, h: vh };

  let minX = view.x, minY = view.y, maxX = view.x + vw, maxY = view.y + vh;
  for (const b of boxes) {
    minX = Math.min(minX, b.x);
    minY = Math.min(minY, b.y);
    maxX = Math.max(maxX, b.x + b.w);
    maxY = Math.max(maxY, b.y + b.h);
  }
  const scale = Math.min((W - PAD * 2) / (maxX - minX || 1), (H - PAD * 2) / (maxY - minY || 1));
  const offX = (W - (maxX - minX) * scale) / 2 - minX * scale;
  const offY = (H - (maxY - minY) * scale) / 2 - minY * scale;

  const go = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.type === "pointermove" && e.buttons !== 1) return;
    const r = e.currentTarget.getBoundingClientRect();
    onNavigate((e.clientX - r.left - offX) / scale, (e.clientY - r.top - offY) / scale);
  };

  return (
    <div className="kairo-minimap">
      <svg width={W} height={H} onPointerDown={go} onPointerMove={go}>
        {boxes.map((b, i) => (
          <rect
            key={i}
            x={b.x * scale + offX}
            y={b.y * scale + offY}
            width={Math.max(b.w * scale, 1.5)}
            height={Math.max(b.h * scale, 1.5)}
            rx={1.5}
            className="kairo-minimap-el"
          />
        ))}
        <rect
          x={view.x * scale + offX}
          y={view.y * scale + offY}
          width={view.w * scale}
          height={view.h * scale}
          rx={3}
          className="kairo-minimap-view"
        />
      </svg>
    </div>
  );
};

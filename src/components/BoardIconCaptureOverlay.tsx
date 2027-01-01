import React, { useEffect, useState } from "react";

interface BoardIconCaptureOverlayProps {
  hint: string;
  backgroundColor: string;
  onCapture: (dataUrl: string) => void;
  onCancel: () => void;
}

/**
 * Full-screen Miro-style snip overlay: drag a rectangle anywhere over the board
 * to capture that area as a crisp 128×128 square icon for the current board.
 */
export const BoardIconCaptureOverlay: React.FC<BoardIconCaptureOverlayProps> = ({
  hint,
  backgroundColor,
  onCapture,
  onCancel,
}) => {
  const [drag, setDrag] = useState<{
    x0: number;
    y0: number;
    x1: number;
    y1: number;
  } | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [onCancel]);

  const rect = drag
    ? {
        left: Math.min(drag.x0, drag.x1),
        top: Math.min(drag.y0, drag.y1),
        width: Math.abs(drag.x1 - drag.x0),
        height: Math.abs(drag.y1 - drag.y0),
      }
    : null;

  const finishCapture = () => {
    if (!rect || rect.width < 10 || rect.height < 10) {
      setDrag(null);
      return;
    }

    const staticCanvas =
      document.querySelector<HTMLCanvasElement>(".kairo-canvas-host canvas.excalidraw__canvas.static") ||
      document.querySelector<HTMLCanvasElement>(".kairo-canvas-host canvas");

    if (!staticCanvas) {
      onCancel();
      return;
    }

    const cRect = staticCanvas.getBoundingClientRect();
    const scaleX = staticCanvas.width / Math.max(1, cRect.width);
    const scaleY = staticCanvas.height / Math.max(1, cRect.height);

    const sx = Math.max(0, (rect.left - cRect.left) * scaleX);
    const sy = Math.max(0, (rect.top - cRect.top) * scaleY);
    const sw = Math.min(staticCanvas.width - sx, rect.width * scaleX);
    const sh = Math.min(staticCanvas.height - sy, rect.height * scaleY);

    if (sw < 4 || sh < 4) {
      onCancel();
      return;
    }

    // Center-crop the captured region into a crisp 128×128 square board icon
    const outSize = 128;
    const out = document.createElement("canvas");
    out.width = outSize;
    out.height = outSize;
    const ctx = out.getContext("2d");
    if (!ctx) {
      onCancel();
      return;
    }

    ctx.fillStyle = backgroundColor || "#0f172a";
    ctx.fillRect(0, 0, outSize, outSize);

    const fitScale = Math.max(outSize / sw, outSize / sh);
    const drawW = sw * fitScale;
    const drawH = sh * fitScale;
    const dx = (outSize - drawW) / 2;
    const dy = (outSize - drawH) / 2;
    ctx.drawImage(staticCanvas, sx, sy, sw, sh, dx, dy, drawW, drawH);

    onCapture(out.toDataURL("image/png"));
  };

  return (
    <div
      className="kairo-capture-overlay"
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        e.stopPropagation();
        setDrag({ x0: e.clientX, y0: e.clientY, x1: e.clientX, y1: e.clientY });
      }}
      onPointerMove={(e) => {
        if (!drag) return;
        e.preventDefault();
        setDrag((prev) => (prev ? { ...prev, x1: e.clientX, y1: e.clientY } : null));
      }}
      onPointerUp={(e) => {
        if (!drag) return;
        e.preventDefault();
        finishCapture();
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        onCancel();
      }}
    >
      <div className="kairo-capture-hint">{hint}</div>
      {rect && rect.width > 2 && rect.height > 2 && (
        <div
          className="kairo-capture-box"
          style={{
            left: rect.left,
            top: rect.top,
            width: rect.width,
            height: rect.height,
          }}
        />
      )}
    </div>
  );
};

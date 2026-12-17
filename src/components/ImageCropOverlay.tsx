import React, { useCallback, useEffect, useState } from "react";
import { CaptureUpdateAction } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import { Check, Circle, FlipHorizontal2, RotateCcw, X } from "lucide-react";
import { syncHistorySnapshot } from "../utils/historySync";
import { computeCropBoxDrag, type CropHandle } from "../utils/cropMath";
import type { TranslationDictionary } from "../i18n/translations";

interface ImageCropOverlayProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  imageId: string;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  onClose: () => void;
}

interface ImageEl {
  id: string;
  type: string;
  x: number;
  y: number;
  width: number;
  height: number;
  fileId?: string;
  isDeleted?: boolean;
  customData?: {
    originalFileId?: string;
    originalWidth?: number;
    originalHeight?: number;
  };
  version?: number;
  versionNonce?: number;
  updated?: number;
}

type CropPreset = "free" | "circle" | "square" | "portrait" | "landscape" | "wide";

export const ImageCropOverlay: React.FC<ImageCropOverlayProps> = ({
  t,
  api,
  imageId,
  viewport,
  onClose,
}) => {
  const [box, setBox] = useState({ left: 0, top: 0, right: 1, bottom: 1 });
  const [preset, setPreset] = useState<CropPreset>("free");
  const [mirrorLocked, setMirrorLocked] = useState(false);
  const [altHeld, setAltHeld] = useState(false);

  const imgEl = api
    ? ((api.getSceneElements() as unknown as ImageEl[]).find(
        (el) => !el.isDeleted && el.id === imageId && el.type === "image"
      ) ?? null)
    : null;

  const applyPreset = (nextPreset: CropPreset) => {
    setPreset(nextPreset);
    if (!imgEl || nextPreset === "free") {
      setBox({ left: 0, top: 0, right: 1, bottom: 1 });
      return;
    }
    const aspectMap: Record<Exclude<CropPreset, "free">, number> = {
      circle: 1,
      square: 1,
      portrait: 3 / 4,
      landscape: 4 / 3,
      wide: 16 / 9,
    };
    const targetRatio = aspectMap[nextPreset];
    const currentRatio = imgEl.width / Math.max(1, imgEl.height);

    let cropW = 1;
    let cropH = 1;
    if (currentRatio > targetRatio) {
      cropW = targetRatio / currentRatio;
      cropH = 1;
    } else {
      cropW = 1;
      cropH = currentRatio / targetRatio;
    }
    const left = (1 - cropW) / 2;
    const top = (1 - cropH) / 2;
    setBox({ left, top, right: left + cropW, bottom: top + cropH });
  };

  const handleRestoreOriginal = async () => {
    if (!api || !imgEl) return;
    const origId = imgEl.customData?.originalFileId;
    if (origId && api.getFiles()[origId]) {
      await syncHistorySnapshot(api);
      const current = api.getSceneElements() as unknown as ImageEl[];
      const next = current.map((el) => {
        if (el.id !== imgEl.id) return el;
        return {
          ...el,
          fileId: origId,
          width: el.customData?.originalWidth || el.width,
          height: el.customData?.originalHeight || el.height,
          version: (el.version || 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        };
      });
      api.updateScene({
        elements: next as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      onClose();
      return;
    }
    setPreset("free");
    setBox({ left: 0, top: 0, right: 1, bottom: 1 });
  };

  const handleApplyCrop = useCallback(() => {
    if (!api || !imgEl || !imgEl.fileId) {
      onClose();
      return;
    }
    const file = api.getFiles()[imgEl.fileId];
    if (!file?.dataURL) {
      onClose();
      return;
    }

    const isNoop =
      preset !== "circle" &&
      box.left < 0.005 &&
      box.top < 0.005 &&
      box.right > 0.995 &&
      box.bottom > 0.995;
    if (isNoop) {
      onClose();
      return;
    }

    const img = new Image();
    img.onload = async () => {
      const sx = Math.round(box.left * img.naturalWidth);
      const sy = Math.round(box.top * img.naturalHeight);
      const sw = Math.max(4, Math.round((box.right - box.left) * img.naturalWidth));
      const sh = Math.max(4, Math.round((box.bottom - box.top) * img.naturalHeight));

      const canvas = document.createElement("canvas");
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        onClose();
        return;
      }

      if (preset === "circle") {
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(sw / 2, sh / 2, sw / 2, sh / 2, 0, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
        ctx.restore();
      } else {
        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      }

      const newDataUrl = canvas.toDataURL("image/png");
      const newFileId = `crop-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

      api.addFiles([
        {
          id: newFileId as never,
          dataURL: newDataUrl as never,
          mimeType: "image/png",
          created: Date.now(),
        },
      ]);

      const newX = imgEl.x + box.left * imgEl.width;
      const newY = imgEl.y + box.top * imgEl.height;
      const newW = (box.right - box.left) * imgEl.width;
      const newH = (box.bottom - box.top) * imgEl.height;

      await syncHistorySnapshot(api);
      const current = api.getSceneElements() as unknown as ImageEl[];
      const next = current.map((el) => {
        if (el.id !== imgEl.id) return el;
        return {
          ...el,
          fileId: newFileId,
          x: newX,
          y: newY,
          width: Math.max(16, newW),
          height: Math.max(16, newH),
          customData: {
            originalFileId: el.customData?.originalFileId || el.fileId,
            originalWidth: el.customData?.originalWidth || el.width,
            originalHeight: el.customData?.originalHeight || el.height,
          },
          version: (el.version || 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        };
      });

      api.updateScene({
        elements: next as never,
        captureUpdate: CaptureUpdateAction.IMMEDIATELY,
      });
      onClose();
    };
    img.src = file.dataURL;
  }, [api, imgEl, box, preset, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Alt") setAltHeld(true);
      if (e.key === "Escape") onClose();
      if (e.key === "Enter") {
        e.preventDefault();
        handleApplyCrop();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Alt") setAltHeld(false);
    };
    const onBlur = () => setAltHeld(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("blur", onBlur);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("blur", onBlur);
    };
  }, [onClose, handleApplyCrop]);

  if (!imgEl) return null;

  const screenX = (imgEl.x + viewport.scrollX) * viewport.zoom;
  const screenY = (imgEl.y + viewport.scrollY) * viewport.zoom;
  const screenW = imgEl.width * viewport.zoom;
  const screenH = imgEl.height * viewport.zoom;

  const cropX = screenX + box.left * screenW;
  const cropY = screenY + box.top * screenH;
  const cropW = (box.right - box.left) * screenW;
  const cropH = (box.bottom - box.top) * screenH;

  const startDragHandle = (e: React.PointerEvent, handle: CropHandle) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const startY = e.clientY;
    const startBox = { ...box };

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / Math.max(1, screenW);
      const dy = (ev.clientY - startY) / Math.max(1, screenH);
      const mirror = mirrorLocked || ev.altKey;
      setBox(computeCropBoxDrag(startBox, handle, dx, dy, mirror));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      style={{ position: "fixed", inset: 0, zIndex: 70 }}
      onClick={onClose}
    >
      {/* Dimmed cutout over the image */}
      <svg
        style={{
          position: "fixed",
          left: screenX,
          top: screenY,
          width: screenW,
          height: screenH,
          pointerEvents: "none",
        }}
      >
        <defs>
          <mask id="kairo-crop-mask">
            <rect width="100%" height="100%" fill="white" />
            {preset === "circle" ? (
              <ellipse
                cx={((box.left + box.right) / 2) * screenW}
                cy={((box.top + box.bottom) / 2) * screenH}
                rx={(cropW / 2)}
                ry={(cropH / 2)}
                fill="black"
              />
            ) : (
              <rect
                x={box.left * screenW}
                y={box.top * screenH}
                width={cropW}
                height={cropH}
                fill="black"
              />
            )}
          </mask>
        </defs>
        <rect
          width="100%"
          height="100%"
          fill="rgba(15, 23, 42, 0.58)"
          mask="url(#kairo-crop-mask)"
        />
      </svg>

      {/* Active Crop Frame */}
      <div
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => startDragHandle(e, "move")}
        style={{
          position: "fixed",
          left: cropX,
          top: cropY,
          width: cropW,
          height: cropH,
          border: "2px solid #4f46e5",
          borderRadius: preset === "circle" ? "50%" : 2,
          cursor: "move",
          boxSizing: "border-box",
        }}
      >
        {(["nw", "ne", "sw", "se", "n", "s", "e", "w"] as const).map((h) => {
          const style: React.CSSProperties = {
            position: "absolute",
            width: 12,
            height: 12,
            background: "#ffffff",
            border: "2px solid #4f46e5",
            borderRadius: "50%",
            transform: "translate(-50%, -50%)",
            cursor: `${h}-resize`,
          };
          if (h === "nw") { style.left = 0; style.top = 0; }
          if (h === "ne") { style.left = "100%"; style.top = 0; }
          if (h === "sw") { style.left = 0; style.top = "100%"; }
          if (h === "se") { style.left = "100%"; style.top = "100%"; }
          if (h === "n") { style.left = "50%"; style.top = 0; }
          if (h === "s") { style.left = "50%"; style.top = "100%"; }
          if (h === "w") { style.left = 0; style.top = "50%"; }
          if (h === "e") { style.left = "100%"; style.top = "50%"; }
          return (
            <div
              key={h}
              style={style}
              onPointerDown={(e) => startDragHandle(e, h)}
            />
          );
        })}
      </div>

      {/* Floating Crop Control Pill */}
      <div
        className="kairo-element-toolbar"
        style={{
          top: Math.max(16, screenY - 58),
          left: Math.min(window.innerWidth - 280, Math.max(280, screenX + screenW / 2)),
          zIndex: 75,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={`kairo-et-btn ${preset === "free" ? "active" : ""}`}
          onClick={() => applyPreset("free")}
        >
          {t.imageTools.presetFree}
        </button>
        <button
          type="button"
          className={`kairo-et-btn ${preset === "circle" ? "active" : ""}`}
          onClick={() => applyPreset("circle")}
          title={t.imageTools.presetCircle}
        >
          <Circle size={14} style={{ marginRight: 4 }} />
          {t.imageTools.presetCircle}
        </button>
        <button
          type="button"
          className={`kairo-et-btn ${preset === "square" ? "active" : ""}`}
          onClick={() => applyPreset("square")}
        >
          1:1
        </button>
        <button
          type="button"
          className={`kairo-et-btn ${preset === "portrait" ? "active" : ""}`}
          onClick={() => applyPreset("portrait")}
        >
          3:4
        </button>
        <button
          type="button"
          className={`kairo-et-btn ${preset === "landscape" ? "active" : ""}`}
          onClick={() => applyPreset("landscape")}
        >
          4:3
        </button>
        <button
          type="button"
          className={`kairo-et-btn ${preset === "wide" ? "active" : ""}`}
          onClick={() => applyPreset("wide")}
        >
          16:9
        </button>

        <div className="kairo-et-sep" />

        <button
          type="button"
          className={`kairo-et-btn kairo-et-angle-reset ${mirrorLocked || altHeld ? "active" : ""}`}
          onClick={() => setMirrorLocked((v) => !v)}
          title={t.imageTools.mirrorCropHint}
        >
          <FlipHorizontal2 size={14} />
          <span>{t.imageTools.mirrorCrop}</span>
        </button>

        <button
          type="button"
          className="kairo-et-btn"
          onClick={handleRestoreOriginal}
          title={t.imageTools.resetOriginal}
        >
          <RotateCcw size={14} />
        </button>

        <button
          type="button"
          className="kairo-btn-primary"
          style={{ flex: "none", display: "inline-flex", alignItems: "center", gap: 4 }}
          onClick={handleApplyCrop}
        >
          <Check size={14} />
          {t.imageTools.applyCrop}
        </button>

        <button
          type="button"
          className="kairo-et-btn"
          onClick={onClose}
          title={t.imageTools.cancelCrop}
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
};

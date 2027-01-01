import { useEffect, useRef } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

const ARROW_KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"]);
const ZOOM_IN_KEYS = new Set(["=", "+"]);
const ZOOM_OUT_KEYS = new Set(["-", "_"]);

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 10;

const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, z));

interface UseArrowKeyPanOptions {
  api: ExcalidrawImperativeAPI | null;
  disabled: boolean;
  isHandToolActive: () => boolean;
  hasExtraSelection: () => boolean;
  onViewportSync: (vp: { scrollX: number; scrollY: number; zoom: number }) => void;
}

/**
 * Silky 60fps Miro-style keyboard camera controller:
 * - Arrow keys: smooth acceleration, diagonals, and gentle inertia glide (Shift = faster)
 * - '=' / '+' and '-' keys: smooth viewport-centered zoom in / zoom out (tap or hold)
 * - Automatically yields when editing text, presenting slides, or when elements are selected (for arrows)
 */
export function useArrowKeyPan({
  api,
  disabled,
  isHandToolActive,
  hasExtraSelection,
  onViewportSync,
}: UseArrowKeyPanOptions) {
  const optsRef = useRef({ disabled, isHandToolActive, hasExtraSelection, onViewportSync });
  optsRef.current = { disabled, isHandToolActive, hasExtraSelection, onViewportSync };

  useEffect(() => {
    if (!api) return;

    const heldArrows = new Set<string>();
    let zoomHoldDir: -1 | 0 | 1 = 0;
    let targetZoom: number | null = null;
    let shiftHeld = false;
    let vx = 0; // screen px/sec
    let vy = 0;
    let rafId = 0;
    let lastTime = 0;

    const isEditableTarget = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      if (
        el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.tagName === "SELECT" ||
          el.isContentEditable)
      ) {
        return true;
      }
      return Boolean(api.getAppState().editingTextElement);
    };

    const canPanNow = (target: EventTarget | null) => {
      if (optsRef.current.disabled || isEditableTarget(target)) return false;
      if (optsRef.current.isHandToolActive()) return true;
      const st = api.getAppState();
      const hasExcalidrawSelection = Object.keys(st.selectedElementIds || {}).length > 0;
      return !hasExcalidrawSelection && !optsRef.current.hasExtraSelection();
    };

    const canZoomNow = (target: EventTarget | null) => {
      if (optsRef.current.disabled || isEditableTarget(target)) return false;
      return true;
    };

    const tick = (now: number) => {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 1 / 60;
      lastTime = now;

      // 1) Smooth arrow-key panning velocity
      let dirX = 0;
      let dirY = 0;
      if (heldArrows.has("ArrowLeft")) dirX += 1;
      if (heldArrows.has("ArrowRight")) dirX -= 1;
      if (heldArrows.has("ArrowUp")) dirY += 1;
      if (heldArrows.has("ArrowDown")) dirY -= 1;

      if (dirX !== 0 && dirY !== 0) {
        const inv = 1 / Math.SQRT2;
        dirX *= inv;
        dirY *= inv;
      }

      const maxSpeed = shiftHeld ? 1450 : 760;
      const targetVx = dirX * maxSpeed;
      const targetVy = dirY * maxSpeed;
      const panRate = dirX !== 0 || dirY !== 0 ? 11.5 : 13.5;
      const panBlend = 1 - Math.exp(-panRate * dt);
      vx += (targetVx - vx) * panBlend;
      vy += (targetVy - vy) * panBlend;

      const st = api.getAppState();
      const curZoom = st.zoom?.value || 1;
      let nextZoom = curZoom;
      let nextScrollX = st.scrollX;
      let nextScrollY = st.scrollY;
      let changed = false;

      // 2) Smooth viewport-centered zoom
      if (zoomHoldDir !== 0) {
        const baseTarget = targetZoom ?? curZoom;
        targetZoom = clampZoom(baseTarget * Math.exp(zoomHoldDir * 1.5 * dt));
      }

      let zoomActive = false;
      if (targetZoom !== null) {
        const diff = targetZoom - curZoom;
        if (Math.abs(diff) > 0.0015) {
          const zoomBlend = 1 - Math.exp(-15 * dt);
          nextZoom = clampZoom(curZoom + diff * zoomBlend);
          const cx = (st.width || window.innerWidth) / 2;
          const cy = (st.height || window.innerHeight) / 2;
          const sceneCx = cx / curZoom - nextScrollX;
          const sceneCy = cy / curZoom - nextScrollY;
          nextScrollX = cx / nextZoom - sceneCx;
          nextScrollY = cy / nextZoom - sceneCy;
          changed = true;
          zoomActive = true;
        } else {
          if (Math.abs(diff) > 1e-5) {
            nextZoom = targetZoom;
            const cx = (st.width || window.innerWidth) / 2;
            const cy = (st.height || window.innerHeight) / 2;
            const sceneCx = cx / curZoom - nextScrollX;
            const sceneCy = cy / curZoom - nextScrollY;
            nextScrollX = cx / nextZoom - sceneCx;
            nextScrollY = cy / nextZoom - sceneCy;
            changed = true;
          }
          if (zoomHoldDir === 0) {
            targetZoom = null;
          }
        }
      }

      // 3) Apply pan delta
      const panSpeed = Math.hypot(vx, vy);
      const panActive = panSpeed > 2;
      if (panActive) {
        nextScrollX += (vx * dt) / nextZoom;
        nextScrollY += (vy * dt) / nextZoom;
        changed = true;
      }

      if (changed) {
        api.updateScene({
          appState: {
            scrollX: nextScrollX,
            scrollY: nextScrollY,
            zoom: { value: nextZoom as never },
          },
        });
        optsRef.current.onViewportSync({
          scrollX: nextScrollX,
          scrollY: nextScrollY,
          zoom: nextZoom,
        });
      }

      if (panActive || zoomActive || heldArrows.size > 0 || zoomHoldDir !== 0) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        vx = 0;
        vy = 0;
        rafId = 0;
        lastTime = 0;
      }
    };

    const ensureLoop = () => {
      if (!rafId) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        shiftHeld = true;
        return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;

      // Smooth Zoom In ('=' / '+' / NumpadAdd) & Zoom Out ('-' / '_' / NumpadSubtract)
      const isZoomIn = ZOOM_IN_KEYS.has(e.key) || e.code === "Equal" || e.code === "NumpadAdd";
      const isZoomOut = ZOOM_OUT_KEYS.has(e.key) || e.code === "Minus" || e.code === "NumpadSubtract";
      if (isZoomIn || isZoomOut) {
        if (!canZoomNow(e.target)) return;
        e.preventDefault();
        e.stopPropagation();
        const dir: -1 | 1 = isZoomIn ? 1 : -1;
        if (!e.repeat) {
          const cur = targetZoom ?? (api.getAppState().zoom?.value || 1);
          targetZoom = clampZoom(isZoomIn ? cur * 1.25 : cur / 1.25);
        }
        zoomHoldDir = dir;
        ensureLoop();
        return;
      }

      // Smooth Arrow-Key Panning
      if (!ARROW_KEYS.has(e.key)) return;
      if (!canPanNow(e.target)) return;

      e.preventDefault();
      e.stopPropagation();
      shiftHeld = e.shiftKey;

      if (!heldArrows.has(e.key)) {
        heldArrows.add(e.key);
        const kick = e.shiftKey ? 280 : 170;
        if (e.key === "ArrowLeft") vx = Math.max(vx, kick);
        if (e.key === "ArrowRight") vx = Math.min(vx, -kick);
        if (e.key === "ArrowUp") vy = Math.max(vy, kick);
        if (e.key === "ArrowDown") vy = Math.min(vy, -kick);
      }
      ensureLoop();
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "Shift") {
        shiftHeld = false;
        return;
      }
      if (ARROW_KEYS.has(e.key)) {
        heldArrows.delete(e.key);
      }
      const isZoomIn = ZOOM_IN_KEYS.has(e.key) || e.code === "Equal" || e.code === "NumpadAdd";
      const isZoomOut = ZOOM_OUT_KEYS.has(e.key) || e.code === "Minus" || e.code === "NumpadSubtract";
      if ((isZoomIn && zoomHoldDir === 1) || (isZoomOut && zoomHoldDir === -1)) {
        zoomHoldDir = 0;
      }
    };

    const onBlur = () => {
      heldArrows.clear();
      zoomHoldDir = 0;
      shiftHeld = false;
    };

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    window.addEventListener("blur", onBlur);

    return () => {
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      window.removeEventListener("blur", onBlur);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [api]);
}

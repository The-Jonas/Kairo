import { useEffect } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";

const EDGE_PX = 58;
const MAX_SPEED_PX = 16; // screen px per ~16ms frame at the very edge

/**
 * Smooth Miro/Figma-style edge auto-pan:
 * When the user drags any object (sticky note, pad, image, shape, arrow, or rich text)
 * toward any edge of the viewport, the camera smoothly follows so nothing gets lost off-screen.
 */
export function useEdgeAutoPan(api: ExcalidrawImperativeAPI | null, enabled: boolean) {
  useEffect(() => {
    if (!api || !enabled) return;

    let dragging = false;
    let moved = false;
    let downX = 0;
    let downY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let lastTime = 0;

    const isUiElement = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      if (!el) return true;
      if (
        el.tagName === "INPUT" ||
        el.tagName === "TEXTAREA" ||
        el.tagName === "SELECT" ||
        el.isContentEditable
      ) {
        return true;
      }
      return Boolean(
        el.closest?.(
          ".kairo-toolbar, .kairo-element-toolbar, .kairo-topbar-left, .kairo-topbar-right, .kairo-quick-inspector, .kairo-modal-backdrop, .kairo-drawer, .kairo-bottom-right, .kairo-minimap, .context-menu"
        )
      );
    };

    const stop = () => {
      dragging = false;
      moved = false;
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };

    const tick = (now: number) => {
      if (!dragging) {
        rafId = 0;
        return;
      }
      const dt = lastTime ? Math.min(32, now - lastTime) / 16.67 : 1;
      lastTime = now;

      if (moved) {
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        let vx = 0;
        let vy = 0;

        if (curX < EDGE_PX) {
          const t = (EDGE_PX - curX) / EDGE_PX;
          vx = -MAX_SPEED_PX * t * t;
        } else if (curX > vw - EDGE_PX) {
          const t = (curX - (vw - EDGE_PX)) / EDGE_PX;
          vx = MAX_SPEED_PX * t * t;
        }

        if (curY < EDGE_PX) {
          const t = (EDGE_PX - curY) / EDGE_PX;
          vy = -MAX_SPEED_PX * t * t;
        } else if (curY > vh - EDGE_PX) {
          const t = (curY - (vh - EDGE_PX)) / EDGE_PX;
          vy = MAX_SPEED_PX * t * t;
        }

        if (vx !== 0 || vy !== 0) {
          const st = api.getAppState();
          // Skip auto-pan if user is using the hand tool or editing text
          if (st.activeTool.type !== "hand" && !st.editingTextElement) {
            const z = Math.max(0.1, st.zoom.value);
            const nextScrollX = st.scrollX - (vx * dt) / z;
            const nextScrollY = st.scrollY - (vy * dt) / z;
            api.updateScene({
              appState: {
                scrollX: nextScrollX,
                scrollY: nextScrollY,
              } as never,
            });
            // Notify Excalidraw & Kairo drag listeners so the dragged object moves along with the camera
            const canvas =
              document.querySelector<HTMLCanvasElement>(".kairo-canvas-host .excalidraw__canvas.interactive") ||
              document.querySelector<HTMLCanvasElement>(".kairo-canvas-host canvas");
            const synthetic = new PointerEvent("pointermove", {
              clientX: curX,
              clientY: curY,
              buttons: 1,
              pointerId: 1,
              pointerType: "mouse",
              bubbles: true,
            });
            (canvas ?? window).dispatchEvent(synthetic);
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 || isUiElement(e.target)) return;
      const st = api.getAppState();
      if (st.activeTool.type === "hand" || st.editingTextElement) return;
      dragging = true;
      moved = false;
      downX = curX = e.clientX;
      downY = curY = e.clientY;
      lastTime = performance.now();
      if (!rafId) rafId = requestAnimationFrame(tick);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!dragging) return;
      if ((e.buttons & 1) === 0) {
        stop();
        return;
      }
      curX = e.clientX;
      curY = e.clientY;
      if (!moved && Math.hypot(curX - downX, curY - downY) >= 6) {
        moved = true;
      }
    };

    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointermove", onPointerMove, true);
    window.addEventListener("pointerup", stop, true);
    window.addEventListener("pointercancel", stop, true);
    window.addEventListener("blur", stop);

    return () => {
      stop();
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointermove", onPointerMove, true);
      window.removeEventListener("pointerup", stop, true);
      window.removeEventListener("pointercancel", stop, true);
      window.removeEventListener("blur", stop);
    };
  }, [api, enabled]);
}

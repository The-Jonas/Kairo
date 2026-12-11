import React, { useEffect, useRef, useState } from "react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  eraseFreehandAtSegment,
  findElementsInLasso,
  type RawFreedrawElement,
} from "../utils/drawTools";

interface DrawOverlayProps {
  mode: "eraser" | "precisionEraser" | "strokeEraser" | "lasso";
  api: ExcalidrawImperativeAPI | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  onLassoComplete: (selectedIds: string[], additive?: boolean) => void;
  onCancel?: () => void;
  eraserRadius: number; // screen px
  eraserColor: string;
}

interface TrailPoint {
  x: number;
  y: number;
  time: number;
}

const TRAIL_LIFETIME_MS = 280;
// The hit area of the pen erasers is exactly this circle.
const CircleCursor: React.FC<{ x: number; y: number; active: boolean; r: number; color: string }> = ({ x, y, active, r, color }) => (
  <div
    style={{
      position: "fixed",
      left: x - r,
      top: y - r,
      width: r * 2,
      height: r * 2,
      borderRadius: "50%",
      boxSizing: "border-box",
      border: `${r < 5 ? 1 : 1.5}px solid ${color}`,
      boxShadow: "0 0 0 1px rgba(15,23,42,0.55), inset 0 0 0 1px rgba(15,23,42,0.35)",
      background: active ? `${color}59` : "transparent",
      pointerEvents: "none",
      zIndex: 60,
    }}
  >
    {r < 7 && (
      // Tiny erasers are hard to see: a faint guide ring + center dot, hit area stays the exact circle.
      <>
        <span
          style={{
            position: "absolute",
            left: r - 9,
            top: r - 9,
            width: 18,
            height: 18,
            borderRadius: "50%",
            border: "1px dashed rgba(15,23,42,0.55)",
            boxShadow: "0 0 0 1px rgba(255,255,255,0.7)",
            boxSizing: "border-box",
          }}
        />
        <span
          style={{
            position: "absolute",
            left: r - 1.5,
            top: r - 1.5,
            width: 3,
            height: 3,
            borderRadius: "50%",
            background: "#0f172a",
            boxShadow: "0 0 0 1px rgba(255,255,255,0.85)",
          }}
        />
      </>
    )}
  </div>
);

const EraserCursor: React.FC<{ x: number; y: number; active: boolean }> = ({
  x,
  y,
  active,
}) => (
  <div
    style={{
      position: "fixed",
      left: x,
      top: y,
      transform: `translate(-4px, -20px) ${active ? "scale(0.94)" : "scale(1)"}`,
      pointerEvents: "none",
      zIndex: 60,
      transition: "transform 0.08s ease",
      filter: "drop-shadow(0 2px 4px rgba(0, 0, 0, 0.35))",
    }}
  >
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Eraser body (tilted Miro-style block, crisp on both dark and light boards) */}
      <path
        d="M14.3 3.7a2.1 2.1 0 0 1 3 0l3 3a2.1 2.1 0 0 1 0 3L11.2 18.8a2 2 0 0 1-1.4.6H6.1a1.5 1.5 0 0 1-1.1-.4l-1.9-1.9a2.1 2.1 0 0 1 0-3L14.3 3.7Z"
        fill="#f8fafc"
        stroke="#0f172a"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Colored sleeve section */}
      <path
        d="M9.6 8.4l6 6 4.7-4.7a2.1 2.1 0 0 0 0-3l-3-3a2.1 2.1 0 0 0-3 0L9.6 8.4Z"
        fill="#cbd5e1"
        stroke="#0f172a"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle ground line under erasing tip */}
      <path
        d="M6.2 19.4h7.5"
        stroke="#94a3b8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  </div>
);

const LassoCursor: React.FC<{ x: number; y: number; active: boolean }> = ({
  x,
  y,
  active,
}) => (
  <div
    style={{
      position: "fixed",
      left: x,
      top: y,
      transform: `translate(-4px, -18px) ${active ? "scale(0.94)" : "scale(1)"}`,
      pointerEvents: "none",
      zIndex: 60,
      transition: "transform 0.08s ease",
      filter: "drop-shadow(0 1.5px 3px rgba(0, 0, 0, 0.45))",
    }}
  >
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* White halo for contrast on dark boards */}
      <path
        d="M7 22a5 5 0 0 1-2-4M7 16.93c.96.43 1.96.74 2.99.91M3.34 14A6.8 6.8 0 0 1 2 10c0-4.42 4.48-8 10-8s10 3.58 10 8a7.19 7.19 0 0 1-.33 2M5 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z"
        stroke="#ffffff"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 22a5 5 0 0 1-2-4M7 16.93c.96.43 1.96.74 2.99.91M3.34 14A6.8 6.8 0 0 1 2 10c0-4.42 4.48-8 10-8s10 3.58 10 8a7.19 7.19 0 0 1-.33 2"
        stroke="#0f172a"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx="5"
        cy="16"
        r="2"
        fill="#4f6ef7"
        stroke="#0f172a"
        strokeWidth="1.5"
      />
    </svg>
  </div>
);

export const DrawOverlay: React.FC<DrawOverlayProps> = ({
  mode,
  api,
  viewport,
  onLassoComplete,
  onCancel,
  eraserRadius,
  eraserColor,
}) => {
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const [isErasing, setIsErasing] = useState(false);
  const [isLassoing, setIsLassoing] = useState(false);
  const [lassoScreenPts, setLassoScreenPts] = useState<[number, number][]>([]);
  const draggingRef = useRef(false);
  const lastScenePtRef = useRef<[number, number] | null>(null);
  const lastScreenPtRef = useRef<[number, number] | null>(null);
  const lassoScenePtsRef = useRef<[number, number][]>([]);

  const trailCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const trailPtsRef = useRef<TrailPoint[]>([]);
  const rafRef = useRef<number | null>(null);

  const isPenEraser = mode === "precisionEraser" || mode === "strokeEraser";
  const trailWidthRef = useRef(0);
  trailWidthRef.current = isPenEraser ? eraserRadius * 2 : 0;
  const trailColorRef = useRef(eraserColor);
  trailColorRef.current = eraserColor;

  const drawTrailFrame = () => {
    const canvas = trailCanvasRef.current;
    if (!canvas) {
      rafRef.current = null;
      return;
    }

    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      rafRef.current = null;
      return;
    }

    const now = performance.now();
    const pts = trailPtsRef.current.filter((p) => now - p.time < TRAIL_LIFETIME_MS);
    trailPtsRef.current = pts;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    if (pts.length >= 2) {
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      for (let i = 1; i < pts.length; i++) {
        const p0 = pts[i - 1];
        const p1 = pts[i];
        const ageRatio = Math.max(0, 1 - (now - p1.time) / TRAIL_LIFETIME_MS);
        // pen erasers: trail as wide as the erased area so you see exactly what was touched
        const fixed = trailWidthRef.current;
        const width = fixed || 1.5 + ageRatio * 7.5;
        const alpha = fixed ? ageRatio * 0.4 : ageRatio * 0.56;

        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.globalAlpha = fixed ? alpha : 1;
        ctx.strokeStyle = fixed ? trailColorRef.current : `rgba(156, 163, 175, ${alpha.toFixed(3)})`;
        ctx.lineWidth = width;
        ctx.stroke();
      }
    }

    if (pts.length > 0) {
      rafRef.current = window.requestAnimationFrame(drawTrailFrame);
    } else {
      rafRef.current = null;
    }
  };

  const pushTrailPoint = (x: number, y: number) => {
    trailPtsRef.current.push({ x, y, time: performance.now() });
    if (rafRef.current === null) {
      rafRef.current = window.requestAnimationFrame(drawTrailFrame);
    }
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, []);

  // Passive window listeners for Excalidraw's native stroke eraser ("eraser")
  // so it gets the exact same Miro eraser cursor + fading trail without blocking events
  useEffect(() => {
    if (mode !== "eraser") return;

    const isOverUi = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return Boolean(
        target.closest(
          ".kairo-toolbar-dock, .kairo-topbar-left, .kairo-topbar-right, .kairo-element-toolbar, .kairo-modal-backdrop, .kairo-drawer-backdrop, .kairo-comment-pin, .kairo-quick-create"
        )
      );
    };

    const onDown = (e: PointerEvent) => {
      if (e.button !== 0 || isOverUi(e.target)) return;
      draggingRef.current = true;
      setIsErasing(true);
      setCursor({ x: e.clientX, y: e.clientY });
      pushTrailPoint(e.clientX, e.clientY);
    };

    const onMove = (e: PointerEvent) => {
      if (isOverUi(e.target) && !draggingRef.current) {
        setCursor(null);
        return;
      }
      setCursor({ x: e.clientX, y: e.clientY });
      if (draggingRef.current) {
        pushTrailPoint(e.clientX, e.clientY);
      }
    };

    const onUp = () => {
      draggingRef.current = false;
      setIsErasing(false);
    };

    const onLeave = () => {
      draggingRef.current = false;
      setIsErasing(false);
      setCursor(null);
    };

    window.addEventListener("pointerdown", onDown, true);
    window.addEventListener("pointermove", onMove, true);
    window.addEventListener("pointerup", onUp, true);
    document.addEventListener("mouseleave", onLeave);

    return () => {
      window.removeEventListener("pointerdown", onDown, true);
      window.removeEventListener("pointermove", onMove, true);
      window.removeEventListener("pointerup", onUp, true);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [mode]);

  useEffect(() => {
    if (mode !== "lasso") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (draggingRef.current) {
        draggingRef.current = false;
        setIsLassoing(false);
        lastScreenPtRef.current = null;
        lassoScenePtsRef.current = [];
        setLassoScreenPts([]);
      } else {
        onCancel?.();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [mode, onCancel]);

  // The overlay sits on top of the canvas: hand wheel events (Ctrl+wheel zoom, scroll pan) down to it.
  const overlayRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const el = overlayRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const canvas = document.querySelector<HTMLCanvasElement>("canvas.interactive");
      if (!canvas) return;
      e.preventDefault();
      canvas.dispatchEvent(
        new WheelEvent("wheel", {
          bubbles: true,
          cancelable: true,
          clientX: e.clientX,
          clientY: e.clientY,
          deltaX: e.deltaX,
          deltaY: e.deltaY,
          deltaMode: e.deltaMode,
          ctrlKey: e.ctrlKey,
          shiftKey: e.shiftKey,
          altKey: e.altKey,
          metaKey: e.metaKey,
        })
      );
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [mode]);

  const toScene = (clientX: number, clientY: number): [number, number] => {
    if (api) {
      const appState = api.getAppState();
      const zoom = appState.zoom?.value || 1;
      const offsetLeft = appState.offsetLeft || 0;
      const offsetTop = appState.offsetTop || 0;
      return [
        (clientX - offsetLeft) / zoom - appState.scrollX,
        (clientY - offsetTop) / zoom - appState.scrollY,
      ];
    }
    return [
      clientX / viewport.zoom - viewport.scrollX,
      clientY / viewport.zoom - viewport.scrollY,
    ];
  };

  // Pen erasers: collect every pointer sample (coalesced = full mouse resolution) and apply them
  // in ONE scene update per frame, so erasing keeps up with the cursor even at tiny sizes.
  const eraseQueueRef = useRef<[number, number, number, number][]>([]);
  const eraseRafRef = useRef<number | null>(null);
  const eraseCfgRef = useRef({ radiusPx: eraserRadius, whole: mode === "strokeEraser" });
  eraseCfgRef.current = { radiusPx: eraserRadius, whole: mode === "strokeEraser" };

  const flushErase = () => {
    eraseRafRef.current = null;
    const queue = eraseQueueRef.current;
    eraseQueueRef.current = [];
    if (!api || queue.length === 0) return;
    const radius = eraseCfgRef.current.radiusPx / (api.getAppState().zoom?.value || 1);
    let els = api.getSceneElements() as unknown as RawFreedrawElement[];
    let changed = false;
    for (const [x1, y1, x2, y2] of queue) {
      const res = eraseFreehandAtSegment(els, x1, y1, x2, y2, radius, eraseCfgRef.current.whole);
      if (res.changed) {
        els = res.elements;
        changed = true;
      }
    }
    if (changed) api.updateScene({ elements: els as never });
  };

  const queueErase = (seg: [number, number, number, number], now = false) => {
    eraseQueueRef.current.push(seg);
    if (now) {
      if (eraseRafRef.current !== null) cancelAnimationFrame(eraseRafRef.current);
      flushErase();
    } else if (eraseRafRef.current === null) {
      eraseRafRef.current = requestAnimationFrame(flushErase);
    }
  };

  // Middle mouse button held = hand tool: drag to pan while the eraser/lasso stays selected.
  const panRef = useRef<[number, number] | null>(null);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button === 1 && api) {
      e.preventDefault();
      panRef.current = [e.clientX, e.clientY];
      e.currentTarget.setPointerCapture(e.pointerId);
      return;
    }
    if (e.button !== 0 || !api) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    draggingRef.current = true;

    const pt = toScene(e.clientX, e.clientY);
    lastScenePtRef.current = pt;

    if (isPenEraser) {
      setIsErasing(true);
      pushTrailPoint(e.clientX, e.clientY);
      queueErase([pt[0], pt[1], pt[0], pt[1]], true);
    } else if (mode === "lasso") {
      setIsLassoing(true);
      lastScreenPtRef.current = [e.clientX, e.clientY];
      lassoScenePtsRef.current = [pt];
      setLassoScreenPts([[e.clientX, e.clientY]]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    setCursor({ x: e.clientX, y: e.clientY });
    if (panRef.current && api) {
      const st = api.getAppState();
      const z = st.zoom?.value || 1;
      api.updateScene({
        appState: {
          scrollX: st.scrollX + (e.clientX - panRef.current[0]) / z,
          scrollY: st.scrollY + (e.clientY - panRef.current[1]) / z,
        },
      });
      panRef.current = [e.clientX, e.clientY];
      return;
    }
    if (!draggingRef.current || !api) return;

    const pt = toScene(e.clientX, e.clientY);

    if (isPenEraser) {
      const samples = e.nativeEvent.getCoalescedEvents?.() ?? [];
      for (const ev of samples.length ? samples : [e.nativeEvent]) {
        const q = toScene(ev.clientX, ev.clientY);
        const prev = lastScenePtRef.current || q;
        queueErase([prev[0], prev[1], q[0], q[1]]);
        lastScenePtRef.current = q;
        pushTrailPoint(ev.clientX, ev.clientY);
      }
    } else if (mode === "lasso") {
      const lastScreen = lastScreenPtRef.current;
      if (
        !lastScreen ||
        Math.hypot(e.clientX - lastScreen[0], e.clientY - lastScreen[1]) >= 3
      ) {
        lastScreenPtRef.current = [e.clientX, e.clientY];
        lassoScenePtsRef.current.push(pt);
        setLassoScreenPts((prev) => [...prev, [e.clientX, e.clientY]]);
      }
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLDivElement>) => {
    if (panRef.current) {
      panRef.current = null;
      if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      return;
    }
    if (!draggingRef.current) return;
    if (e && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    if (eraseQueueRef.current.length) flushErase();
    setIsErasing(false);
    setIsLassoing(false);
    lastScenePtRef.current = null;
    lastScreenPtRef.current = null;

    if (mode === "lasso" && api) {
      const current = api.getSceneElements() as unknown as RawFreedrawElement[];
      const ids = findElementsInLasso(current, lassoScenePtsRef.current);
      lassoScenePtsRef.current = [];
      setLassoScreenPts([]);
      onLassoComplete(ids, Boolean(e?.shiftKey));
    }
  };

  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    panRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    draggingRef.current = false;
    setIsErasing(false);
    setIsLassoing(false);
    lastScenePtRef.current = null;
    lastScreenPtRef.current = null;
    lassoScenePtsRef.current = [];
    setLassoScreenPts([]);
  };

  const svgPoints = lassoScreenPts.map(([x, y]) => `${x},${y}`).join(" ");

  if (mode === "eraser") {
    return (
      <>
        <canvas
          ref={trailCanvasRef}
          style={{
            position: "fixed",
            inset: 0,
            width: "100vw",
            height: "100vh",
            pointerEvents: "none",
            zIndex: 25,
          }}
        />
        {cursor && <EraserCursor x={cursor.x} y={cursor.y} active={isErasing} />}
      </>
    );
  }

  return (
    <div
      ref={overlayRef}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 24,
        cursor: "none",
      }}
      onMouseDown={(e) => {
        if (e.button === 1) e.preventDefault(); // no browser auto-scroll circle
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={() => {
        if (!draggingRef.current) {
          setCursor(null);
        }
      }}
    >
      {isPenEraser && (
        <canvas
          ref={trailCanvasRef}
          style={{ position: "fixed", inset: 0, width: "100vw", height: "100vh", pointerEvents: "none" }}
        />
      )}

      {isPenEraser && cursor && <CircleCursor x={cursor.x} y={cursor.y} active={isErasing} r={eraserRadius} color={eraserColor} />}


      {mode === "lasso" && cursor && (
        <LassoCursor x={cursor.x} y={cursor.y} active={isLassoing} />
      )}

      {mode === "lasso" && lassoScreenPts.length > 1 && (
        <svg
          style={{
            position: "fixed",
            inset: 0,
            width: "100%",
            height: "100%",
            pointerEvents: "none",
          }}
        >
          <polyline
            points={svgPoints}
            fill="none"
            stroke="#4f6ef7"
            strokeWidth={1.8}
            strokeDasharray="5 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </div>
  );
};

import React, { useEffect, useRef, useState } from "react";
import { CaptureUpdateAction, convertToExcalidrawElements } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  ArrowRight,
  Circle,
  Diamond,
  FileSearch,
  Lock,
  Square,
  StickyNote,
  Type,
} from "lucide-react";
import type { TranslationDictionary } from "../i18n/translations";
import { createInvestigationCardElements } from "./investigation/cardModel";
import { rotatePointAround } from "../utils/rotation";

import type { Side, SimpleEl } from "./quick-connectors/types";

interface QuickConnectorsProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
  darkBg: boolean;
  enabled: boolean;
  onArrowEditActiveChange?: (active: boolean) => void;
}


export const QuickConnectors: React.FC<QuickConnectorsProps> = ({
  t,
  api,
  selectedIds,
  viewport,
  sceneTick,
  darkBg,
  enabled,
  onArrowEditActiveChange,
}) => {
  const [dragState, setDragState] = useState<{
    fromScene: [number, number];
    toScene: [number, number];
    side: Side;
    sourceId: string;
    hoveredTargetId: string | null;
  } | null>(null);

  const [quickCreate, setQuickCreate] = useState<{
    endScene: [number, number];
    side: Side;
    arrowId?: string;
  } | null>(null);
  const [hoveredLockedId, setHoveredLockedId] = useState<string | null>(null);
  const [snapTarget, setSnapTarget] = useState<{
    el: SimpleEl;
    anchor: [number, number];
  } | null>(null);

  const startClientRef = useRef<[number, number] | null>(null);

  useEffect(() => {
    setQuickCreate(null);
  }, [selectedIds.join(",")]);

  useEffect(() => {
    if (!enabled || !api) {
      setHoveredLockedId(null);
      return;
    }
    const onPointerMove = (e: PointerEvent) => {
      const sx = e.clientX / viewport.zoom - viewport.scrollX;
      const sy = e.clientY / viewport.zoom - viewport.scrollY;
      const pad = 20 / viewport.zoom;
      const els = api.getSceneElements() as unknown as SimpleEl[];
      let found: string | null = null;
      for (let i = els.length - 1; i >= 0; i--) {
        const el = els[i];
        if (el.isDeleted || !el.locked || el.containerId) continue;
        if (
          sx >= el.x &&
          sx <= el.x + el.width + pad &&
          sy >= el.y - pad &&
          sy <= el.y + el.height
        ) {
          found = el.id;
          break;
        }
      }
      setHoveredLockedId((prev) => (prev === found ? prev : found));
    };

    window.addEventListener("pointermove", onPointerMove);
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, [enabled, api, viewport.scrollX, viewport.scrollY, viewport.zoom]);

  if (!enabled || !api) return null;
  void sceneTick;

  const toScreen = (sx: number, sy: number): [number, number] => [
    (sx + viewport.scrollX) * viewport.zoom,
    (sy + viewport.scrollY) * viewport.zoom,
  ];

  const toScene = (cx: number, cy: number): [number, number] => [
    cx / viewport.zoom - viewport.scrollX,
    cy / viewport.zoom - viewport.scrollY,
  ];

  const allElements = api.getSceneElements() as unknown as SimpleEl[];
  const lockedElements = allElements.filter(
    (el) => !el.isDeleted && el.locked && !el.containerId
  );

  const handleUnlockElement = (id: string) => {
    const current = api.getSceneElements() as unknown as SimpleEl[];
    const next = current.map((el) => {
      if (el.id !== id && el.containerId !== id) return el;
      return {
        ...el,
        locked: false,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });
    api.updateScene({
      elements: next as never,
      appState: { selectedElementIds: { [id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
  };

  const selectedEl =
    selectedIds.length === 1
      ? allElements.find(
          (el) =>
            !el.isDeleted &&
            !el.locked &&
            !el.containerId &&
            el.id === selectedIds[0] &&
            el.type !== "arrow" &&
            el.type !== "line" &&
            el.type !== "freedraw"
        )
      : undefined;

  const selectedArrow =
    selectedIds.length === 1
      ? allElements.find(
          (el) =>
            !el.isDeleted &&
            !el.locked &&
            el.id === selectedIds[0] &&
            (el.type === "arrow" || el.type === "line") &&
            Array.isArray(el.points) &&
            el.points.length >= 2
        )
      : undefined;

  const updateArrowPoints = (
    arrowId: string,
    newWorldPoints: [number, number][],
    enableCurve = true,
    bindingOverride?: {
      end: "start" | "end";
      targetId: string | null;
      fixedPoint?: [number, number] | null;
    },
    commitHistory = false
  ) => {
    if (newWorldPoints.length < 2) return;
    const origin = newWorldPoints[0];
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    const localPts: [number, number][] = newWorldPoints.map(([wx, wy]) => {
      const lx = wx - origin[0];
      const ly = wy - origin[1];
      if (lx < minX) minX = lx;
      if (ly < minY) minY = ly;
      if (lx > maxX) maxX = lx;
      if (ly > maxY) maxY = ly;
      return [lx, ly];
    });

    const current = api.getSceneElements() as unknown as SimpleEl[];
    const prevArrow = current.find((el) => el.id === arrowId);
    const oldBoundId =
      bindingOverride?.end === "start"
        ? prevArrow?.startBinding?.elementId
        : bindingOverride?.end === "end"
        ? prevArrow?.endBinding?.elementId
        : undefined;

    const next = current.map((el) => {
      if (el.id === arrowId) {
        const nextStartBinding =
          bindingOverride?.end === "start"
            ? bindingOverride.targetId
              ? {
                  elementId: bindingOverride.targetId,
                  focus: 0,
                  gap: 4,
                  fixedPoint: bindingOverride.fixedPoint ?? null,
                }
              : null
            : el.startBinding;
        const nextEndBinding =
          bindingOverride?.end === "end"
            ? bindingOverride.targetId
              ? {
                  elementId: bindingOverride.targetId,
                  focus: 0,
                  gap: 4,
                  fixedPoint: bindingOverride.fixedPoint ?? null,
                }
              : null
            : el.endBinding;

        return {
          ...el,
          x: origin[0],
          y: origin[1],
          width: Math.max(1, maxX - minX),
          height: Math.max(1, maxY - minY),
          points: localPts,
          startBinding: nextStartBinding,
          endBinding: nextEndBinding,
          ...(enableCurve && !el.elbowed ? { roundness: { type: 2 } } : {}),
          version: (el.version || 0) + 1,
          versionNonce: Math.floor(Math.random() * 2_000_000_000),
          updated: Date.now(),
        };
      }

      if (bindingOverride) {
        let bound = Array.isArray(el.boundElements) ? [...el.boundElements] : [];
        let touched = false;
        if (oldBoundId && el.id === oldBoundId && oldBoundId !== bindingOverride.targetId) {
          bound = bound.filter((b) => b.id !== arrowId);
          touched = true;
        }
        if (bindingOverride.targetId && el.id === bindingOverride.targetId) {
          if (!bound.some((b) => b.id === arrowId)) {
            bound.push({ id: arrowId, type: "arrow" });
            touched = true;
          }
        }
        if (touched) {
          return {
            ...el,
            boundElements: bound,
            version: (el.version || 0) + 1,
            versionNonce: Math.floor(Math.random() * 2_000_000_000),
            updated: Date.now(),
          };
        }
      }

      return el;
    });
    api.updateScene({
      elements: next as never,
      captureUpdate: commitHistory
        ? CaptureUpdateAction.IMMEDIATELY
        : CaptureUpdateAction.NEVER,
    });
  };

  const sideNormal = (side: Side): [number, number] => {
    switch (side) {
      case "top":
        return [0, -1];
      case "right":
        return [1, 0];
      case "bottom":
        return [0, 1];
      case "left":
        return [-1, 0];
    }
  };

  const fixedPointToSide = (fp?: [number, number] | null): Side | null => {
    if (!fp) return null;
    if (fp[1] <= 0.1) return "top";
    if (fp[0] >= 0.9) return "right";
    if (fp[1] >= 0.9) return "bottom";
    if (fp[0] <= 0.1) return "left";
    return null;
  };

  const computeMiroCurve = (
    from: [number, number],
    to: [number, number],
    sourceSide: Side | null,
    targetSide: Side | null
  ): {
    c1: [number, number];
    c2: [number, number];
    samples: [number, number][];
  } => {
    const dx = to[0] - from[0];
    const dy = to[1] - from[1];
    const dist = Math.hypot(dx, dy);
    const inferredSource: Side =
      sourceSide ||
      (Math.abs(dx) >= Math.abs(dy)
        ? dx >= 0
          ? "right"
          : "left"
        : dy >= 0
        ? "bottom"
        : "top");
    const [snx, sny] = sideNormal(inferredSource);

    if (targetSide) {
      // Both ends anchored to element sides -> smooth cubic S/C curve perpendicular to both sides
      const handle = Math.min(130, Math.max(40, dist * 0.4));
      const [tnx, tny] = sideNormal(targetSide);
      const c1: [number, number] = [from[0] + snx * handle, from[1] + sny * handle];
      const c2: [number, number] = [to[0] + tnx * handle, to[1] + tny * handle];
      const evalCubic = (t: number): [number, number] => {
        const u = 1 - t;
        return [
          u * u * u * from[0] +
            3 * u * u * t * c1[0] +
            3 * u * t * t * c2[0] +
            t * t * t * to[0],
          u * u * u * from[1] +
            3 * u * u * t * c1[1] +
            3 * u * t * t * c2[1] +
            t * t * t * to[1],
        ];
      };
      const samples: [number, number][] =
        dist > 35 ? [from, evalCubic(0.5), to] : [from, to];
      return { c1, c2, samples };
    }

    // Free end (dragging from an element into open space) -> true Miro Quadratic arc!
    // Exits perpendicular to sourceSide and sweeps in a single clean arc to the cursor.
    const handle = Math.min(110, Math.max(24, dist * 0.25));
    const q: [number, number] = [from[0] + snx * handle, from[1] + sny * handle];
    // Convert quadratic Q to cubic control points for SVG <path C ...>
    const c1: [number, number] = [
      from[0] + (2 / 3) * (q[0] - from[0]),
      from[1] + (2 / 3) * (q[1] - from[1]),
    ];
    const c2: [number, number] = [
      to[0] + (2 / 3) * (q[0] - to[0]),
      to[1] + (2 / 3) * (q[1] - to[1]),
    ];
    // Quadratic midpoint at t = 0.5: 0.25*from + 0.5*Q + 0.25*to
    const mid: [number, number] = [
      0.25 * from[0] + 0.5 * q[0] + 0.25 * to[0],
      0.25 * from[1] + 0.5 * q[1] + 0.25 * to[1],
    ];
    const samples: [number, number][] = dist > 30 ? [from, mid, to] : [from, to];
    return { c1, c2, samples };
  };

  const handleDragArrowEndpoint = (
    e: React.PointerEvent<HTMLButtonElement>,
    arrow: SimpleEl,
    end: "start" | "end"
  ) => {
    e.stopPropagation();
    e.preventDefault();
    onArrowEditActiveChange?.(true);
    const initialWorld: [number, number][] = (arrow.points || []).map(([px, py]) => [
      arrow.x + px,
      arrow.y + py,
    ]);
    let workingPoints = initialWorld.map((p): [number, number] => [p[0], p[1]]);
    const isFlexibleCurved = Boolean(
      arrow.roundness && !arrow.elbowed && workingPoints.length <= 3
    );
    const fixedStartSide = fixedPointToSide(arrow.startBinding?.fixedPoint);
    const fixedEndSide = fixedPointToSide(arrow.endBinding?.fixedPoint);

    let latestTargetId: string | null = null;
    let latestFixedPoint: [number, number] | null = null;

    const onMove = (ev: PointerEvent) => {
      const [sx, sy] = toScene(ev.clientX, ev.clientY);
      const hit = findTargetAtPoint(sx, sy, arrow.id);
      let nextPt: [number, number] = [sx, sy];
      let hitSide: Side | null = null;
      if (hit) {
        const snapped = getNearestEdgeAnchor(hit, sx, sy);
        nextPt = snapped.point;
        hitSide = snapped.side;
        latestTargetId = hit.id;
        latestFixedPoint = snapped.fixedPoint;
        setSnapTarget({ el: hit, anchor: snapped.point });
      } else {
        latestTargetId = null;
        latestFixedPoint = null;
        setSnapTarget(null);
      }

      if (isFlexibleCurved) {
        const fromPt = end === "start" ? nextPt : workingPoints[0];
        const toPt = end === "end" ? nextPt : workingPoints[workingPoints.length - 1];
        const sSide = end === "start" ? hitSide : fixedStartSide;
        const eSide = end === "end" ? hitSide : fixedEndSide;
        workingPoints = computeMiroCurve(fromPt, toPt, sSide, eSide).samples;
      } else if (arrow.elbowed) {
        // Keep every segment strictly horizontal or vertical (never diagonal!)
        const n = workingPoints.length;
        if (n <= 2) {
          const fromPt = end === "start" ? nextPt : workingPoints[0];
          const toPt = end === "end" ? nextPt : workingPoints[n - 1];
          const midX = (fromPt[0] + toPt[0]) / 2;
          const midY = (fromPt[1] + toPt[1]) / 2;
          workingPoints =
            Math.abs(toPt[0] - fromPt[0]) >= Math.abs(toPt[1] - fromPt[1])
              ? [fromPt, [midX, fromPt[1]], [midX, toPt[1]], toPt]
              : [fromPt, [fromPt[0], midY], [toPt[0], midY], toPt];
        } else if (end === "start") {
          const prev0 = workingPoints[0];
          const prev1 = workingPoints[1];
          const wasHorizontal =
            Math.abs(prev1[0] - prev0[0]) >= Math.abs(prev1[1] - prev0[1]);
          workingPoints[0] = nextPt;
          workingPoints[1] = wasHorizontal
            ? [prev1[0], nextPt[1]]
            : [nextPt[0], prev1[1]];
        } else {
          const prevLast = workingPoints[n - 1];
          const prevAdj = workingPoints[n - 2];
          const wasHorizontal =
            Math.abs(prevLast[0] - prevAdj[0]) >= Math.abs(prevLast[1] - prevAdj[1]);
          workingPoints[n - 1] = nextPt;
          workingPoints[n - 2] = wasHorizontal
            ? [prevAdj[0], nextPt[1]]
            : [nextPt[0], prevAdj[1]];
        }
      } else {
        const targetIdx = end === "start" ? 0 : workingPoints.length - 1;
        workingPoints[targetIdx] = nextPt;
      }

      updateArrowPoints(arrow.id, workingPoints, Boolean(arrow.roundness), {
        end,
        targetId: latestTargetId,
        fixedPoint: latestFixedPoint,
      });
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      updateArrowPoints(
        arrow.id,
        workingPoints,
        Boolean(arrow.roundness),
        {
          end,
          targetId: latestTargetId,
          fixedPoint: latestFixedPoint,
        },
        true
      );
      setSnapTarget(null);
      window.requestAnimationFrame(() => onArrowEditActiveChange?.(false));
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleDragArrowPole = (
    e: React.PointerEvent<HTMLButtonElement>,
    arrow: SimpleEl,
    pointIndex: number,
    isMidpointInsert: boolean
  ) => {
    e.stopPropagation();
    e.preventDefault();

    // Double-clicking an existing bend pole removes it immediately (steps the curve back cleanly!)
    if (!isMidpointInsert && !arrow.elbowed && e.detail >= 2) {
      handleRemoveArrowPole(arrow, pointIndex);
      return;
    }

    onArrowEditActiveChange?.(true);
    const startClientX = e.clientX;
    const startClientY = e.clientY;
    const initialWorld: [number, number][] = (arrow.points || []).map(([px, py]) => [
      arrow.x + px,
      arrow.y + py,
    ]);
    const workingPoints = initialWorld.map((p): [number, number] => [p[0], p[1]]);

    // Orthogonal (90-degree Elbow) segment dragging: move segment strictly perpendicular!
    if (arrow.elbowed && isMidpointInsert) {
      const p1 = workingPoints[pointIndex];
      const p2 = workingPoints[pointIndex + 1];
      const isHorizontal = Math.abs(p2[0] - p1[0]) >= Math.abs(p2[1] - p1[1]);
      const isStartSeg = pointIndex === 0;
      const isEndSeg = pointIndex + 1 === workingPoints.length - 1;

      let segStartIdx = pointIndex;
      let segEndIdx = pointIndex + 1;
      let moved = false;

      const onMove = (ev: PointerEvent) => {
        if (!moved && Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) < 4) return;
        if (!moved) {
          moved = true;
          if (isStartSeg && isEndSeg) {
            const midX = (p1[0] + p2[0]) / 2;
            const midY = (p1[1] + p2[1]) / 2;
            if (isHorizontal) {
              workingPoints.splice(1, 0, [p1[0], midY], [p2[0], midY]);
            } else {
              workingPoints.splice(1, 0, [midX, p1[1]], [midX, p2[1]]);
            }
            segStartIdx = 1;
            segEndIdx = 2;
          } else if (isStartSeg) {
            const midX = (p1[0] + p2[0]) / 2;
            const midY = (p1[1] + p2[1]) / 2;
            if (isHorizontal) {
              workingPoints.splice(1, 0, [midX, p1[1]], [midX, p1[1]]);
            } else {
              workingPoints.splice(1, 0, [p1[0], midY], [p1[0], midY]);
            }
            segStartIdx = 2;
            segEndIdx = 3;
          } else if (isEndSeg) {
            const midX = (p1[0] + p2[0]) / 2;
            const midY = (p1[1] + p2[1]) / 2;
            if (isHorizontal) {
              workingPoints.splice(pointIndex + 1, 0, [midX, p2[1]], [midX, p2[1]]);
            } else {
              workingPoints.splice(pointIndex + 1, 0, [p2[0], midY], [p2[0], midY]);
            }
            segStartIdx = pointIndex;
            segEndIdx = pointIndex + 1;
          }
        }
        const [sx, sy] = toScene(ev.clientX, ev.clientY);
        if (isHorizontal) {
          workingPoints[segStartIdx] = [workingPoints[segStartIdx][0], sy];
          workingPoints[segEndIdx] = [workingPoints[segEndIdx][0], sy];
        } else {
          workingPoints[segStartIdx] = [sx, workingPoints[segStartIdx][1]];
          workingPoints[segEndIdx] = [sx, workingPoints[segEndIdx][1]];
        }
        updateArrowPoints(arrow.id, workingPoints, false);
      };

      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (moved) {
          updateArrowPoints(arrow.id, workingPoints, false, undefined, true);
        }
        window.requestAnimationFrame(() => onArrowEditActiveChange?.(false));
      };

      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      return;
    }

    let activeIdx = pointIndex;
    let moved = false;

    const onMove = (ev: PointerEvent) => {
      if (!moved && Math.hypot(ev.clientX - startClientX, ev.clientY - startClientY) < 4) return;
      if (!moved) {
        moved = true;
        if (isMidpointInsert) {
          const p1 = workingPoints[pointIndex];
          const p2 = workingPoints[pointIndex + 1];
          const mid: [number, number] = [(p1[0] + p2[0]) / 2, (p1[1] + p2[1]) / 2];
          workingPoints.splice(pointIndex + 1, 0, mid);
          activeIdx = pointIndex + 1;
        }
      }
      const [sx, sy] = toScene(ev.clientX, ev.clientY);
      workingPoints[activeIdx] = [sx, sy];
      updateArrowPoints(arrow.id, workingPoints, Boolean(arrow.roundness));
    };

    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      if (moved) {
        updateArrowPoints(arrow.id, workingPoints, Boolean(arrow.roundness), undefined, true);
      }
      window.requestAnimationFrame(() => onArrowEditActiveChange?.(false));
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleRemoveArrowPole = (arrow: SimpleEl, pointIndex: number) => {
    const pts = arrow.points || [];
    if (pts.length <= 2 || pointIndex <= 0 || pointIndex >= pts.length - 1) return;
    const worldPts: [number, number][] = pts
      .filter((_, i) => i !== pointIndex)
      .map(([px, py]) => [arrow.x + px, arrow.y + py]);
    updateArrowPoints(arrow.id, worldPts, Boolean(arrow.roundness), undefined, true);
  };

  const arrowColor = darkBg ? "#facc15" : "#4f46e5";

  const findTargetAtPoint = (
    sx: number,
    sy: number,
    excludeId: string
  ): SimpleEl | null => {
    for (let i = allElements.length - 1; i >= 0; i--) {
      const el = allElements[i];
      if (
        el.isDeleted ||
        el.id === excludeId ||
        el.type === "arrow" ||
        el.type === "line" ||
        el.type === "freedraw"
      ) {
        continue;
      }
      if (
        sx >= el.x - 10 &&
        sx <= el.x + el.width + 10 &&
        sy >= el.y - 10 &&
        sy <= el.y + el.height + 10
      ) {
        return el;
      }
    }
    return null;
  };

  const getNearestEdgeAnchor = (
    el: SimpleEl,
    cursorX: number,
    cursorY: number
  ): { point: [number, number]; fixedPoint: [number, number]; side: Side } => {
    // Snap to the closest point on the closest edge (not always the edge midpoint, which on
    // large elements can be hundreds of px from the cursor and made the arrow balloon).
    // Ratio is clamped away from corners so fixedPointToSide() stays unambiguous; near the
    // midpoint we snap exactly to it.
    const MID_SNAP = 14;
    const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
    const rx = clamp((cursorX - el.x) / Math.max(1, el.width), 0.15, 0.85);
    const ry = clamp((cursorY - el.y) / Math.max(1, el.height), 0.15, 0.85);
    const snapMid = (r: number, size: number) =>
      Math.abs((r - 0.5) * size) <= MID_SNAP ? 0.5 : r;
    const tx = snapMid(rx, el.width);
    const ty = snapMid(ry, el.height);
    const candidates: {
      point: [number, number];
      fixedPoint: [number, number];
      side: Side;
    }[] = [
      { point: [el.x + tx * el.width, el.y], fixedPoint: [tx, 0], side: "top" },
      {
        point: [el.x + el.width, el.y + ty * el.height],
        fixedPoint: [1, ty],
        side: "right",
      },
      {
        point: [el.x + tx * el.width, el.y + el.height],
        fixedPoint: [tx, 1],
        side: "bottom",
      },
      { point: [el.x, el.y + ty * el.height], fixedPoint: [0, ty], side: "left" },
    ];
    let best = candidates[0];
    let bestD = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(c.point[0] - cursorX, c.point[1] - cursorY);
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    return best;
  };

  const sideToFixedPoint = (side: Side): [number, number] => {
    switch (side) {
      case "top":
        return [0.5, 0];
      case "right":
        return [1, 0.5];
      case "bottom":
        return [0.5, 1];
      case "left":
        return [0, 0.5];
    }
  };

  const createArrowBetween = (
    from: [number, number],
    to: [number, number],
    sourceId: string,
    sourceSide: Side,
    targetId?: string | null,
    targetFixedPoint?: [number, number] | null,
    targetSide?: Side | null
  ) => {
    const bezier = computeMiroCurve(from, to, sourceSide, targetSide ?? null);
    const pts: [number, number][] = bezier.samples.map(([wx, wy]) => [
      wx - from[0],
      wy - from[1],
    ]);

    let minX = 0;
    let minY = 0;
    let maxX = 0;
    let maxY = 0;
    for (const [px, py] of pts) {
      if (px < minX) minX = px;
      if (py < minY) minY = py;
      if (px > maxX) maxX = px;
      if (py > maxY) maxY = py;
    }

    const arrowEls = convertToExcalidrawElements([
      {
        type: "arrow",
        x: from[0],
        y: from[1],
        width: Math.max(1, maxX - minX),
        height: Math.max(1, maxY - minY),
        points: pts,
        strokeColor: arrowColor,
        strokeWidth: 2,
        roughness: 0,
        roundness: { type: 2 },
      } as never,
    ]) as unknown as (SimpleEl & {
      startBinding?: unknown;
      endBinding?: unknown;
    })[];

    const newArrow = arrowEls[0];
    if (!newArrow) return;

    newArrow.startBinding = {
      elementId: sourceId,
      focus: 0,
      gap: 4,
      fixedPoint: sideToFixedPoint(sourceSide),
    };
    if (targetId) {
      newArrow.endBinding = {
        elementId: targetId,
        focus: 0,
        gap: 4,
        fixedPoint: targetFixedPoint ?? null,
      };
    }

    const existing = api.getSceneElements() as unknown as SimpleEl[];
    const updatedExisting = existing.map((el) => {
      if (el.id !== sourceId && el.id !== targetId) return el;
      const prevBound = Array.isArray(el.boundElements) ? el.boundElements : [];
      return {
        ...el,
        boundElements: [...prevBound, { id: newArrow.id, type: "arrow" }],
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });

    api.updateScene({
      elements: [...updatedExisting, newArrow] as never,
      appState: { selectedElementIds: { [newArrow.id]: true } },
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    return newArrow.id;
  };

  const handleDotPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    side: Side,
    anchorScene: [number, number],
    sourceId: string
  ) => {
    e.stopPropagation();
    e.preventDefault();
    startClientRef.current = [e.clientX, e.clientY];
    setQuickCreate(null);
    setDragState({
      fromScene: anchorScene,
      toScene: anchorScene,
      side,
      sourceId,
      hoveredTargetId: null,
    });

    const onMove = (ev: PointerEvent) => {
      const pt = toScene(ev.clientX, ev.clientY);
      const hit = findTargetAtPoint(pt[0], pt[1], sourceId);
      const snapped = hit ? getNearestEdgeAnchor(hit, pt[0], pt[1]) : null;
      if (hit && snapped) {
        setSnapTarget({ el: hit, anchor: snapped.point });
      } else {
        setSnapTarget(null);
      }
      setDragState((prev) =>
        prev
          ? {
              ...prev,
              toScene: snapped ? snapped.point : pt,
              hoveredTargetId: hit?.id || null,
            }
          : null
      );
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      setSnapTarget(null);

      const startClient = startClientRef.current || [ev.clientX, ev.clientY];
      const movedPx = Math.hypot(
        ev.clientX - startClient[0],
        ev.clientY - startClient[1]
      );
      const dropPt = toScene(ev.clientX, ev.clientY);

      if (movedPx >= 18) {
        const hit = findTargetAtPoint(dropPt[0], dropPt[1], sourceId);
        if (hit) {
          const snapped = getNearestEdgeAnchor(hit, dropPt[0], dropPt[1]);
          createArrowBetween(
            anchorScene,
            snapped.point,
            sourceId,
            side,
            hit.id,
            snapped.fixedPoint,
            snapped.side
          );
        } else {
          const arrowId = createArrowBetween(anchorScene, dropPt, sourceId, side, null, null, null);
          setQuickCreate({ endScene: dropPt, side, arrowId });
        }
      }

      setDragState(null);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const handleQuickSpawn = (
    kind: "clueCard" | "text" | "sticky" | "rectangle" | "ellipse" | "diamond"
  ) => {
    if (!quickCreate) return;
    const [ex, ey] = quickCreate.endScene;
    const side = quickCreate.side;
    const w = kind === "clueCard" ? 250 : kind === "sticky" ? 180 : kind === "text" ? 140 : 170;
    const h = kind === "clueCard" ? 132 : kind === "sticky" ? 180 : kind === "text" ? 36 : 90;

    let x = ex - w / 2;
    let y = ey - h / 2;
    if (side === "right") x = ex + 8;
    if (side === "left") x = ex - w - 8;
    if (side === "bottom") y = ey + 8;
    if (side === "top") y = ey - h - 8;

    let newEls: readonly unknown[];
    if (kind === "clueCard") {
      newEls = createInvestigationCardElements(x + w / 2, y + h / 2, {
        title: t.investigation.newCardTitle,
        category: "clue",
        status: "open",
      });
    } else {
      let skeleton: unknown;
      if (kind === "text") {
        skeleton = {
          type: "text",
          x,
          y,
          text: t.tools.text.name,
          fontSize: 20,
          strokeColor: darkBg ? "#f8fafc" : "#0f172a",
        };
      } else if (kind === "sticky") {
        skeleton = {
          type: "rectangle",
          x,
          y,
          width: w,
          height: h,
          backgroundColor: "#fef08a",
          strokeColor: "#ca8a04",
          fillStyle: "solid",
          roughness: 0,
          roundness: { type: 3 },
          label: { text: t.sticky.placeholder, fontSize: 16, strokeColor: "#0f172a" },
        };
      } else {
        skeleton = {
          type: kind,
          x,
          y,
          width: w,
          height: h,
          backgroundColor: darkBg ? "#1e293b" : "#ffffff",
          strokeColor: arrowColor,
          strokeWidth: 2,
          fillStyle: "solid",
          roughness: 0,
          ...(kind === "rectangle" ? { roundness: { type: 3 } } : {}),
          label: {
            text: t.sticky.placeholder,
            fontSize: 16,
            strokeColor: darkBg ? "#f8fafc" : "#0f172a",
          },
        };
      }
      newEls = convertToExcalidrawElements([skeleton as never]);
    }

    const firstId = (newEls[0] as { id?: string } | undefined)?.id;
    const oppositeSide: Side =
      side === "right" ? "left" : side === "left" ? "right" : side === "bottom" ? "top" : "bottom";
    const arrowId = quickCreate.arrowId;
    const existing = api.getSceneElements() as unknown as (SimpleEl & { endBinding?: unknown })[];

    const patchedExisting =
      arrowId && firstId
        ? existing.map((el) =>
            el.id === arrowId
              ? {
                  ...el,
                  endBinding: {
                    elementId: firstId,
                    focus: 0,
                    gap: 4,
                    fixedPoint: sideToFixedPoint(oppositeSide),
                  },
                  version: (el.version || 0) + 1,
                  versionNonce: Math.floor(Math.random() * 2_000_000_000),
                  updated: Date.now(),
                }
              : el
          )
        : existing;

    const patchedNew =
      arrowId && firstId
        ? newEls.map((el, idx) =>
            idx === 0
              ? {
                  ...(el as Record<string, unknown>),
                  boundElements: [
                    ...(((el as { boundElements?: readonly unknown[] }).boundElements) ?? []),
                    { id: arrowId, type: "arrow" },
                  ],
                }
              : el
          )
        : newEls;

    api.updateScene({
      elements: [...patchedExisting, ...patchedNew] as never,
      ...(firstId ? { appState: { selectedElementIds: { [firstId]: true } } } : {}),
      captureUpdate: CaptureUpdateAction.IMMEDIATELY,
    });
    setQuickCreate(null);
  };

  const dots: { side: Side; scene: [number, number]; screen: [number, number]; iconAngle: number }[] = [];
  if (selectedEl && !dragState) {
    const pad = 24 / viewport.zoom;
    // Extra clearance on local top so the top connector stays well clear of Excalidraw's rotation handle (~36-44px above top)
    const topPad = 62 / viewport.zoom;
    const minX = Math.min(selectedEl.x, selectedEl.x + selectedEl.width);
    const minY = Math.min(selectedEl.y, selectedEl.y + selectedEl.height);
    const w = Math.abs(selectedEl.width);
    const h = Math.abs(selectedEl.height);
    const cx = minX + w / 2;
    const cy = minY + h / 2;
    const angleDeg = ((selectedEl.angle ?? 0) * 180) / Math.PI;

    const anchors: { side: Side; anchor: [number, number]; dotPos: [number, number]; baseRot: number }[] = [
      {
        side: "top",
        anchor: [cx, minY],
        dotPos: [cx, minY - topPad],
        baseRot: -90,
      },
      {
        side: "right",
        anchor: [minX + w, cy],
        dotPos: [minX + w + pad, cy],
        baseRot: 0,
      },
      {
        side: "bottom",
        anchor: [cx, minY + h],
        dotPos: [cx, minY + h + pad],
        baseRot: 90,
      },
      {
        side: "left",
        anchor: [minX, cy],
        dotPos: [minX - pad, cy],
        baseRot: 180,
      },
    ];

    anchors.forEach((a) => {
      const rotAnchor = rotatePointAround(a.anchor[0], a.anchor[1], cx, cy, angleDeg);
      const rotDot = rotatePointAround(a.dotPos[0], a.dotPos[1], cx, cy, angleDeg);
      dots.push({
        side: a.side,
        scene: rotAnchor,
        screen: toScreen(rotDot[0], rotDot[1]),
        iconAngle: a.baseRot + angleDeg,
      });
    });
  }

  return (
    <>
      {lockedElements
        .filter((el) => el.id === hoveredLockedId)
        .map((el) => {
          const [bx, by] = toScreen(el.x + el.width, el.y);
          return (
            <button
              key={`lock-${el.id}`}
              type="button"
              className="kairo-lock-badge"
              style={{ left: bx, top: by }}
              onClick={(e) => {
                e.stopPropagation();
                setHoveredLockedId(null);
                handleUnlockElement(el.id);
              }}
              title={t.elementBar.clickToUnlock}
            >
              <Lock size={13} />
            </button>
          );
        })}

      {selectedEl &&
        dots.map((d) => {
          return (
            <button
              key={d.side}
              type="button"
              className="kairo-connector-dot"
              style={{ left: d.screen[0], top: d.screen[1] }}
              onPointerDown={(e) =>
                handleDotPointerDown(e, d.side, d.scene, selectedEl.id)
              }
              title={t.connectors.dragOrClick}
            >
              <svg
                width="9"
                height="9"
                viewBox="0 0 12 12"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
                style={{ transform: `rotate(${d.iconAngle}deg)` }}
              >
                <path d="M2.5 6h7" />
                <path d="M6.5 3l3 3-3 3" />
              </svg>
            </button>
          );
        })}

      {/* Progressive Curve Poles, Midpoints ON Curve & Snap Endpoints for Selected Arrow / Line */}
      {selectedArrow &&
        !dragState &&
        (() => {
          const pts = selectedArrow.points || [];
          const isCurved = Boolean(selectedArrow.roundness && !selectedArrow.elbowed);
          const nodes: React.ReactNode[] = [];

          // Start & End draggable snap handles (dragging onto an image/element highlights and binds it!)
          if (pts.length >= 2) {
            const [s0x, s0y] = toScreen(
              selectedArrow.x + pts[0][0],
              selectedArrow.y + pts[0][1]
            );
            const last = pts[pts.length - 1];
            const [s1x, s1y] = toScreen(
              selectedArrow.x + last[0],
              selectedArrow.y + last[1]
            );
            nodes.push(
              <button
                key="endpoint-start"
                type="button"
                className="kairo-arrow-endpoint"
                style={{ left: s0x, top: s0y }}
                onPointerDown={(e) =>
                  handleDragArrowEndpoint(e, selectedArrow, "start")
                }
                title={t.connectors.dragOrClick}
              />,
              <button
                key="endpoint-end"
                type="button"
                className="kairo-arrow-endpoint"
                style={{ left: s1x, top: s1y }}
                onPointerDown={(e) =>
                  handleDragArrowEndpoint(e, selectedArrow, "end")
                }
                title={t.connectors.dragOrClick}
              />
            );
          }

          for (let i = 0; i < pts.length; i++) {
            // Intermediate bend vertices (only for non-elbowed lines; double-click to remove)
            if (!selectedArrow.elbowed && i > 0 && i < pts.length - 1) {
              const [sx, sy] = toScreen(
                selectedArrow.x + pts[i][0],
                selectedArrow.y + pts[i][1]
              );
              nodes.push(
                <button
                  key={`pole-${i}`}
                  type="button"
                  className="kairo-arrow-pole"
                  style={{ left: sx, top: sy }}
                  onPointerDown={(e) =>
                    handleDragArrowPole(e, selectedArrow, i, false)
                  }
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    handleRemoveArrowPole(selectedArrow, i);
                  }}
                />
              );
            }
            // Midpoint pole placed ON the actual Catmull-Rom curve between i and i+1
            if (i < pts.length - 1) {
              const p0 = pts[Math.max(0, i - 1)];
              const p1 = pts[i];
              const p2 = pts[i + 1];
              const p3 = pts[Math.min(pts.length - 1, i + 2)];
              const localMx = isCurved
                ? (-p0[0] + 9 * p1[0] + 9 * p2[0] - p3[0]) / 16
                : (p1[0] + p2[0]) / 2;
              const localMy = isCurved
                ? (-p0[1] + 9 * p1[1] + 9 * p2[1] - p3[1]) / 16
                : (p1[1] + p2[1]) / 2;
              const [sx, sy] = toScreen(
                selectedArrow.x + localMx,
                selectedArrow.y + localMy
              );
              nodes.push(
                <button
                  key={`mid-${i}`}
                  type="button"
                  className="kairo-arrow-midpoint"
                  style={{ left: sx, top: sy }}
                  onPointerDown={(e) =>
                    handleDragArrowPole(e, selectedArrow, i, true)
                  }
                />
              );
            }
          }
          return nodes;
        })()}

      {/* Visual Snap Highlight when dragging an arrow endpoint onto an image / element */}
      {snapTarget && (() => {
        const [x1, y1] = toScreen(snapTarget.el.x, snapTarget.el.y);
        const [x2, y2] = toScreen(
          snapTarget.el.x + snapTarget.el.width,
          snapTarget.el.y + snapTarget.el.height
        );
        const [ax, ay] = toScreen(snapTarget.anchor[0], snapTarget.anchor[1]);
        return (
          <>
            <div
              className="kairo-snap-highlight"
              style={{
                left: x1,
                top: y1,
                width: Math.max(4, x2 - x1),
                height: Math.max(4, y2 - y1),
              }}
            />
            <div
              style={{
                position: "fixed",
                left: ax,
                top: ay,
                width: 12,
                height: 12,
                borderRadius: "50%",
                background: "#4f46e5",
                border: "2px solid #ffffff",
                transform: "translate(-50%, -50%)",
                pointerEvents: "none",
                zIndex: 34,
              }}
            />
          </>
        );
      })()}

      {dragState && (() => {
        const bez = computeMiroCurve(
          dragState.fromScene,
          dragState.toScene,
          dragState.side,
          snapTarget ? getNearestEdgeAnchor(snapTarget.el, dragState.toScene[0], dragState.toScene[1]).side : null
        );
        const [x1, y1] = toScreen(dragState.fromScene[0], dragState.fromScene[1]);
        const [c1x, c1y] = toScreen(bez.c1[0], bez.c1[1]);
        const [c2x, c2y] = toScreen(bez.c2[0], bez.c2[1]);
        const [x2, y2] = toScreen(dragState.toScene[0], dragState.toScene[1]);
        return (
          <svg
            style={{
              position: "fixed",
              inset: 0,
              width: "100%",
              height: "100%",
              pointerEvents: "none",
              zIndex: 32,
            }}
          >
            {(() => {
              // Mirror the final Excalidraw arrow: stroke 2 and head 25 are scene units,
              // so both scale with zoom (otherwise the preview looks tiny vs. the result).
              const z = viewport.zoom;
              const dx = x2 - c2x || x2 - x1;
              const dy = y2 - c2y || y2 - y1;
              const len = Math.hypot(dx, dy) || 1;
              const ang = Math.atan2(dy / len, dx / len);
              const head = 25 * z;
              const spread = (20 * Math.PI) / 180;
              const wing = (a: number): string =>
                `${x2 - head * Math.cos(a)},${y2 - head * Math.sin(a)}`;
              return (
                <>
                  <path
                    d={`M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`}
                    fill="none"
                    stroke={arrowColor}
                    strokeWidth={2 * z}
                    strokeLinecap="round"
                  />
                  <polyline
                    points={`${wing(ang - spread)} ${x2},${y2} ${wing(ang + spread)}`}
                    fill="none"
                    stroke={arrowColor}
                    strokeWidth={2 * z}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </>
              );
            })()}
            {dragState.hoveredTargetId && (
              <circle cx={x2} cy={y2} r={6} fill={arrowColor} />
            )}
          </svg>
        );
      })()}

      {quickCreate && (() => {
        const [qx, qy] = toScreen(quickCreate.endScene[0], quickCreate.endScene[1]);
        return (
          <div
            className="kairo-quick-create"
            style={{ left: qx, top: qy }}
            onMouseDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("clueCard")}
              title={t.connectors.addClueCard}
            >
              <FileSearch size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("text")}
              title={t.connectors.addText}
            >
              <Type size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("sticky")}
              title={t.connectors.addSticky}
            >
              <StickyNote size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("rectangle")}
              title={t.connectors.addRect}
            >
              <Square size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("ellipse")}
              title={t.connectors.addEllipse}
            >
              <Circle size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => handleQuickSpawn("diamond")}
              title={t.connectors.addDiamond}
            >
              <Diamond size={16} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              onClick={() => setQuickCreate(null)}
              title={t.connectors.onlyArrow}
            >
              <ArrowRight size={16} />
            </button>
          </div>
        );
      })()}
    </>
  );
};

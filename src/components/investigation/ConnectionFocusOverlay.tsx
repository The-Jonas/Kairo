import React, { useEffect, useMemo } from "react";
import { Maximize2, Network, X } from "lucide-react";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import type { TranslationDictionary } from "../../i18n/translations";
import {
  getConnectedSubgraph,
  getElementBox,
  getElementsBounds,
  type GraphEl,
} from "../../utils/connectionGraph";

interface ConnectionFocusOverlayProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  seedIds: string[];
  depth: 1 | "all";
  viewport: { scrollX: number; scrollY: number; zoom: number };
  sceneTick: number;
  onChangeDepth: (depth: 1 | "all") => void;
  onExit: () => void;
}

export const ConnectionFocusOverlay: React.FC<ConnectionFocusOverlayProps> = ({
  t,
  api,
  seedIds,
  depth,
  viewport,
  sceneTick,
  onChangeDepth,
  onExit,
}) => {
  void sceneTick;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const allElements = (api?.getSceneElements() ?? []) as unknown as GraphEl[];

  const subgraph = useMemo(
    () => getConnectedSubgraph(allElements, seedIds, depth === 1 ? 1 : Infinity),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allElements, seedIds.join(","), depth, sceneTick]
  );

  if (!api || seedIds.length === 0 || subgraph.nodeIds.size === 0) return null;

  const { scrollX, scrollY, zoom: z } = viewport;
  const toScreen = (sx: number, sy: number): [number, number] => [
    (sx + scrollX) * z,
    (sy + scrollY) * z,
  ];

  const nodes = allElements.filter((e) => !e.isDeleted && subgraph.nodeIds.has(e.id));
  const edges = allElements.filter((e) => !e.isDeleted && subgraph.edgeIds.has(e.id));
  const edgeLabels = allElements.filter(
    (e) => !e.isDeleted && e.type === "text" && e.containerId && subgraph.edgeIds.has(e.containerId)
  );

  const handleFitChain = () => {
    const bounds = getElementsBounds(allElements, subgraph.allIds);
    if (!bounds) return;
    const st = api.getAppState();
    const pad = 90;
    const bw = Math.max(120, bounds.maxX - bounds.minX);
    const bh = Math.max(120, bounds.maxY - bounds.minY);
    const nextZoom = Math.min(
      1.6,
      Math.max(0.15, Math.min((st.width - pad * 2) / bw, (st.height - pad * 2) / bh))
    );
    const cx = (bounds.minX + bounds.maxX) / 2;
    const cy = (bounds.minY + bounds.maxY) / 2;
    api.updateScene({
      appState: {
        zoom: { value: nextZoom as never },
        scrollX: st.width / 2 / nextZoom - cx,
        scrollY: st.height / 2 / nextZoom - cy,
      },
    });
  };

  const padPx = Math.max(8, 10 * z);

  return (
    <>
      <svg className="kairo-focus-svg" aria-hidden="true">
        <defs>
          <mask id="kairo-conn-focus-mask">
            <rect width="100%" height="100%" fill="white" />
            {nodes.map((node) => {
              const box = getElementBox(node);
              const [x1, y1] = toScreen(box.minX, box.minY);
              const [x2, y2] = toScreen(box.maxX, box.maxY);
              return (
                <rect
                  key={`m-${node.id}`}
                  x={x1 - padPx}
                  y={y1 - padPx}
                  width={Math.max(16, x2 - x1 + padPx * 2)}
                  height={Math.max(16, y2 - y1 + padPx * 2)}
                  rx={12}
                  fill="black"
                />
              );
            })}
            {edges.map((edge) => {
              const pts = edge.points ?? [[0, 0], [edge.width, edge.height]];
              const d = pts
                .map(([px, py], i) => {
                  const [sx, sy] = toScreen(edge.x + px, edge.y + py);
                  return `${i === 0 ? "M" : "L"}${sx},${sy}`;
                })
                .join(" ");
              return (
                <path
                  key={`me-${edge.id}`}
                  d={d}
                  fill="none"
                  stroke="black"
                  strokeWidth={Math.max(20, 26 * z)}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              );
            })}
            {edgeLabels.map((lbl) => {
              const [x1, y1] = toScreen(lbl.x, lbl.y);
              return (
                <rect
                  key={`ml-${lbl.id}`}
                  x={x1 - 8}
                  y={y1 - 6}
                  width={lbl.width * z + 16}
                  height={lbl.height * z + 12}
                  rx={8}
                  fill="black"
                />
              );
            })}
          </mask>
        </defs>

        {/* Dim everything outside the connected subgraph */}
        <rect
          width="100%"
          height="100%"
          fill="rgba(15, 23, 42, 0.56)"
          mask="url(#kairo-conn-focus-mask)"
        />

        {/* Subtle red-string highlight around connected edges and nodes */}
        {edges.map((edge) => {
          const pts = edge.points ?? [[0, 0], [edge.width, edge.height]];
          const d = pts
            .map(([px, py], i) => {
              const [sx, sy] = toScreen(edge.x + px, edge.y + py);
              return `${i === 0 ? "M" : "L"}${sx},${sy}`;
            })
            .join(" ");
          return (
            <path
              key={`he-${edge.id}`}
              d={d}
              fill="none"
              stroke="rgba(244, 63, 94, 0.55)"
              strokeWidth={Math.max(4, 6 * z)}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          );
        })}

        {nodes.map((node) => {
          const box = getElementBox(node);
          const [x1, y1] = toScreen(box.minX, box.minY);
          const [x2, y2] = toScreen(box.maxX, box.maxY);
          const isSeed = subgraph.seedNodeIds.has(node.id);
          return (
            <rect
              key={`hn-${node.id}`}
              x={x1 - padPx + 2}
              y={y1 - padPx + 2}
              width={Math.max(12, x2 - x1 + padPx * 2 - 4)}
              height={Math.max(12, y2 - y1 + padPx * 2 - 4)}
              rx={11}
              fill="none"
              stroke={isSeed ? "#f43f5e" : "rgba(244, 63, 94, 0.65)"}
              strokeWidth={isSeed ? 2.5 : 1.5}
              strokeDasharray={isSeed ? undefined : "6 4"}
            />
          );
        })}
      </svg>

      <div
        className="kairo-focus-banner"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <span className="kairo-focus-badge">
          <Network size={14} />
          {t.investigation.focusModeTitle}
        </span>
        <span className="kairo-focus-stats">
          {subgraph.nodeIds.size} {t.investigation.nodesCount} · {subgraph.edgeIds.size}{" "}
          {t.investigation.linksCount}
        </span>
        <div className="kairo-focus-toggle">
          <button
            type="button"
            className={depth === 1 ? "active" : ""}
            onClick={() => onChangeDepth(1)}
          >
            {t.investigation.depthDirect}
          </button>
          <button
            type="button"
            className={depth === "all" ? "active" : ""}
            onClick={() => onChangeDepth("all")}
          >
            {t.investigation.depthChain}
          </button>
        </div>
        <button
          type="button"
          className="kairo-focus-action"
          onClick={handleFitChain}
          title={t.investigation.fitChain}
        >
          <Maximize2 size={13} />
          {t.investigation.fitChain}
        </button>
        <button
          type="button"
          className="kairo-focus-close"
          onClick={onExit}
          title={t.investigation.exitFocus}
        >
          <X size={14} />
          {t.investigation.exitFocus}
        </button>
      </div>
    </>
  );
};

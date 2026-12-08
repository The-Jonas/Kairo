import React, { useEffect, useRef, useState } from "react";
import { FONT_FAMILY } from "@excalidraw/excalidraw";
import type { ExcalidrawImperativeAPI } from "@excalidraw/excalidraw/types";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Ban,
  Trash2,
} from "lucide-react";
import type { TranslationDictionary } from "../i18n/translations";

interface ElementToolbarProps {
  t: TranslationDictionary;
  api: ExcalidrawImperativeAPI | null;
  selectedIds: string[];
  toolbarAtTop: boolean;
  sceneTick: number;
}

type AnyElement = {
  id: string;
  type: string;
  isDeleted?: boolean;
  strokeColor?: string;
  backgroundColor?: string;
  fillStyle?: string;
  strokeWidth?: number;
  strokeStyle?: "solid" | "dashed" | "dotted";
  opacity?: number;
  fontSize?: number;
  fontFamily?: number;
  textAlign?: "left" | "center" | "right";
  containerId?: string | null;
  width: number;
  height: number;
  version: number;
  versionNonce: number;
  updated?: number;
};

const TEXT_AND_STROKE_COLORS = [
  "#0f172a",
  "#ffffff",
  "#475569",
  "#ef4444",
  "#f97316",
  "#eab308",
  "#22c55e",
  "#06b6d4",
  "#3b82f6",
  "#6366f1",
  "#a855f7",
  "#ec4899",
];

const FILL_COLORS = [
  "#ffffff",
  "#f1f5f9",
  "#fef08a",
  "#fed7aa",
  "#fecaca",
  "#fbcfe8",
  "#ddd6fe",
  "#bfdbfe",
  "#bbf7d0",
  "#1e293b",
];

export const ElementToolbar: React.FC<ElementToolbarProps> = ({
  t,
  api,
  selectedIds,
  toolbarAtTop,
  sceneTick,
}) => {
  const [openPopover, setOpenPopover] = useState<
    "textColor" | "strokeColor" | "fillColor" | "opacity" | null
  >(null);
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (barRef.current && !barRef.current.contains(e.target as Node)) {
        setOpenPopover(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  // Close popovers if selection changes
  useEffect(() => {
    setOpenPopover(null);
  }, [selectedIds.join(",")]);

  if (!api || selectedIds.length === 0) return null;

  // Read live elements (sceneTick ensures freshness after updates)
  void sceneTick;
  const allElements = api.getSceneElements() as unknown as AnyElement[];
  const selectedSet = new Set(selectedIds);
  const selectedElements = allElements.filter(
    (el) => !el.isDeleted && selectedSet.has(el.id)
  );

  if (selectedElements.length === 0) return null;

  const textElements = allElements.filter(
    (el) =>
      !el.isDeleted &&
      el.type === "text" &&
      (selectedSet.has(el.id) || (el.containerId && selectedSet.has(el.containerId)))
  );

  const shapeElements = selectedElements.filter((el) =>
    ["rectangle", "ellipse", "diamond", "arrow", "line", "freedraw"].includes(el.type)
  );

  const fillableElements = selectedElements.filter((el) =>
    ["rectangle", "ellipse", "diamond"].includes(el.type)
  );

  const primaryText = textElements[0];
  const primaryShape = shapeElements[0];
  const primaryFillable = fillableElements[0];
  const primaryAny = selectedElements[0];

  const updateTargetElements = (
    targetIds: Set<string>,
    updater: (el: AnyElement) => AnyElement,
    appStatePatch?: Record<string, unknown>
  ) => {
    const current = api.getSceneElements() as unknown as AnyElement[];
    const next = current.map((el) => {
      if (!targetIds.has(el.id)) return el;
      const updated = updater(el);
      return {
        ...updated,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });
    api.updateScene({
      elements: next as never,
      ...(appStatePatch ? { appState: appStatePatch as never } : {}),
    });
  };

  const textIdSet = new Set(textElements.map((e) => e.id));
  const shapeIdSet = new Set(shapeElements.map((e) => e.id));
  const fillableIdSet = new Set(fillableElements.map((e) => e.id));

  const fontOptions = [
    { value: FONT_FAMILY.Nunito, label: t.elementBar.fonts.sans },
    { value: FONT_FAMILY.Excalifont, label: t.elementBar.fonts.hand },
    { value: FONT_FAMILY["Lilita One"], label: t.elementBar.fonts.bold },
    { value: FONT_FAMILY["Comic Shanns"], label: t.elementBar.fonts.mono },
    { value: FONT_FAMILY.Helvetica, label: t.elementBar.fonts.classic },
  ];

  const handleFontFamily = (family: number) => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, fontFamily: family }),
      { currentItemFontFamily: family }
    );
  };

  const handleFontSize = (nextSize: number) => {
    const clamped = Math.max(10, Math.min(120, nextSize));
    updateTargetElements(
      textIdSet,
      (el) => {
        const prevSize = el.fontSize || 20;
        const ratio = clamped / prevSize;
        if (!el.containerId) {
          return {
            ...el,
            fontSize: clamped,
            width: Math.max(20, el.width * ratio),
            height: Math.max(16, el.height * ratio),
          };
        }
        return { ...el, fontSize: clamped };
      },
      { currentItemFontSize: clamped }
    );
  };

  const handleTextColor = (color: string) => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, strokeColor: color }),
      { currentItemStrokeColor: color }
    );
  };

  const handleTextAlign = (align: "left" | "center" | "right") => {
    updateTargetElements(
      textIdSet,
      (el) => ({ ...el, textAlign: align }),
      { currentItemTextAlign: align }
    );
  };

  const handleStrokeColor = (color: string) => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeColor: color }),
      { currentItemStrokeColor: color }
    );
  };

  const handleStrokeWidth = (width: number) => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeWidth: width }),
      { currentItemStrokeWidth: width }
    );
  };

  const handleStrokeStyle = (style: "solid" | "dashed" | "dotted") => {
    updateTargetElements(
      shapeIdSet,
      (el) => ({ ...el, strokeStyle: style }),
      { currentItemStrokeStyle: style }
    );
  };

  const handleFillColor = (color: string) => {
    updateTargetElements(
      fillableIdSet,
      (el) => ({
        ...el,
        backgroundColor: color,
        fillStyle: color === "transparent" ? el.fillStyle || "solid" : "solid",
      }),
      { currentItemBackgroundColor: color }
    );
  };

  const handleOpacity = (opacity: number) => {
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(
      allTargets,
      (el) => ({ ...el, opacity }),
      { currentItemOpacity: opacity }
    );
  };

  const handleDelete = () => {
    const allTargets = new Set([...selectedSet, ...textIdSet]);
    updateTargetElements(allTargets, (el) => ({ ...el, isDeleted: true }), {
      selectedElementIds: {},
    });
  };

  const handleLayerOrder = (direction: "back" | "backward" | "forward" | "front") => {
    const current = api.getSceneElements() as unknown as (AnyElement & { index?: unknown })[];
    const groupSet = new Set([...selectedSet, ...textIdSet]);
    const moving = current.filter((el) => groupSet.has(el.id));
    if (moving.length === 0) return;

    let reordered: (AnyElement & { index?: unknown })[];

    if (direction === "back") {
      const rest = current.filter((el) => !groupSet.has(el.id));
      reordered = [...moving, ...rest];
    } else if (direction === "front") {
      const rest = current.filter((el) => !groupSet.has(el.id));
      reordered = [...rest, ...moving];
    } else if (direction === "backward") {
      const firstIdx = current.findIndex((el) => groupSet.has(el.id));
      if (firstIdx <= 0) return;
      // Find the closest non-deleted element before firstIdx
      let targetIdx = firstIdx - 1;
      while (targetIdx > 0 && current[targetIdx].isDeleted) {
        targetIdx--;
      }
      // If that element is bound text, also step before its container
      const prevEl = current[targetIdx];
      if (prevEl?.containerId) {
        const containerIdx = current.findIndex((el) => el.id === prevEl.containerId);
        if (containerIdx >= 0 && containerIdx < targetIdx) {
          targetIdx = containerIdx;
        }
      }
      const rest = current.filter((el) => !groupSet.has(el.id));
      const anchorId = current[targetIdx].id;
      const insertAt = rest.findIndex((el) => el.id === anchorId);
      if (insertAt < 0) return;
      reordered = [...rest.slice(0, insertAt), ...moving, ...rest.slice(insertAt)];
    } else {
      // forward
      let lastIdx = -1;
      for (let i = current.length - 1; i >= 0; i--) {
        if (groupSet.has(current[i].id)) {
          lastIdx = i;
          break;
        }
      }
      if (lastIdx < 0 || lastIdx >= current.length - 1) return;
      let targetIdx = lastIdx + 1;
      while (targetIdx < current.length - 1 && current[targetIdx].isDeleted) {
        targetIdx++;
      }
      // If that element has bound text right after it, step past the bound text too
      const nextEl = current[targetIdx];
      for (let i = targetIdx + 1; i < current.length; i++) {
        if (current[i].containerId === nextEl.id) {
          targetIdx = i;
        }
      }
      const rest = current.filter((el) => !groupSet.has(el.id));
      const anchorId = current[targetIdx].id;
      const insertAfter = rest.findIndex((el) => el.id === anchorId);
      if (insertAfter < 0) return;
      reordered = [
        ...rest.slice(0, insertAfter + 1),
        ...moving,
        ...rest.slice(insertAfter + 1),
      ];
    }

    const finalized = reordered.map((el) => {
      const { index: _ignored, ...withoutIndex } = el;
      void _ignored;
      return {
        ...withoutIndex,
        version: (el.version || 0) + 1,
        versionNonce: Math.floor(Math.random() * 2_000_000_000),
        updated: Date.now(),
      };
    });

    api.updateScene({ elements: finalized as never });
  };

  return (
    <div
      ref={barRef}
      className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""}`}
      onMouseDown={(e) => e.stopPropagation()}
    >
      {/* Text Controls */}
      {primaryText && (
        <>
          <select
            className="kairo-et-select"
            value={primaryText.fontFamily || FONT_FAMILY.Excalifont}
            onChange={(e) => handleFontFamily(Number(e.target.value))}
            title={t.elementBar.font}
          >
            {fontOptions.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <div className="kairo-et-stepper" title={t.elementBar.fontSize}>
            <button
              type="button"
              onClick={() => handleFontSize((primaryText.fontSize || 20) - 4)}
            >
              −
            </button>
            <span>{Math.round(primaryText.fontSize || 20)}</span>
            <button
              type="button"
              onClick={() => handleFontSize((primaryText.fontSize || 20) + 4)}
            >
              +
            </button>
          </div>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-color-trigger"
              onClick={() =>
                setOpenPopover(openPopover === "textColor" ? null : "textColor")
              }
              title={t.elementBar.textColor}
            >
              <span
                className="kairo-et-color-dot"
                style={{ background: primaryText.strokeColor || "#0f172a" }}
              />
              <span>A</span>
            </button>
            {openPopover === "textColor" && (
              <div className="kairo-et-popover">
                <div className="kairo-submenu-title">{t.elementBar.textColor}</div>
                <div className="kairo-swatch-row" style={{ padding: 2 }}>
                  {TEXT_AND_STROKE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`kairo-swatch ${primaryText.strokeColor === color ? "selected" : ""}`}
                      style={{ background: color }}
                      onClick={() => handleTextColor(color)}
                    />
                  ))}
                  <input
                    type="color"
                    value={
                      primaryText.strokeColor?.startsWith("#")
                        ? primaryText.strokeColor
                        : "#0f172a"
                    }
                    onChange={(e) => handleTextColor(e.target.value)}
                    style={{
                      width: 24,
                      height: 24,
                      border: "none",
                      padding: 0,
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`kairo-et-btn ${primaryText.textAlign === "left" ? "active" : ""}`}
            onClick={() => handleTextAlign("left")}
            title={t.elementBar.alignLeft}
          >
            <AlignLeft size={15} />
          </button>
          <button
            type="button"
            className={`kairo-et-btn ${primaryText.textAlign === "center" ? "active" : ""}`}
            onClick={() => handleTextAlign("center")}
            title={t.elementBar.alignCenter}
          >
            <AlignCenter size={15} />
          </button>
          <button
            type="button"
            className={`kairo-et-btn ${primaryText.textAlign === "right" ? "active" : ""}`}
            onClick={() => handleTextAlign("right")}
            title={t.elementBar.alignRight}
          >
            <AlignRight size={15} />
          </button>
        </>
      )}

      {/* Shape / Stroke Controls */}
      {primaryShape && (
        <>
          {primaryText && <div className="kairo-et-sep" />}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-color-trigger"
              onClick={() =>
                setOpenPopover(openPopover === "strokeColor" ? null : "strokeColor")
              }
              title={t.elementBar.strokeColor}
            >
              <span
                className="kairo-et-color-dot"
                style={{ background: primaryShape.strokeColor || "#0f172a" }}
              />
            </button>
            {openPopover === "strokeColor" && (
              <div className="kairo-et-popover">
                <div className="kairo-submenu-title">{t.elementBar.strokeColor}</div>
                <div className="kairo-swatch-row" style={{ padding: 2 }}>
                  {TEXT_AND_STROKE_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`kairo-swatch ${primaryShape.strokeColor === color ? "selected" : ""}`}
                      style={{ background: color }}
                      onClick={() => handleStrokeColor(color)}
                    />
                  ))}
                  <input
                    type="color"
                    value={
                      primaryShape.strokeColor?.startsWith("#")
                        ? primaryShape.strokeColor
                        : "#0f172a"
                    }
                    onChange={(e) => handleStrokeColor(e.target.value)}
                    style={{
                      width: 24,
                      height: 24,
                      border: "none",
                      padding: 0,
                      background: "transparent",
                      cursor: "pointer",
                    }}
                  />
                </div>
              </div>
            )}
          </div>

          {primaryFillable && (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className="kairo-et-color-trigger"
                onClick={() =>
                  setOpenPopover(openPopover === "fillColor" ? null : "fillColor")
                }
                title={t.elementBar.fillColor}
              >
                {primaryFillable.backgroundColor === "transparent" ? (
                  <Ban size={14} />
                ) : (
                  <span
                    className="kairo-et-color-dot"
                    style={{
                      background: primaryFillable.backgroundColor || "#ffffff",
                      borderRadius: 4,
                    }}
                  />
                )}
              </button>
              {openPopover === "fillColor" && (
                <div className="kairo-et-popover">
                  <div className="kairo-submenu-title">{t.elementBar.fillColor}</div>
                  <div className="kairo-swatch-row" style={{ padding: 2 }}>
                    <button
                      type="button"
                      className={`kairo-swatch ${primaryFillable.backgroundColor === "transparent" ? "selected" : ""}`}
                      style={{
                        background: "#ffffff",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                      onClick={() => handleFillColor("transparent")}
                      title={t.elementBar.transparent}
                    >
                      <Ban size={12} color="#64748b" />
                    </button>
                    {FILL_COLORS.map((color) => (
                      <button
                        key={color}
                        type="button"
                        className={`kairo-swatch ${primaryFillable.backgroundColor === color ? "selected" : ""}`}
                        style={{ background: color }}
                        onClick={() => handleFillColor(color)}
                      />
                    ))}
                    <input
                      type="color"
                      value={
                        primaryFillable.backgroundColor?.startsWith("#")
                          ? primaryFillable.backgroundColor
                          : "#ffffff"
                      }
                      onChange={(e) => handleFillColor(e.target.value)}
                      style={{
                        width: 24,
                        height: 24,
                        border: "none",
                        padding: 0,
                        background: "transparent",
                        cursor: "pointer",
                      }}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {[1, 2, 4].map((w) => (
            <button
              key={w}
              type="button"
              className={`kairo-et-btn ${primaryShape.strokeWidth === w ? "active" : ""}`}
              onClick={() => handleStrokeWidth(w)}
              title={`${t.elementBar.strokeWidth}: ${w}px`}
            >
              {w}px
            </button>
          ))}

          {(["solid", "dashed", "dotted"] as const).map((st) => (
            <button
              key={st}
              type="button"
              className={`kairo-et-btn ${primaryShape.strokeStyle === st ? "active" : ""}`}
              onClick={() => handleStrokeStyle(st)}
              title={t.elementBar[st]}
            >
              {st === "solid" ? "—" : st === "dashed" ? "- -" : "···"}
            </button>
          ))}
        </>
      )}

      <div className="kairo-et-sep" />

      {/* Opacity */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          className="kairo-et-btn"
          onClick={() => setOpenPopover(openPopover === "opacity" ? null : "opacity")}
          title={t.elementBar.opacity}
        >
          {primaryAny.opacity ?? 100}%
        </button>
        {openPopover === "opacity" && (
          <div className="kairo-et-popover" style={{ minWidth: 180 }}>
            <div className="kairo-submenu-title">
              {t.elementBar.opacity}: {primaryAny.opacity ?? 100}%
            </div>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={primaryAny.opacity ?? 100}
              onChange={(e) => handleOpacity(Number(e.target.value))}
              style={{ width: "100%" }}
            />
          </div>
        )}
      </div>

      <div className="kairo-et-sep" />

      {/* Layers (z-order) */}
      <button
        type="button"
        className="kairo-et-btn"
        onClick={() => handleLayerOrder("back")}
        title={t.elementBar.sendToBack}
      >
        <ArrowDownToLine size={15} />
      </button>
      <button
        type="button"
        className="kairo-et-btn"
        onClick={() => handleLayerOrder("backward")}
        title={t.elementBar.sendBackward}
      >
        <ArrowDown size={15} />
      </button>
      <button
        type="button"
        className="kairo-et-btn"
        onClick={() => handleLayerOrder("forward")}
        title={t.elementBar.bringForward}
      >
        <ArrowUp size={15} />
      </button>
      <button
        type="button"
        className="kairo-et-btn"
        onClick={() => handleLayerOrder("front")}
        title={t.elementBar.bringToFront}
      >
        <ArrowUpToLine size={15} />
      </button>

      <div className="kairo-et-sep" />

      {/* Delete */}
      <button
        type="button"
        className="kairo-et-btn danger"
        onClick={handleDelete}
        title={t.elementBar.delete}
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
};

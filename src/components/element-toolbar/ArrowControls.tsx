import React from "react";
import {
  Check,
  Crosshair,
  RefreshCw,
  Type,
} from "lucide-react";
import { ArrowheadIcon, StrokeStyleIcon, TEXT_AND_STROKE_COLORS, isLightHex } from "./shared";
import { hasEnterMode, type AEl } from "../../utils/arrowAnchors";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const ArrowControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    openPopover,
    setOpenPopover,
    primaryText,
    primaryFillable,
    primaryArrow,
    primaryAny,
    isArrowOnly,
    arrowheadOptions,
    handleSetArrowhead,
    handleSwapArrowheads,
    handleLineCurveType,
    handleAddArrowLabel,
    handleToggleEnterImage,
    handleStrokeColor,
    handleStrokeWidth,
    handleStrokeStyle,
    handleOpacity,
  } = ctx;
  return (
    <>
      {/* Arrow Controls (Miro-style: Start / Swap / End | Type & Style / Color | Add Text) */}
      {primaryArrow && (
        <>
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-head-btn ${openPopover === "arrowStart" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "arrowStart" ? null : "arrowStart")
              }
              title={t.elementBar.arrowStart}
            >
              {(primaryArrow.startArrowhead ?? null) === null ? (
                <span className="kairo-et-none-label">
                  {t.elementBar.arrowheadNone}
                </span>
              ) : (
                <ArrowheadIcon
                  value={primaryArrow.startArrowhead ?? null}
                  side="start"
                />
              )}
            </button>
            {openPopover === "arrowStart" && (
              <div className="kairo-et-popover kairo-et-arrow-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.arrowStart}</div>
                <div className="kairo-et-arrow-grid">
                  {arrowheadOptions.map((opt) => {
                    const current = primaryArrow.startArrowhead ?? null;
                    const isSelected =
                      current === opt.value ||
                      (opt.value === "circle" && current === "dot");
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`kairo-et-arrow-cell ${isSelected ? "active" : ""}`}
                        onClick={() => handleSetArrowhead("start", opt.value)}
                        title={opt.label}
                      >
                        {opt.value === null ? (
                          <span className="kairo-et-arrow-none-text">{opt.label}</span>
                        ) : (
                          <ArrowheadIcon value={opt.value} side="start" size="lg" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleSwapArrowheads}
            title={t.elementBar.swapEnds}
          >
            <RefreshCw size={15} />
          </button>

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-head-btn ${openPopover === "arrowEnd" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "arrowEnd" ? null : "arrowEnd")
              }
              title={t.elementBar.arrowEnd}
            >
              {(primaryArrow.endArrowhead ?? null) === null ? (
                <span className="kairo-et-none-label">
                  {t.elementBar.arrowheadNone}
                </span>
              ) : (
                <ArrowheadIcon
                  value={primaryArrow.endArrowhead ?? null}
                  side="end"
                />
              )}
            </button>
            {openPopover === "arrowEnd" && (
              <div className="kairo-et-popover kairo-et-arrow-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.arrowEnd}</div>
                <div className="kairo-et-arrow-grid">
                  {arrowheadOptions.map((opt) => {
                    const current = primaryArrow.endArrowhead ?? null;
                    const isSelected =
                      current === opt.value ||
                      (opt.value === "circle" && current === "dot");
                    return (
                      <button
                        key={String(opt.value)}
                        type="button"
                        className={`kairo-et-arrow-cell ${isSelected ? "active" : ""}`}
                        onClick={() => handleSetArrowhead("end", opt.value)}
                        title={opt.label}
                      >
                        {opt.value === null ? (
                          <span className="kairo-et-arrow-none-text">{opt.label}</span>
                        ) : (
                          <ArrowheadIcon value={opt.value} side="end" size="lg" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {/* Line Type, Thickness & Stroke Style Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn kairo-et-btn-stacked ${openPopover === "lineType" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lineType" ? null : "lineType")
              }
              title={t.elementBar.lineType}
            >
              <svg width="18" height="14" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                {primaryArrow.elbowed ? (
                  <path d="M4 14h7V4h9" />
                ) : primaryArrow.roundness ? (
                  <path d="M3 10c3-7 6-7 9 0s6 7 9 0" />
                ) : (
                  <path d="M4 15 20 3" />
                )}
              </svg>
              <span className="kairo-et-micro-label">{t.elementBar.typeShort}</span>
            </button>

            {openPopover === "lineType" && (
              <div className="kairo-et-popover kairo-et-type-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.lineType}</div>
                <div className="kairo-segmented" style={{ padding: "0 0 14px", gap: 6 }}>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${!primaryArrow.roundness && !primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("straight")}
                    title={t.elementBar.straight}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M4 14 22 4" />
                    </svg>
                    <span>{t.elementBar.straight}</span>
                  </button>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("elbow")}
                    title={t.elementBar.elbow}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 14h9V4h9" />
                    </svg>
                    <span>{t.elementBar.elbow.replace(/\s*\(.*?\)\s*/, "")}</span>
                  </button>
                  <button
                    type="button"
                    className={`kairo-seg-btn kairo-et-seg-labeled ${primaryArrow.roundness && !primaryArrow.elbowed ? "active" : ""}`}
                    onClick={() => handleLineCurveType("curved")}
                    title={t.elementBar.curved}
                  >
                    <svg width="26" height="18" viewBox="0 0 26 18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
                      <path d="M3 10c3.5-8 6.5-8 10 0s6.5 8 10 0" />
                    </svg>
                    <span>{t.elementBar.curved}</span>
                  </button>
                </div>

                <div className="kairo-et-popover-row" style={{ marginBottom: 8 }}>
                  <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                    {t.elementBar.strokeWidth}
                  </span>
                  <span className="kairo-et-popover-badge">
                    {primaryArrow.strokeWidth || 2}px
                  </span>
                </div>
                <input
                  type="range"
                  className="kairo-et-range"
                  min={1}
                  max={12}
                  step={1}
                  value={primaryArrow.strokeWidth || 2}
                  onChange={(e) => handleStrokeWidth(Number(e.target.value))}
                  style={{ width: "100%", marginBottom: 14 }}
                />

                <div className="kairo-et-popover-heading">{t.elementBar.strokeStyle}</div>
                <div className="kairo-segmented" style={{ padding: 0, gap: 6 }}>
                  {(["solid", "dashed", "dotted"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`kairo-seg-btn kairo-et-seg-labeled ${(primaryArrow.strokeStyle || "solid") === st ? "active" : ""}`}
                      onClick={() => handleStrokeStyle(st)}
                      title={t.elementBar[st]}
                    >
                      <StrokeStyleIcon styleType={st} />
                      <span>{t.elementBar[st]}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Arrow Color & Opacity Swatch (Miro-style circular dot + 5-col palette card) */}
          {isArrowOnly && (
            <div style={{ position: "relative" }}>
              <button
                type="button"
                className={`kairo-et-swatch-btn ${openPopover === "strokeColor" ? "active" : ""}`}
                onClick={() =>
                  setOpenPopover(openPopover === "strokeColor" ? null : "strokeColor")
                }
                title={t.elementBar.lineColor}
              >
                <span
                  className="kairo-et-swatch-dot"
                  style={{ background: primaryArrow.strokeColor || "#0f172a" }}
                />
              </button>
              {openPopover === "strokeColor" && (
                <div className="kairo-et-popover kairo-et-color-popover">
                  <div className="kairo-et-popover-heading">
                    {t.elementBar.defaultColors}
                  </div>
                  <div className="kairo-et-color-grid">
                    {TEXT_AND_STROKE_COLORS.map((color) => {
                      const selected =
                        (primaryArrow.strokeColor || "").toLowerCase() ===
                        color.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                          style={{ background: color }}
                          onClick={() => handleStrokeColor(color)}
                          title={color}
                        >
                          {selected && (
                            <Check
                              size={16}
                              strokeWidth={2.7}
                              color={isLightHex(color) ? "#0f172a" : "#ffffff"}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  <div className="kairo-divider" style={{ margin: "12px 0" }} />

                  <div className="kairo-et-custom-color-row">
                    <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                      {t.elementBar.customColor}
                    </span>
                    <label className="kairo-et-custom-color-pill">
                      <span
                        className="kairo-et-custom-color-preview"
                        style={{ background: primaryArrow.strokeColor || "#0f172a" }}
                      />
                      <span>
                        {(primaryArrow.strokeColor || "#0f172a").toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={
                          primaryArrow.strokeColor?.startsWith("#")
                            ? primaryArrow.strokeColor
                            : "#0f172a"
                        }
                        onChange={(e) => handleStrokeColor(e.target.value)}
                      />
                    </label>
                  </div>

                  <div className="kairo-divider" style={{ margin: "12px 0" }} />

                  <div className="kairo-et-popover-row" style={{ marginBottom: 6 }}>
                    <span className="kairo-et-popover-heading" style={{ margin: 0 }}>
                      {t.elementBar.opacity}
                    </span>
                    <span className="kairo-et-popover-badge">
                      {primaryAny.opacity ?? 100}%
                    </span>
                  </div>
                  <input
                    type="range"
                    className="kairo-et-range"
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
          )}

          <div className="kairo-et-sep" />

          <button
            type="button"
            className={`kairo-et-btn ${hasEnterMode(primaryArrow as unknown as AEl) ? "active" : ""}`}
            onClick={handleToggleEnterImage}
            title={t.elementBar.enterImage}
          >
            <Crosshair size={15} />
          </button>

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleAddArrowLabel}
            title={t.elementBar.addArrowText}
          >
            <Type size={15} />
            <span style={{ fontSize: 10, fontWeight: 700, marginLeft: 1, marginTop: 4 }}>+</span>
          </button>

          {(primaryFillable || primaryText) && <div className="kairo-et-sep" />}
        </>
      )}
    </>
  );
};

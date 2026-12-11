import React from "react";
import {
  Ban,
  Check,
} from "lucide-react";
import { FILL_COLORS, TEXT_AND_STROKE_COLORS, isLightHex } from "./shared";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const ShapeStrokeControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    openPopover,
    setOpenPopover,
    primaryText,
    primaryShape,
    primaryFillable,
    isArrowOnly,
    handleStrokeColor,
    handleStrokeWidth,
    handleStrokeStyle,
    handleFillColor,
  } = ctx;
  return (
    <>
      {/* Shape / Stroke Controls (skipped for arrow-only since color/thickness/style live in arrow popovers) */}
      {primaryShape && !isArrowOnly && (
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
              <div className="kairo-et-popover kairo-et-color-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.strokeColor}</div>
                <div className="kairo-et-color-grid">
                  {TEXT_AND_STROKE_COLORS.map((color) => {
                    const selected =
                      (primaryShape.strokeColor || "").toLowerCase() ===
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
                      style={{ background: primaryShape.strokeColor || "#0f172a" }}
                    />
                    <span>{(primaryShape.strokeColor || "#0f172a").toUpperCase()}</span>
                    <input
                      type="color"
                      value={
                        primaryShape.strokeColor?.startsWith("#")
                          ? primaryShape.strokeColor
                          : "#0f172a"
                      }
                      onChange={(e) => handleStrokeColor(e.target.value)}
                    />
                  </label>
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
                <div className="kairo-et-popover kairo-et-color-popover">
                  <div className="kairo-et-popover-heading">{t.elementBar.fillColor}</div>
                  <div className="kairo-et-color-grid">
                    <button
                      type="button"
                      className={`kairo-et-color-circle ${primaryFillable.backgroundColor === "transparent" ? "selected" : ""}`}
                      style={{ background: "var(--kairo-surface)" }}
                      onClick={() => handleFillColor("transparent")}
                      title={t.elementBar.transparent}
                    >
                      <Ban size={16} color="var(--kairo-text-muted)" />
                    </button>
                    {FILL_COLORS.map((color) => {
                      const selected =
                        (primaryFillable.backgroundColor || "").toLowerCase() ===
                        color.toLowerCase();
                      return (
                        <button
                          key={color}
                          type="button"
                          className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                          style={{ background: color }}
                          onClick={() => handleFillColor(color)}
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
                        style={{
                          background:
                            primaryFillable.backgroundColor === "transparent"
                              ? "#ffffff"
                              : primaryFillable.backgroundColor || "#ffffff",
                        }}
                      />
                      <span>
                        {primaryFillable.backgroundColor === "transparent"
                          ? "—"
                          : (primaryFillable.backgroundColor || "#ffffff").toUpperCase()}
                      </span>
                      <input
                        type="color"
                        value={
                          primaryFillable.backgroundColor?.startsWith("#")
                            ? primaryFillable.backgroundColor
                            : "#ffffff"
                        }
                        onChange={(e) => handleFillColor(e.target.value)}
                      />
                    </label>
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
    </>
  );
};

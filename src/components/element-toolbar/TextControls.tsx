import React from "react";
import { FONT_FAMILY } from "@excalidraw/excalidraw";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Ban,
  Bold,
  CaseSensitive,
  Check,
  CheckSquare,
  ChevronDown,
  Highlighter,
  Link2,
  List,
  ListOrdered,
  MoveVertical,
  Square,
} from "lucide-react";
import { FILL_COLORS, TEXT_AND_STROKE_COLORS, isLightHex } from "./shared";
import { MIRO_FONT_SIZES } from "../RichTextLayer";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const TextControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    openPopover,
    setOpenPopover,
    primaryText,
    primaryFillable,
    primaryArrow,
    primaryAny,
    fontOptions,
    handleFontFamily,
    handleFontSize,
    handleToggleBold,
    handleApplyListStyle,
    handleLineHeight,
    handleToggleUppercase,
    applyBoxStyleToText,
    handleEditLink,
    handleTextColor,
    handleTextAlign,
  } = ctx;
  return (
    <>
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

          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-size-trigger ${openPopover === "textFontSize" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "textFontSize" ? null : "textFontSize")
              }
              title={t.elementBar.fontSize}
            >
              <span>{Math.round(primaryText.fontSize || 20)}</span>
              <ChevronDown size={13} />
            </button>
            {openPopover === "textFontSize" && (
              <div className="kairo-et-popover kairo-font-size-menu">
                <input
                  type="number"
                  min={8}
                  max={288}
                  className="kairo-font-size-input"
                  value={Math.round(primaryText.fontSize || 20)}
                  onChange={(e) => {
                    const n = Number(e.target.value);
                    if (Number.isFinite(n) && n >= 8 && n <= 288) {
                      handleFontSize(n);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") setOpenPopover(null);
                  }}
                />
                <div className="kairo-font-size-list">
                  {MIRO_FONT_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`kairo-font-size-opt ${Math.round(primaryText.fontSize || 20) === sz ? "active" : ""}`}
                      onClick={() => {
                        handleFontSize(sz);
                        setOpenPopover(null);
                      }}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`kairo-et-btn ${primaryText.fontFamily === FONT_FAMILY["Lilita One"] ? "active" : ""}`}
            onClick={handleToggleBold}
            title={t.elementBar.bold}
          >
            <Bold size={15} />
          </button>

          <button
            type="button"
            className="kairo-et-btn"
            onClick={handleToggleUppercase}
            title={t.elementBar.toggleUppercase}
          >
            <CaseSensitive size={16} />
          </button>

          {/* Expandable Alignment Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textAlign" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "textAlign" ? null : "textAlign")
              }
              title={t.elementBar.alignment}
            >
              {primaryText.textAlign === "center" ? (
                <AlignCenter size={15} />
              ) : primaryText.textAlign === "right" ? (
                <AlignRight size={15} />
              ) : (
                <AlignLeft size={15} />
              )}
            </button>
            {openPopover === "textAlign" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className={`kairo-et-btn ${(!primaryText.textAlign || primaryText.textAlign === "left") ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("left");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignLeft}
                >
                  <AlignLeft size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${primaryText.textAlign === "center" ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("center");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignCenter}
                >
                  <AlignCenter size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${primaryText.textAlign === "right" ? "active" : ""}`}
                  onClick={() => {
                    handleTextAlign("right");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.alignRight}
                >
                  <AlignRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Expandable Lists Popover (Bullets / Numbered / Checklist / None) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textLists" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "textLists" ? null : "textLists")
              }
              title={t.elementBar.listMenu}
            >
              <List size={15} />
            </button>
            {openPopover === "textLists" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("bullet")}
                  title={t.elementBar.bulletList}
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("numbered")}
                  title={t.elementBar.numberedList}
                >
                  <ListOrdered size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("check")}
                  title={t.elementBar.checkList}
                >
                  <CheckSquare size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => handleApplyListStyle("none")}
                  title={t.elementBar.noList}
                >
                  <Ban size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Line Height Popover */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "textLineHeight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(
                  openPopover === "textLineHeight" ? null : "textLineHeight"
                )
              }
              title={t.elementBar.lineHeight}
            >
              <MoveVertical size={15} />
            </button>
            {openPopover === "textLineHeight" && (
              <div className="kairo-et-popover" style={{ minWidth: 140 }}>
                <div className="kairo-submenu-title">{t.elementBar.lineHeight}</div>
                <div className="kairo-submenu-list">
                  {[1.0, 1.15, 1.25, 1.5, 2.0].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      className={`kairo-submenu-item ${Math.abs((primaryText.lineHeight || 1.25) - lh) < 0.03 ? "active" : ""}`}
                      onClick={() => handleLineHeight(lh)}
                    >
                      <span>{lh.toFixed(lh === 1 || lh === 2 ? 1 : 2)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            className={`kairo-et-btn ${primaryAny.link ? "active" : ""}`}
            onClick={handleEditLink}
            title={t.elementBar.addLink}
          >
            <Link2 size={15} />
          </button>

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
              <div className="kairo-et-popover kairo-et-color-popover">
                <div className="kairo-et-popover-heading">{t.elementBar.textColor}</div>
                <div className="kairo-et-color-grid">
                  {TEXT_AND_STROKE_COLORS.map((color) => {
                    const selected =
                      (primaryText.strokeColor || "").toLowerCase() ===
                      color.toLowerCase();
                    return (
                      <button
                        key={color}
                        type="button"
                        className={`kairo-et-color-circle ${selected ? "selected" : ""}`}
                        style={{ background: color }}
                        onClick={() => handleTextColor(color)}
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
                      style={{ background: primaryText.strokeColor || "#0f172a" }}
                    />
                    <span>{(primaryText.strokeColor || "#0f172a").toUpperCase()}</span>
                    <input
                      type="color"
                      value={
                        primaryText.strokeColor?.startsWith("#")
                          ? primaryText.strokeColor
                          : "#0f172a"
                      }
                      onChange={(e) => handleTextColor(e.target.value)}
                    />
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Standalone Text Highlight / Background & Border (auto-wraps text in a clean box) */}
          {!primaryFillable && !primaryArrow && (
            <>
              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className={`kairo-et-btn ${openPopover === "textHighlight" ? "active" : ""}`}
                  onClick={() =>
                    setOpenPopover(
                      openPopover === "textHighlight" ? null : "textHighlight"
                    )
                  }
                  title={t.elementBar.textHighlight}
                >
                  <Highlighter size={15} />
                </button>
                {openPopover === "textHighlight" && (
                  <div className="kairo-et-popover kairo-et-color-popover">
                    <div className="kairo-et-popover-heading">
                      {t.elementBar.textHighlight}
                    </div>
                    <div className="kairo-et-color-grid">
                      <button
                        type="button"
                        className="kairo-et-color-circle"
                        style={{ background: "#ffffff" }}
                        onClick={() => {
                          applyBoxStyleToText({ backgroundColor: "transparent" });
                          setOpenPopover(null);
                        }}
                        title={t.elementBar.transparent}
                      >
                        <Ban size={14} color="#64748b" />
                      </button>
                      {FILL_COLORS.map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="kairo-et-color-circle"
                          style={{ background: color }}
                          onClick={() => {
                            applyBoxStyleToText({ backgroundColor: color });
                            setOpenPopover(null);
                          }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div style={{ position: "relative" }}>
                <button
                  type="button"
                  className={`kairo-et-btn ${openPopover === "textBorder" ? "active" : ""}`}
                  onClick={() =>
                    setOpenPopover(
                      openPopover === "textBorder" ? null : "textBorder"
                    )
                  }
                  title={t.elementBar.textBorder}
                >
                  <Square size={15} />
                </button>
                {openPopover === "textBorder" && (
                  <div className="kairo-et-popover kairo-et-color-popover">
                    <div className="kairo-et-popover-heading">
                      {t.elementBar.textBorder}
                    </div>
                    <div className="kairo-et-color-grid">
                      <button
                        type="button"
                        className="kairo-et-color-circle"
                        style={{ background: "#ffffff" }}
                        onClick={() => {
                          applyBoxStyleToText({ strokeColor: "transparent" });
                          setOpenPopover(null);
                        }}
                        title={t.elementBar.transparent}
                      >
                        <Ban size={14} color="#64748b" />
                      </button>
                      {TEXT_AND_STROKE_COLORS.slice(0, 14).map((color) => (
                        <button
                          key={color}
                          type="button"
                          className="kairo-et-color-circle"
                          style={{ background: color }}
                          onClick={() => {
                            applyBoxStyleToText({ strokeColor: color, strokeWidth: 2 });
                            setOpenPopover(null);
                          }}
                          title={color}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </>
      )}
    </>
  );
};

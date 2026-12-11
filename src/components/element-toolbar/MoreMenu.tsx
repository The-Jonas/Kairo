import React from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  Copy,
  Group,
  Lock,
  MoreVertical,
  Trash2,
  Ungroup,
  Unlock,
} from "lucide-react";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const MoreMenu: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    openPopover,
    setOpenPopover,
    primaryAny,
    handleOpacity,
    handleDelete,
    isLocked,
    canGroup,
    isGrouped,
    handleToggleLock,
    handleDuplicate,
    handleGroup,
    handleUngroup,
    handleLayerOrder,
  } = ctx;
  return (
    <>
      {/* Group / ungroup shortcut: one click, no need to open the menu */}
      {canGroup && (
        <button type="button" className="kairo-et-btn kairo-et-group-btn" onClick={handleGroup} title={`${t.elementBar.group} (Ctrl+G)`}>
          <Group size={15} /> {t.elementBar.group}
        </button>
      )}
      {isGrouped && (
        <button type="button" className="kairo-et-btn kairo-et-group-btn active" onClick={handleUngroup} title={`${t.elementBar.ungroup} (Ctrl+Shift+G)`}>
          <Ungroup size={15} /> {t.elementBar.ungroup}
        </button>
      )}

      {/* Lock */}
      <button
        type="button"
        className={`kairo-et-btn ${isLocked ? "active" : ""}`}
        onClick={handleToggleLock}
        title={isLocked ? t.elementBar.unlock : t.elementBar.lock}
      >
        {isLocked ? <Lock size={15} /> : <Unlock size={15} />}
      </button>

      {/* More Options Menu (Miro-style: Opacity, Layers, Duplicate, Group, Delete) */}
      <div style={{ position: "relative" }}>
        <button
          type="button"
          className={`kairo-et-btn ${openPopover === "more" ? "active" : ""}`}
          onClick={() => setOpenPopover(openPopover === "more" ? null : "more")}
          title={t.elementBar.moreOptions}
        >
          <MoreVertical size={15} />
        </button>

        {openPopover === "more" && (
          <div
            className="kairo-et-popover align-right kairo-et-more-popover"
          >
            {/* Opacity */}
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
              style={{ width: "100%", marginBottom: 4 }}
            />

            <div className="kairo-divider" />

            {/* Layers (z-order) */}
            <div className="kairo-submenu-title" style={{ marginBottom: 6 }}>
              {t.elementBar.layers}
            </div>
            <div className="kairo-et-more-layers">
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
            </div>

            <div className="kairo-divider" />

            {/* Actions */}
            <div className="kairo-submenu-list">
              <button
                type="button"
                className="kairo-submenu-item"
                onClick={() => {
                  handleDuplicate();
                  setOpenPopover(null);
                }}
              >
                <Copy size={14} />
                <span>{t.elementBar.duplicate.replace(/\s*\(.*?\)\s*/, "")}</span>
                <span className="kairo-submenu-kbd">Ctrl+D</span>
              </button>

              {canGroup && (
                <button
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => {
                    handleGroup();
                    setOpenPopover(null);
                  }}
                >
                  <Group size={14} />
                  <span>{t.elementBar.group}</span>
                </button>
              )}

              {isGrouped && (
                <button
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => {
                    handleUngroup();
                    setOpenPopover(null);
                  }}
                >
                  <Ungroup size={14} />
                  <span>{t.elementBar.ungroup}</span>
                </button>
              )}

              <div className="kairo-divider" style={{ margin: "4px 2px" }} />

              <button
                type="button"
                className="kairo-submenu-item danger"
                onClick={() => {
                  handleDelete();
                  setOpenPopover(null);
                }}
              >
                <Trash2 size={14} />
                <span>{t.elementBar.delete}</span>
                <span className="kairo-submenu-kbd">Del</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

import React from "react";
import {
  Circle,
  Diamond,
  Square,
} from "lucide-react";
import type { ToolbarCtx } from "./buildToolbarCtx";

export const ConvertShapeControls: React.FC<{ ctx: ToolbarCtx }> = ({ ctx }) => {
  const {
    t,
    openPopover,
    setOpenPopover,
    primaryFillable,
    handleConvertShape,
  } = ctx;
  return (
    <>
      {/* Switch Shape (Convert to Rectangle / Ellipse / Diamond) */}
      {primaryFillable && (
        <>
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "convert" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "convert" ? null : "convert")
              }
              title={t.elementBar.convertTo}
            >
              {primaryFillable.type === "ellipse" ? (
                <Circle size={15} />
              ) : primaryFillable.type === "diamond" ? (
                <Diamond size={15} />
              ) : (
                <Square size={15} />
              )}
            </button>
            {openPopover === "convert" && (
              <div className="kairo-et-popover" style={{ minWidth: 165 }}>
                <div className="kairo-submenu-title">{t.elementBar.convertTo}</div>
                <div className="kairo-submenu-list">
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "rectangle" ? "active" : ""}`}
                    onClick={() => handleConvertShape("rectangle")}
                  >
                    <Square size={15} /> {t.shapes.rectangle}
                  </button>
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "ellipse" ? "active" : ""}`}
                    onClick={() => handleConvertShape("ellipse")}
                  >
                    <Circle size={15} /> {t.shapes.ellipse}
                  </button>
                  <button
                    type="button"
                    className={`kairo-submenu-item ${primaryFillable.type === "diamond" ? "active" : ""}`}
                    onClick={() => handleConvertShape("diamond")}
                  >
                    <Diamond size={15} /> {t.shapes.diamond}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="kairo-et-sep" />
        </>
      )}
    </>
  );
};

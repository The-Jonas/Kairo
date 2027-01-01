import React, { useState } from "react";
import {
  ArrowDown,
  ArrowDownToLine,
  ArrowUp,
  ArrowUpToLine,
  ChevronDown,
  ChevronUp,
  Copy,
  Layers,
  Lock,
  Trash2,
  Unlock,
} from "lucide-react";
import type { TranslationDictionary } from "../i18n/translations";

export type LayerDirection = "back" | "backward" | "forward" | "front";

interface QuickInspectorProps {
  t: TranslationDictionary;
  hasSelection: boolean;
  selectionLabel: string;
  opacity: number;
  isLocked?: boolean;
  canLock?: boolean;
  layerBadge?: string;
  onOpacityChange: (value: number) => void;
  onLayerOrder: (direction: LayerDirection) => void;
  onDuplicate: () => void;
  onToggleLock?: () => void;
  onDelete: () => void;
}

export const QuickInspector: React.FC<QuickInspectorProps> = ({
  t,
  hasSelection,
  selectionLabel,
  opacity,
  isLocked = false,
  canLock = false,
  layerBadge,
  onOpacityChange,
  onLayerOrder,
  onDuplicate,
  onToggleLock,
  onDelete,
}) => {
  const [collapsed, setCollapsed] = useState(false);

  if (!hasSelection) return null;

  return (
    <aside
      className={`kairo-quick-inspector ${collapsed ? "collapsed" : ""} ${!hasSelection ? "idle" : ""}`}
      onMouseDown={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div className="kairo-qi-header">
        <div className="kairo-qi-title">
          <Layers size={14} />
          <span>{hasSelection ? selectionLabel : t.inspector.title}</span>
        </div>
        <button
          type="button"
          className="kairo-icon-btn"
          style={{ width: 24, height: 24 }}
          onClick={() => setCollapsed((v) => !v)}
          title={collapsed ? t.inspector.expand : t.inspector.collapse}
        >
          {collapsed ? <ChevronDown size={14} /> : <ChevronUp size={14} />}
        </button>
      </div>

      {!collapsed && (
        <div className="kairo-qi-body">
          {/* Opacity */}
          <div className="kairo-qi-row">
            <span className="kairo-qi-label">{t.elementBar.opacity}</span>
            <span className="kairo-et-popover-badge">{Math.round(opacity)}%</span>
          </div>
          <input
            type="range"
            className="kairo-et-range"
            min={10}
            max={100}
            step={5}
            disabled={!hasSelection}
            value={Math.round(opacity)}
            onChange={(e) => onOpacityChange(Number(e.target.value))}
            style={{ width: "100%" }}
          />

          <div className="kairo-divider" style={{ margin: "6px 0" }} />

          {/* Layers (z-order) */}
          <div className="kairo-qi-row" style={{ marginBottom: 4 }}>
            <span className="kairo-qi-label">{t.elementBar.layers}</span>
            {layerBadge && <span className="kairo-qi-layer-pill">{layerBadge}</span>}
          </div>
          <div className="kairo-et-more-layers">
            <button
              type="button"
              className="kairo-et-btn"
              disabled={!hasSelection}
              onClick={() => onLayerOrder("back")}
              title={t.elementBar.sendToBack}
            >
              <ArrowDownToLine size={15} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              disabled={!hasSelection}
              onClick={() => onLayerOrder("backward")}
              title={t.elementBar.sendBackward}
            >
              <ArrowDown size={15} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              disabled={!hasSelection}
              onClick={() => onLayerOrder("forward")}
              title={t.elementBar.bringForward}
            >
              <ArrowUp size={15} />
            </button>
            <button
              type="button"
              className="kairo-et-btn"
              disabled={!hasSelection}
              onClick={() => onLayerOrder("front")}
              title={t.elementBar.bringToFront}
            >
              <ArrowUpToLine size={15} />
            </button>
          </div>

          <div className="kairo-divider" style={{ margin: "6px 0" }} />

          {/* Quick Actions */}
          <div className="kairo-qi-actions">
            <button
              type="button"
              className="kairo-qi-action-btn"
              disabled={!hasSelection}
              onClick={onDuplicate}
              title={t.elementBar.duplicate}
            >
              <Copy size={14} />
              <span>{t.elementBar.duplicate.replace(/\s*\(.*?\)\s*/, "")}</span>
            </button>
            {canLock && onToggleLock && (
              <button
                type="button"
                className={`kairo-qi-action-btn icon-only ${isLocked ? "active" : ""}`}
                disabled={!hasSelection}
                onClick={onToggleLock}
                title={isLocked ? t.elementBar.unlock : t.elementBar.lock}
              >
                {isLocked ? <Lock size={14} /> : <Unlock size={14} />}
              </button>
            )}
            <button
              type="button"
              className="kairo-qi-action-btn danger icon-only"
              disabled={!hasSelection}
              onClick={onDelete}
              title={t.elementBar.delete}
            >
              <Trash2 size={14} />
            </button>
          </div>

          {!hasSelection && (
            <div className="kairo-qi-hint">{t.inspector.selectHint}</div>
          )}
        </div>
      )}
    </aside>
  );
};

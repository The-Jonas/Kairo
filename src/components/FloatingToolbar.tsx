import React, { useEffect, useRef } from "react";
import {
  MousePointer2,
  LayoutGrid,
  LayoutTemplate,
  StickyNote,
  Type,
  Shapes,
  PenTool,
  Frame,
  Smile,
  MessageSquare,
  Undo2,
  Redo2,
  Square,
  Circle,
  Diamond,
  ArrowUpRight,
  Minus,
  Pencil,
  Pen,
  Highlighter,
  Eraser,
  Brush,
  Columns3,
  Table2,
  GitCommitHorizontal,
  Grid2x2,
  Smartphone,
  FileText,
  Presentation,
  Workflow,
  Monitor,
  File,
  Maximize2,
} from "lucide-react";
import type {
  DrawPreset,
  KairoTool,
  ShapeSubtool,
  ToolbarPosition,
} from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";
import type { BlockType } from "../utils/excalidrawBuilders";

export interface FramePresetOption {
  id: "free" | "desktop169" | "slide43" | "mobile" | "a4";
  width?: number;
  height?: number;
}

interface FloatingToolbarProps {
  t: TranslationDictionary;
  position: ToolbarPosition;
  activeTool: KairoTool;
  openSubmenu: KairoTool | null;
  showToolDescriptions: boolean;
  activeShape: ShapeSubtool;
  drawPreset: DrawPreset;
  drawColor: string;
  drawStrokeWidth: number;
  onSelectTool: (tool: KairoTool) => void;
  onCloseSubmenu: () => void;
  onInsertBlock: (block: BlockType) => void;
  onInsertSticky: (color: string) => void;
  onSelectShape: (shape: ShapeSubtool) => void;
  onSelectDrawPreset: (preset: DrawPreset) => void;
  onChangeDrawColor: (color: string) => void;
  onChangeDrawStrokeWidth: (width: number) => void;
  onSelectFramePreset: (preset: FramePresetOption) => void;
  onInsertSticker: (emoji: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}

const STICKY_COLORS = [
  "#fef08a",
  "#fed7aa",
  "#fecaca",
  "#fbcfe8",
  "#ddd6fe",
  "#bfdbfe",
  "#bbf7d0",
  "#e2e8f0",
];

const DRAW_COLORS = [
  "#0f172a",
  "#475569",
  "#dc2626",
  "#ea580c",
  "#eab308",
  "#16a34a",
  "#2563eb",
  "#7c3aed",
  "#db2777",
];

const STICKERS = [
  "🚀", "🔥", "💡", "✅", "⭐",
  "🎯", "📌", "❤️", "👍", "👏",
  "🎉", "⚡", "🧠", "🛠️", "📊",
  "💬", "👀", "⚠️", "🏆", "✨",
];

export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  t,
  position,
  activeTool,
  openSubmenu,
  showToolDescriptions,
  activeShape,
  drawPreset,
  drawColor,
  drawStrokeWidth,
  onSelectTool,
  onCloseSubmenu,
  onInsertBlock,
  onInsertSticky,
  onSelectShape,
  onSelectDrawPreset,
  onChangeDrawColor,
  onChangeDrawStrokeWidth,
  onSelectFramePreset,
  onInsertSticker,
  onUndo,
  onRedo,
}) => {
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        onCloseSubmenu();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [onCloseSubmenu]);

  const tools: { id: KairoTool; icon: React.ReactNode; shortcut: string }[] = [
    { id: "select", icon: <MousePointer2 size={19} />, shortcut: "V" },
    { id: "insert", icon: <LayoutGrid size={19} />, shortcut: "B" },
    { id: "templates", icon: <LayoutTemplate size={19} />, shortcut: "G" },
    { id: "sticky", icon: <StickyNote size={19} />, shortcut: "N" },
    { id: "text", icon: <Type size={19} />, shortcut: "T" },
    { id: "shapes", icon: <Shapes size={19} />, shortcut: "S" },
    { id: "draw", icon: <PenTool size={19} />, shortcut: "P" },
    { id: "frame", icon: <Frame size={19} />, shortcut: "F" },
    { id: "stickers", icon: <Smile size={19} />, shortcut: "K" },
    { id: "comment", icon: <MessageSquare size={19} />, shortcut: "C" },
  ];

  const insertBlockItems: {
    type: BlockType;
    icon: React.ReactNode;
    name: string;
    desc: string;
  }[] = [
    { type: "diagram", icon: <Workflow size={16} />, ...t.insertBlocks.diagram },
    { type: "table", icon: <Table2 size={16} />, ...t.insertBlocks.table },
    { type: "timeline", icon: <GitCommitHorizontal size={16} />, ...t.insertBlocks.timeline },
    { type: "kanban", icon: <Columns3 size={16} />, ...t.insertBlocks.kanban },
    { type: "matrix", icon: <Grid2x2 size={16} />, ...t.insertBlocks.matrix },
    { type: "prototype", icon: <Smartphone size={16} />, ...t.insertBlocks.prototype },
    { type: "document", icon: <FileText size={16} />, ...t.insertBlocks.document },
    { type: "slides", icon: <Presentation size={16} />, ...t.insertBlocks.slides },
  ];

  const shapeItems: {
    id: ShapeSubtool;
    label: string;
    icon: React.ReactNode;
    shortcut: string;
  }[] = [
    { id: "rectangle", label: t.shapes.rectangle, icon: <Square size={16} />, shortcut: "R" },
    { id: "ellipse", label: t.shapes.ellipse, icon: <Circle size={16} />, shortcut: "O" },
    { id: "diamond", label: t.shapes.diamond, icon: <Diamond size={16} />, shortcut: "D" },
    { id: "arrow", label: t.shapes.arrow, icon: <ArrowUpRight size={16} />, shortcut: "A" },
    { id: "line", label: t.shapes.line, icon: <Minus size={16} />, shortcut: "L" },
  ];

  const drawItems: {
    id: DrawPreset;
    label: string;
    icon: React.ReactNode;
    shortcut?: string;
  }[] = [
    { id: "pencil", label: t.draw.pencil, icon: <Pencil size={16} /> },
    { id: "pen", label: t.draw.pen, icon: <Pen size={16} />, shortcut: "P" },
    { id: "crayon", label: t.draw.crayon, icon: <Brush size={16} /> },
    { id: "highlighter", label: t.draw.highlighter, icon: <Highlighter size={16} /> },
    { id: "eraser", label: t.draw.eraser, icon: <Eraser size={16} />, shortcut: "E" },
  ];

  const frameItems: { option: FramePresetOption; label: string; icon: React.ReactNode }[] = [
    { option: { id: "free" }, label: t.frames.freeFrame, icon: <Maximize2 size={16} /> },
    {
      option: { id: "desktop169", width: 1280, height: 720 },
      label: t.frames.desktop169,
      icon: <Monitor size={16} />,
    },
    {
      option: { id: "slide43", width: 960, height: 720 },
      label: t.frames.slide43,
      icon: <Presentation size={16} />,
    },
    {
      option: { id: "mobile", width: 390, height: 844 },
      label: t.frames.mobile,
      icon: <Smartphone size={16} />,
    },
    {
      option: { id: "a4", width: 794, height: 1123 },
      label: t.frames.a4,
      icon: <File size={16} />,
    },
  ];

  const renderTooltip = (title: string, desc: string) => (
    <span className="kairo-tooltip" role="tooltip">
      <div className="kairo-tooltip-title">{title}</div>
      {showToolDescriptions && <div className="kairo-tooltip-desc">{desc}</div>}
    </span>
  );

  return (
    <div ref={dockRef} className={`kairo-toolbar-dock pos-${position}`}>
      <div className="kairo-toolbar-card" style={{ position: "relative" }}>
        {tools.map((tool) => {
          const meta = t.tools[tool.id];
          const isActive = activeTool === tool.id || openSubmenu === tool.id;
          return (
            <button
              key={tool.id}
              type="button"
              className={`kairo-tool-btn ${isActive ? "active" : ""}`}
              onClick={() => onSelectTool(tool.id)}
              aria-label={meta.name}
            >
              {tool.icon}
              <span className="kairo-tool-shortcut">{tool.shortcut}</span>
              {renderTooltip(`${meta.name} (${tool.shortcut})`, meta.desc)}
            </button>
          );
        })}

        {openSubmenu === "insert" && (
          <div className="kairo-submenu" style={{ minWidth: 260 }}>
            <div className="kairo-submenu-title">{t.insertBlocks.title}</div>
            <div className="kairo-submenu-list">
              {insertBlockItems.map((item) => (
                <button
                  key={item.type}
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => onInsertBlock(item.type)}
                >
                  {item.icon}
                  <span>
                    {item.name}
                    <span className="kairo-submenu-item-sub">{item.desc}</span>
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {openSubmenu === "sticky" && (
          <div className="kairo-submenu" style={{ minWidth: 220 }}>
            <div className="kairo-submenu-title">{t.sticky.title}</div>
            <div className="kairo-swatch-row" style={{ padding: "4px 4px 2px" }}>
              {STICKY_COLORS.map((color) => (
                <button
                  key={color}
                  type="button"
                  className="kairo-swatch"
                  style={{ background: color, width: 30, height: 30, borderRadius: 8 }}
                  onClick={() => onInsertSticky(color)}
                  title={color}
                />
              ))}
            </div>
          </div>
        )}

        {openSubmenu === "shapes" && (
          <div className="kairo-submenu">
            <div className="kairo-submenu-title">{t.tools.shapes.name}</div>
            <div className="kairo-submenu-list">
              {shapeItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`kairo-submenu-item ${activeShape === item.id && activeTool === "shapes" ? "active" : ""}`}
                  onClick={() => onSelectShape(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  <span className="kairo-submenu-kbd">{item.shortcut}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {openSubmenu === "draw" && (
          <div className="kairo-submenu" style={{ minWidth: 240 }}>
            <div className="kairo-submenu-title">{t.tools.draw.name}</div>
            <div className="kairo-submenu-list">
              {drawItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={`kairo-submenu-item ${drawPreset === item.id ? "active" : ""}`}
                  onClick={() => onSelectDrawPreset(item.id)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                  {item.shortcut && (
                    <span className="kairo-submenu-kbd">{item.shortcut}</span>
                  )}
                </button>
              ))}
            </div>

            {drawPreset !== "eraser" && (
              <>
                <div className="kairo-divider" />
                <div className="kairo-submenu-title">{t.draw.strokeWidth}</div>
                <div className="kairo-segmented cols-4" style={{ padding: "0 2px 8px" }}>
                  {[1, 2, 4, 8].map((w) => (
                    <button
                      key={w}
                      type="button"
                      className={`kairo-seg-btn ${drawStrokeWidth === w ? "active" : ""}`}
                      onClick={() => onChangeDrawStrokeWidth(w)}
                    >
                      {w}px
                    </button>
                  ))}
                </div>

                <div className="kairo-submenu-title">{t.draw.color}</div>
                <div className="kairo-swatch-row" style={{ padding: "2px 2px 4px" }}>
                  {DRAW_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className={`kairo-swatch ${drawColor === color ? "selected" : ""}`}
                      style={{ background: color }}
                      onClick={() => onChangeDrawColor(color)}
                      title={color}
                    />
                  ))}
                  <input
                    type="color"
                    value={drawColor}
                    onChange={(e) => onChangeDrawColor(e.target.value)}
                    style={{
                      width: 24,
                      height: 24,
                      border: "none",
                      padding: 0,
                      background: "transparent",
                      cursor: "pointer",
                    }}
                    title={t.draw.color}
                  />
                </div>
              </>
            )}
          </div>
        )}

        {openSubmenu === "frame" && (
          <div className="kairo-submenu" style={{ minWidth: 250 }}>
            <div className="kairo-submenu-title">{t.frames.title}</div>
            <div className="kairo-submenu-list">
              {frameItems.map((item) => (
                <button
                  key={item.option.id}
                  type="button"
                  className="kairo-submenu-item"
                  onClick={() => onSelectFramePreset(item.option)}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {openSubmenu === "stickers" && (
          <div className="kairo-submenu" style={{ minWidth: 230 }}>
            <div className="kairo-submenu-title">{t.stickers.title}</div>
            <div className="kairo-sticker-grid">
              {STICKERS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  className="kairo-sticker-btn"
                  onClick={() => onInsertSticker(emoji)}
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Undo / Redo card beside or below the toolbar */}
      <div className="kairo-toolbar-card">
        <button
          type="button"
          className="kairo-tool-btn"
          onClick={onUndo}
          aria-label={t.tools.undo.name}
        >
          <Undo2 size={18} />
          {renderTooltip(t.tools.undo.name, t.tools.undo.desc)}
        </button>
        <button
          type="button"
          className="kairo-tool-btn"
          onClick={onRedo}
          aria-label={t.tools.redo.name}
        >
          <Redo2 size={18} />
          {renderTooltip(t.tools.redo.name, t.tools.redo.desc)}
        </button>
      </div>
    </div>
  );
};

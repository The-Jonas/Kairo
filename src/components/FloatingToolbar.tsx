import { NOTE_COLORS } from "./notes/noteModel";
import React, { useEffect, useRef, useState } from "react";
import { StickerPanel } from "./StickerPanel";
import type { Sticker } from "../data/stickers";
import {
  MousePointer2,
  Hand,
  LayoutGrid,
  LayoutTemplate,
  StickyNote,
  Type,
  Shapes,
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
  Highlighter,
  Eraser,
  PenOff,
  Lasso,
  Check,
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
  AppWindow,
  GitBranch,
  Network,
  MessageCircleHeart,
  FileSearch,
  Grid3X3,
} from "lucide-react";
import type {
  DrawPreset,
  DrawSlot,
  DrawSlotKind,
  DrawSlotsConfig,
  KairoTool,
  Language,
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
  toolbarScale: number;
  activeTool: KairoTool;
  openSubmenu: KairoTool | null;
  showToolDescriptions: boolean;
  activeShape: ShapeSubtool;
  drawPreset: DrawPreset;
  drawSlots: DrawSlotsConfig;
  activeSlotIndex: Record<DrawSlotKind, 0 | 1 | 2>;
  onSelectTool: (tool: KairoTool) => void;
  onCloseSubmenu: () => void;
  onInsertBlock: (block: BlockType) => void;
  onInsertSticky: (color: string) => void;
  onInsertStickyPad: (color: string) => void;
  onSelectShape: (shape: ShapeSubtool) => void;
  onSelectDrawPreset: (preset: DrawPreset) => void;
  onSelectDrawSlot: (kind: DrawSlotKind, index: 0 | 1 | 2) => void;
  onUpdateDrawSlot: (
    kind: DrawSlotKind,
    index: 0 | 1 | 2,
    patch: Partial<DrawSlot>
  ) => void;
  onSelectFramePreset: (preset: FramePresetOption) => void;
  language: Language;
  onInsertSticker: (sticker: Sticker, origin: { x: number; y: number; size: number }) => void;
  onUndo: () => void;
  onRedo: () => void;
}

const STICKY_COLORS = NOTE_COLORS;

const MIRO_PALETTE = [
  "#fef9c3", "#fde047", "#a16207", "#ffffff", "#fed7aa",
  "#fb923c", "#9a3412", "#e2e8f0", "#fecaca", "#f87171",
  "#b91c1c", "#94a3b8", "#bbf7d0", "#22c55e", "#15803d",
  "#475569", "#bfdbfe", "#60a5fa", "#2563eb", "#0f172a",
  "#e0e7ff", "#818cf8", "#6d28d9", "#f472b6", "#db2777",
];

const PenTipIcon: React.FC<{ size?: number }> = ({ size = 19 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M19.5 11.5 13 18l-8 2.5L7.5 12.5 14 6" />
    <path d="M7.5 12.5 13 18" />
    <path d="M5 20.5 8.5 17" />
  </svg>
);

const SmartDrawingIcon: React.FC<{ size?: number }> = ({ size = 19 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {/* Partial circle/arc top-left */}
    <path d="M12.5 7.5A5.5 5.5 0 1 0 7.5 15" />
    {/* Clean rounded square bottom-right */}
    <rect x="10" y="10.5" width="9.5" height="9.5" rx="2" />
    {/* Tiny sparkle top-right */}
    <path d="M18.5 3.5v4" />
    <path d="M16.5 5.5h4" />
  </svg>
);

const PrecisionEraserIcon: React.FC<{ size?: number }> = ({ size = 19 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21" />
    <path d="M5 11l9 9" />
    <circle cx="17" cy="20" r="1" fill="currentColor" stroke="none" />
    <circle cx="20" cy="17" r="1" fill="currentColor" stroke="none" />
    <circle cx="21" cy="21" r="1" fill="currentColor" stroke="none" />
  </svg>
);


export const FloatingToolbar: React.FC<FloatingToolbarProps> = ({
  t,
  position,
  toolbarScale,
  activeTool,
  openSubmenu,
  showToolDescriptions,
  activeShape,
  drawPreset,
  drawSlots,
  activeSlotIndex,
  onSelectTool,
  onCloseSubmenu,
  onInsertBlock,
  onInsertSticky,
  onInsertStickyPad,
  onSelectShape,
  onSelectDrawPreset,
  onSelectDrawSlot,
  onUpdateDrawSlot,
  onSelectFramePreset,
  language,
  onInsertSticker,
  onUndo,
  onRedo,
}) => {
  const dockRef = useRef<HTMLDivElement>(null);
  const drawPillRef = useRef<HTMLDivElement>(null);
  const drawBtnRef = useRef<HTMLButtonElement>(null);
  const lastWheelRef = useRef<number>(0);
  const [editingSlot, setEditingSlot] = useState<0 | 1 | 2 | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        onCloseSubmenu();
        setEditingSlot(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, [onCloseSubmenu]);

  useEffect(() => {
    setEditingSlot(null);
  }, [drawPreset, activeTool]);

  // Spin the mouse wheel over the Draw (P) button or Draw pill (or Alt+Wheel while in Draw mode)
  // to cycle smoothly through Pen, Highlighter, Smart Drawing, Erasers, and Lasso.
  useEffect(() => {
    const order: DrawPreset[] = [
      "pen",
      "highlighter",
      "smart",
      "eraser",
      "precisionEraser",
      "strokeEraser",
      "lasso",
    ];
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 4) return;
      const target = e.target as Node | null;
      const overDrawPill = Boolean(target && drawPillRef.current?.contains(target));
      const overDrawBtn = Boolean(target && drawBtnRef.current?.contains(target));
      const altCycleInDraw = activeTool === "draw" && e.altKey;
      if (!overDrawPill && !overDrawBtn && !altCycleInDraw) return;

      e.preventDefault();
      e.stopPropagation();

      const now = performance.now();
      if (now - lastWheelRef.current < 90) return;
      lastWheelRef.current = now;

      const curIdx = order.indexOf(drawPreset);
      const dir = e.deltaY > 0 ? 1 : -1;
      const nextIdx = (curIdx + dir + order.length) % order.length;
      onSelectDrawPreset(order[nextIdx]);
    };
    window.addEventListener("wheel", onWheel, { passive: false, capture: true });
    return () => window.removeEventListener("wheel", onWheel, true);
  }, [activeTool, drawPreset, onSelectDrawPreset]);

  const activeDrawIcon = (() => {
    switch (drawPreset) {
      case "highlighter":
        return <Highlighter size={19} />;
      case "smart":
        return <SmartDrawingIcon size={19} />;
      case "eraser":
        return <Eraser size={19} />;
      case "precisionEraser":
        return <PrecisionEraserIcon size={19} />;
      case "strokeEraser":
        return <PenOff size={19} />;
      case "lasso":
        return <Lasso size={19} />;
      case "pen":
      default:
        return <PenTipIcon size={19} />;
    }
  })();

  const tools: { id: KairoTool; icon: React.ReactNode; shortcut: string }[] = [
    { id: "select", icon: <MousePointer2 size={19} />, shortcut: "V" },
    { id: "hand", icon: <Hand size={19} />, shortcut: "H" },
    { id: "insert", icon: <LayoutGrid size={19} />, shortcut: "B" },
    { id: "templates", icon: <LayoutTemplate size={19} />, shortcut: "G" },
    { id: "sticky", icon: <StickyNote size={19} />, shortcut: "N" },
    { id: "text", icon: <Type size={19} />, shortcut: "T" },
    { id: "shapes", icon: <Shapes size={19} />, shortcut: "S" },
    { id: "draw", icon: activeDrawIcon, shortcut: "P" },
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
    { type: "clueCard", icon: <FileSearch size={16} />, ...t.insertBlocks.clueCard },
    { type: "roomGrid", icon: <Grid3X3 size={16} />, ...t.insertBlocks.roomGrid },
    { type: "diagram", icon: <Workflow size={16} />, ...t.insertBlocks.diagram },
    { type: "table", icon: <Table2 size={16} />, ...t.insertBlocks.table },
    { type: "timeline", icon: <GitCommitHorizontal size={16} />, ...t.insertBlocks.timeline },
    { type: "kanban", icon: <Columns3 size={16} />, ...t.insertBlocks.kanban },
    { type: "matrix", icon: <Grid2x2 size={16} />, ...t.insertBlocks.matrix },
    { type: "prototype", icon: <Smartphone size={16} />, ...t.insertBlocks.prototype },
    { type: "webWireframe", icon: <AppWindow size={16} />, ...t.insertBlocks.webWireframe },
    { type: "screenFlow", icon: <GitBranch size={16} />, ...t.insertBlocks.screenFlow },
    { type: "mindmap", icon: <Network size={16} />, ...t.insertBlocks.mindmap },
    { type: "retrospective", icon: <MessageCircleHeart size={16} />, ...t.insertBlocks.retrospective },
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
    desc: string;
    icon: React.ReactNode;
  }[] = [
    { id: "pen", label: t.draw.pen, desc: t.draw.presetHint, icon: <PenTipIcon size={18} /> },
    {
      id: "highlighter",
      label: t.draw.highlighter,
      desc: t.draw.presetHint,
      icon: <Highlighter size={18} />,
    },
    {
      id: "smart",
      label: t.draw.smart,
      desc: t.draw.smartDesc,
      icon: <SmartDrawingIcon size={18} />,
    },
    {
      id: "eraser",
      label: t.draw.eraser,
      desc: t.draw.eraserDesc,
      icon: <Eraser size={18} />,
    },
    {
      id: "strokeEraser",
      label: t.draw.strokeEraser,
      desc: t.draw.strokeEraserDesc,
      icon: <PenOff size={18} />,
    },
    {
      id: "precisionEraser",
      label: t.draw.precisionEraser,
      desc: t.draw.precisionEraserDesc,
      icon: <PrecisionEraserIcon />,
    },
    {
      id: "lasso",
      label: t.draw.lasso,
      desc: t.draw.lassoDesc,
      icon: <Lasso size={18} />,
    },
  ];

  const slottedKind: DrawSlotKind | null =
    drawPreset === "pen" || drawPreset === "highlighter" || drawPreset === "smart"
      ? drawPreset
      : drawPreset === "precisionEraser" || drawPreset === "strokeEraser"
        ? "eraser"
        : null;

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
    <div
      ref={dockRef}
      className={`kairo-toolbar-dock pos-${position}`}
      style={{ "--kairo-tb-scale": toolbarScale } as React.CSSProperties}
    >
      <div className="kairo-toolbar-card" style={{ position: "relative" }}>
        {tools.map((tool) => {
          const meta = t.tools[tool.id];
          const isActive = activeTool === tool.id || openSubmenu === tool.id;
          return (
            <button
              key={tool.id}
              ref={tool.id === "draw" ? drawBtnRef : undefined}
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
          <div className="kairo-submenu" style={{ minWidth: 270, maxHeight: "70vh", overflowY: "auto" }}>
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
            <button
              type="button"
              className="kairo-submenu-item"
              style={{ marginTop: 6 }}
              onClick={() => onInsertStickyPad("#fef08a")}
            >
              <StickyNote size={16} />
              <span>{t.sticky.pad}</span>
            </button>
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

        {(openSubmenu === "draw" || activeTool === "draw") && (
          <div ref={drawPillRef} className="kairo-draw-pill">
            {drawItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`kairo-tool-btn ${drawPreset === item.id ? "active" : ""}`}
                style={{ width: 36, height: 36 }}
                onClick={() => onSelectDrawPreset(item.id)}
                aria-label={item.label}
              >
                {item.icon}
                {renderTooltip(item.label, item.desc)}
              </button>
            ))}

            {slottedKind && (
              <>
                <div className="kairo-draw-pill-divider" />
                {([0, 1, 2] as const).map((slotIdx) => {
                  const slot = drawSlots[slottedKind][slotIdx];
                  const isActiveSlot = activeSlotIndex[slottedKind] === slotIdx;
                  const dotSize =
                    slottedKind === "highlighter"
                      ? Math.max(12, Math.min(22, Math.round(slot.width * 1.1)))
                      : slottedKind === "eraser"
                        ? Math.max(5, Math.min(22, slot.width + 3))
                        : Math.max(4, Math.min(22, Math.round(slot.width * 1.6)));
                  return (
                    <button
                      key={slotIdx}
                      type="button"
                      className={`kairo-preset-circle ${isActiveSlot ? "active" : ""}`}
                      onClick={() => {
                        if (isActiveSlot) {
                          setEditingSlot((prev) => (prev === slotIdx ? null : slotIdx));
                        } else {
                          onSelectDrawSlot(slottedKind, slotIdx);
                          setEditingSlot(null);
                        }
                      }}
                      title={t.draw.presetHint}
                    >
                      <span
                        style={{
                          width: dotSize,
                          height: dotSize,
                          borderRadius: "50%",
                          background: slottedKind === "eraser" ? "transparent" : slot.color,
                          opacity: slottedKind === "highlighter" ? 0.65 : 1,
                          border:
                            slottedKind === "eraser"
                              ? `2px solid ${slot.color}`
                              : slot.color.toLowerCase() === "#ffffff"
                                ? "1px solid #94a3b8"
                                : "none",
                          boxSizing: "border-box",
                        }}
                      />
                    </button>
                  );
                })}

                {editingSlot !== null && (
                  <div className="kairo-slot-popover">
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        marginBottom: 6,
                        fontSize: 12,
                        fontWeight: 700,
                        color: "var(--kairo-text)",
                      }}
                    >
                      <span>{slottedKind === "eraser" ? t.draw.eraserSize : t.draw.strokeWidth}</span>
                      <span className="kairo-et-popover-badge">
                        {drawSlots[slottedKind][editingSlot].width}px
                      </span>
                    </div>
                    <input
                      type="range"
                      className="kairo-et-range"
                      min={slottedKind === "highlighter" ? 6 : slottedKind === "eraser" ? 2 : 1}
                      max={slottedKind === "eraser" ? 40 : 24}
                      step={1}
                      value={drawSlots[slottedKind][editingSlot].width}
                      onChange={(e) =>
                        onUpdateDrawSlot(slottedKind, editingSlot, {
                          width: Number(e.target.value),
                        })
                      }
                      style={{ width: "100%", marginBottom: 10 }}
                    />

                    <div className="kairo-submenu-title" style={{ padding: 0 }}>
                      {t.draw.defaultColors}
                    </div>
                    <div className="kairo-palette-grid">
                      {MIRO_PALETTE.map((color) => {
                        const selected =
                          drawSlots[slottedKind][editingSlot].color.toLowerCase() ===
                          color.toLowerCase();
                        const isLight =
                          color === "#ffffff" ||
                          color === "#fef9c3" ||
                          color === "#fde047" ||
                          color === "#e2e8f0" ||
                          color === "#bbf7d0" ||
                          color === "#bfdbfe" ||
                          color === "#e0e7ff" ||
                          color === "#fecaca" ||
                          color === "#fed7aa";
                        return (
                          <button
                            key={color}
                            type="button"
                            className="kairo-palette-dot"
                            style={{ background: color }}
                            onClick={() =>
                              onUpdateDrawSlot(slottedKind, editingSlot, { color })
                            }
                            title={color}
                          >
                            {selected && (
                              <Check
                                size={14}
                                color={isLight ? "#0f172a" : "#ffffff"}
                                strokeWidth={3}
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>

                    <div className="kairo-divider" style={{ margin: "10px 0 8px" }} />
                    <label
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        fontSize: 12,
                        fontWeight: 600,
                        color: "var(--kairo-text)",
                        cursor: "pointer",
                      }}
                    >
                      <span>{t.draw.customColor}</span>
                      <input
                        type="color"
                        value={drawSlots[slottedKind][editingSlot].color}
                        onChange={(e) =>
                          onUpdateDrawSlot(slottedKind, editingSlot, {
                            color: e.target.value,
                          })
                        }
                        style={{
                          width: 28,
                          height: 24,
                          border: "none",
                          padding: 0,
                          background: "transparent",
                          cursor: "pointer",
                        }}
                      />
                    </label>
                  </div>
                )}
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
          <div className="kairo-submenu kairo-stk-menu">
            <StickerPanel
              t={t.stickers}
              lang={language === "pt-BR" ? "pt" : "en"}
              onPick={onInsertSticker}
            />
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

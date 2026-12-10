import React, { useEffect, useRef, useState } from "react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Ban,
  Bold,
  Check,
  Copy,
  GripHorizontal,
  Highlighter,
  Italic,
  List,
  ListOrdered,
  MoveVertical,
  PaintBucket,
  Square,
  Strikethrough,
  Trash2,
  Underline,
} from "lucide-react";
import type { KairoRichText } from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

export const KAIRO_FONTS = [
  "Inter",
  "Noto Sans",
  "Roboto",
  "Open Sans",
  "Poppins",
  "Montserrat",
  "Fredoka",
  "Playfair Display",
  "Merriweather",
  "Lora",
  "Abril Fatface",
  "JetBrains Mono",
  "Fira Code",
  "Caveat",
  "Patrick Hand",
  "Permanent Marker",
];

const TEXT_COLORS = [
  "#0f172a", "#ffffff", "#475569", "#94a3b8", "#ef4444",
  "#f97316", "#f59e0b", "#eab308", "#22c55e", "#10b981",
  "#06b6d4", "#3b82f6", "#6366f1", "#a855f7", "#ec4899",
];

const HIGHLIGHT_COLORS = [
  "#fef08a", "#fed7aa", "#fecaca", "#fbcfe8", "#ddd6fe",
  "#bfdbfe", "#bbf7d0", "#99f6e4", "#e2e8f0", "#1e293b",
];

interface RichTextLayerProps {
  t: TranslationDictionary;
  items: KairoRichText[];
  selectedId: string | null;
  viewport: { scrollX: number; scrollY: number; zoom: number };
  toolbarAtTop: boolean;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<KairoRichText>) => void;
  onDuplicate: (id: string) => void;
  onDelete: (id: string) => void;
}

export const RichTextLayer: React.FC<RichTextLayerProps> = ({
  t,
  items,
  selectedId,
  viewport,
  toolbarAtTop,
  onSelect,
  onUpdate,
  onDuplicate,
  onDelete,
}) => {
  const [openPopover, setOpenPopover] = useState<
    | "fonts"
    | "align"
    | "lists"
    | "lineHeight"
    | "textColor"
    | "inlineHighlight"
    | "boxBg"
    | "boxBorder"
    | null
  >(null);
  const barRef = useRef<HTMLDivElement>(null);
  const editorRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const savedRangeRef = useRef<Range | null>(null);

  const selectedItem = items.find((i) => i.id === selectedId) || null;

  useEffect(() => {
    setOpenPopover(null);
  }, [selectedId]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (barRef.current && barRef.current.contains(target)) return;
      // If clicking outside both the toolbar and any rich-text box, deselect
      const clickedInsideBox = Object.values(editorRefs.current).some(
        (el) => el && el.closest(".kairo-rt-box")?.contains(target)
      );
      if (!clickedInsideBox) {
        setOpenPopover(null);
        if (selectedId) onSelect(null);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpenPopover(null);
        onSelect(null);
      }
    };
    document.addEventListener("mousedown", onOutside);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      window.removeEventListener("keydown", onKey);
    };
  }, [selectedId, onSelect]);

  // Save current text selection range whenever user highlights letters inside an editor
  const captureSelection = () => {
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      const activeEditor = selectedId ? editorRefs.current[selectedId] : null;
      if (activeEditor && activeEditor.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  };

  const restoreSelection = (): boolean => {
    const activeEditor = selectedId ? editorRefs.current[selectedId] : null;
    if (!activeEditor) return false;
    activeEditor.focus();
    const sel = window.getSelection();
    if (!sel) return false;
    if (savedRangeRef.current && activeEditor.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      return !savedRangeRef.current.collapsed;
    }
    return !sel.isCollapsed;
  };

  const syncEditorHtml = (id: string) => {
    const el = editorRefs.current[id];
    if (el) {
      onUpdate(id, { html: el.innerHTML });
    }
  };

  const execInlineCommand = (command: string, value?: string) => {
    if (!selectedId) return;
    const activeEditor = editorRefs.current[selectedId];
    if (!activeEditor) return;

    const hasRangeSelection = restoreSelection();
    if (!hasRangeSelection && (command === "foreColor" || command === "hiliteColor")) {
      // If user didn't select specific letters, apply to the entire block cleanly
      if (command === "foreColor" && value) {
        onUpdate(selectedId, { color: value });
        // Also clear inline font color spans if any
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(activeEditor);
        sel?.removeAllRanges();
        sel?.addRange(range);
        document.execCommand("foreColor", false, value);
        sel?.removeAllRanges();
        syncEditorHtml(selectedId);
        return;
      }
      if (command === "hiliteColor" && value) {
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(activeEditor);
        sel?.removeAllRanges();
        sel?.addRange(range);
        document.execCommand("hiliteColor", false, value);
        sel?.removeAllRanges();
        syncEditorHtml(selectedId);
        return;
      }
    }

    document.execCommand(command, false, value);
    captureSelection();
    syncEditorHtml(selectedId);
  };

  const startDragMove = (e: React.PointerEvent, item: KairoRichText) => {
    e.stopPropagation();
    e.preventDefault();
    onSelect(item.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;

    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / viewport.zoom;
      const dy = (ev.clientY - startY) / viewport.zoom;
      onUpdate(item.id, { x: origX + dx, y: origY + dy });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const startDragResize = (e: React.PointerEvent, item: KairoRichText) => {
    e.stopPropagation();
    e.preventDefault();
    const startX = e.clientX;
    const origW = item.width;
    const onMove = (ev: PointerEvent) => {
      const dx = (ev.clientX - startX) / viewport.zoom;
      onUpdate(item.id, { width: Math.max(90, origW + dx) });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <>
      {/* Rich Text Blocks on Canvas */}
      {items.map((item) => {
        const isSelected = item.id === selectedId;
        const screenX = (item.x + viewport.scrollX) * viewport.zoom;
        const screenY = (item.y + viewport.scrollY) * viewport.zoom;

        return (
          <div
            key={item.id}
            className={`kairo-rt-box ${isSelected ? "selected" : ""}`}
            style={{
              position: "fixed",
              left: screenX,
              top: screenY,
              width: item.width,
              transform: `scale(${viewport.zoom})`,
              transformOrigin: "top left",
              zIndex: isSelected ? 29 : 22,
              backgroundColor:
                item.backgroundColor === "transparent"
                  ? "transparent"
                  : item.backgroundColor,
              border:
                item.borderColor && item.borderColor !== "transparent"
                  ? `${item.borderWidth || 2}px solid ${item.borderColor}`
                  : isSelected
                  ? "1.5px solid #4f46e5"
                  : "1.5px solid transparent",
              borderRadius: 8,
              padding: "6px 10px",
              opacity: (item.opacity ?? 100) / 100,
            }}
            onMouseDown={(e) => {
              e.stopPropagation();
              if (!isSelected) onSelect(item.id);
            }}
          >
            {isSelected && (
              <>
                <button
                  type="button"
                  className="kairo-rt-drag-handle"
                  onPointerDown={(e) => startDragMove(e, item)}
                  title="Mover"
                >
                  <GripHorizontal size={14} />
                </button>
                <div
                  className="kairo-rt-resize-handle"
                  onPointerDown={(e) => startDragResize(e, item)}
                />
              </>
            )}

            <div
              ref={(el) => {
                editorRefs.current[item.id] = el;
                if (el && el.innerHTML !== item.html && document.activeElement !== el) {
                  el.innerHTML = item.html;
                }
              }}
              contentEditable
              suppressContentEditableWarning
              className="kairo-rt-editor"
              style={{
                fontFamily: `"${item.fontFamily}", sans-serif`,
                fontSize: `${item.fontSize}px`,
                lineHeight: item.lineHeight,
                textAlign: item.textAlign,
                color: item.color,
                outline: "none",
                minHeight: "1.2em",
                wordBreak: "break-word",
              }}
              onInput={(e) => {
                onUpdate(item.id, { html: (e.currentTarget as HTMLDivElement).innerHTML });
              }}
              onMouseUp={captureSelection}
              onKeyUp={captureSelection}
              onFocus={() => onSelect(item.id)}
            />
          </div>
        );
      })}

      {/* Floating Rich Text Toolbar */}
      {selectedItem && (
        <div
          ref={barRef}
          className={`kairo-element-toolbar ${toolbarAtTop ? "below-top-dock" : ""}`}
          onMouseDown={(e) => {
            // Preserve user's highlighted letter selection inside contentEditable!
            const tag = (e.target as HTMLElement).tagName;
            if (tag !== "INPUT") {
              e.preventDefault();
            }
            e.stopPropagation();
          }}
        >
          {/* Font Family Picker (16 Google Fonts previewed in their own typeface) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className="kairo-et-select"
              style={{
                minWidth: 126,
                textAlign: "left",
                fontFamily: `"${selectedItem.fontFamily}", sans-serif`,
              }}
              onClick={() =>
                setOpenPopover(openPopover === "fonts" ? null : "fonts")
              }
              title={t.elementBar.font}
            >
              {selectedItem.fontFamily}
            </button>
            {openPopover === "fonts" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 210, maxHeight: 320, overflowY: "auto" }}
              >
                <div className="kairo-submenu-list">
                  {KAIRO_FONTS.map((font) => (
                    <button
                      key={font}
                      type="button"
                      className={`kairo-submenu-item ${selectedItem.fontFamily === font ? "active" : ""}`}
                      style={{ fontFamily: `"${font}", sans-serif`, fontSize: 14 }}
                      onClick={() => {
                        onUpdate(selectedItem.id, { fontFamily: font });
                        setOpenPopover(null);
                      }}
                    >
                      <span>{font}</span>
                      {selectedItem.fontFamily === font && (
                        <Check size={14} style={{ marginLeft: "auto" }} />
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Font Size */}
          <div className="kairo-et-stepper" title={t.elementBar.fontSize}>
            <button
              type="button"
              onClick={() =>
                onUpdate(selectedItem.id, {
                  fontSize: Math.max(10, selectedItem.fontSize - 2),
                })
              }
            >
              −
            </button>
            <span>{selectedItem.fontSize}</span>
            <button
              type="button"
              onClick={() =>
                onUpdate(selectedItem.id, {
                  fontSize: Math.min(120, selectedItem.fontSize + 2),
                })
              }
            >
              +
            </button>
          </div>

          <div className="kairo-et-sep" />

          {/* Per-letter Bold / Italic / Underline / Strikethrough */}
          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => execInlineCommand("bold")}
            title={t.elementBar.bold}
          >
            <Bold size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => execInlineCommand("italic")}
            title="Italic"
          >
            <Italic size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => execInlineCommand("underline")}
            title="Underline"
          >
            <Underline size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => execInlineCommand("strikeThrough")}
            title="Strikethrough"
          >
            <Strikethrough size={15} />
          </button>

          <div className="kairo-et-sep" />

          {/* Expandable Alignment */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "align" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "align" ? null : "align")
              }
              title={t.elementBar.alignment}
            >
              {selectedItem.textAlign === "center" ? (
                <AlignCenter size={15} />
              ) : selectedItem.textAlign === "right" ? (
                <AlignRight size={15} />
              ) : (
                <AlignLeft size={15} />
              )}
            </button>
            {openPopover === "align" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "left" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "left" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignLeft size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "center" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "center" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignCenter size={15} />
                </button>
                <button
                  type="button"
                  className={`kairo-et-btn ${selectedItem.textAlign === "right" ? "active" : ""}`}
                  onClick={() => {
                    onUpdate(selectedItem.id, { textAlign: "right" });
                    setOpenPopover(null);
                  }}
                >
                  <AlignRight size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Icon-only Lists (native HTML lists with automatic Enter continuation!) */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "lists" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lists" ? null : "lists")
              }
              title={t.elementBar.listMenu}
            >
              <List size={15} />
            </button>
            {openPopover === "lists" && (
              <div
                className="kairo-et-popover"
                style={{ minWidth: 0, display: "flex", gap: 4, padding: 6 }}
              >
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => {
                    execInlineCommand("insertUnorderedList");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.bulletList}
                >
                  <List size={15} />
                </button>
                <button
                  type="button"
                  className="kairo-et-btn"
                  onClick={() => {
                    execInlineCommand("insertOrderedList");
                    setOpenPopover(null);
                  }}
                  title={t.elementBar.numberedList}
                >
                  <ListOrdered size={15} />
                </button>
              </div>
            )}
          </div>

          {/* Line Height */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "lineHeight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "lineHeight" ? null : "lineHeight")
              }
              title={t.elementBar.lineHeight}
            >
              <MoveVertical size={15} />
            </button>
            {openPopover === "lineHeight" && (
              <div className="kairo-et-popover" style={{ minWidth: 110 }}>
                <div className="kairo-submenu-list">
                  {[1.0, 1.15, 1.25, 1.5, 2.0].map((lh) => (
                    <button
                      key={lh}
                      type="button"
                      className={`kairo-submenu-item ${Math.abs(selectedItem.lineHeight - lh) < 0.03 ? "active" : ""}`}
                      onClick={() => {
                        onUpdate(selectedItem.id, { lineHeight: lh });
                        setOpenPopover(null);
                      }}
                    >
                      {lh.toFixed(lh === 1 || lh === 2 ? 1 : 2)}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          {/* Per-Letter Text Color */}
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
                style={{ background: selectedItem.color }}
              />
              <span>A</span>
            </button>
            {openPopover === "textColor" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.textColor}</div>
                <div className="kairo-palette-grid">
                  {TEXT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        execInlineCommand("foreColor", color);
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
                <div className="kairo-divider" style={{ margin: "10px 0 8px" }} />
                <label
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  <span>{t.menu.customColor}</span>
                  <input
                    type="color"
                    value={selectedItem.color}
                    onChange={(e) => execInlineCommand("foreColor", e.target.value)}
                    style={{ width: 32, height: 22, border: "none", background: "transparent" }}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Per-Letter Text Highlight */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "inlineHighlight" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(
                  openPopover === "inlineHighlight" ? null : "inlineHighlight"
                )
              }
              title={t.elementBar.textHighlight}
            >
              <Highlighter size={15} />
            </button>
            {openPopover === "inlineHighlight" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.textHighlight}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      execInlineCommand("hiliteColor", "transparent");
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {HIGHLIGHT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        execInlineCommand("hiliteColor", color);
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Box Background Color */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "boxBg" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "boxBg" ? null : "boxBg")
              }
              title={t.elementBar.fillColor}
            >
              <PaintBucket size={15} />
            </button>
            {openPopover === "boxBg" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.fillColor}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      onUpdate(selectedItem.id, { backgroundColor: "transparent" });
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {HIGHLIGHT_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        onUpdate(selectedItem.id, { backgroundColor: color });
                        setOpenPopover(null);
                      }}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Box Border Color & Width */}
          <div style={{ position: "relative" }}>
            <button
              type="button"
              className={`kairo-et-btn ${openPopover === "boxBorder" ? "active" : ""}`}
              onClick={() =>
                setOpenPopover(openPopover === "boxBorder" ? null : "boxBorder")
              }
              title={t.elementBar.textBorder}
            >
              <Square size={15} />
            </button>
            {openPopover === "boxBorder" && (
              <div className="kairo-et-popover" style={{ minWidth: 220 }}>
                <div className="kairo-submenu-title">{t.elementBar.textBorder}</div>
                <div className="kairo-palette-grid">
                  <button
                    type="button"
                    className="kairo-palette-dot"
                    style={{ background: "#ffffff" }}
                    onClick={() => {
                      onUpdate(selectedItem.id, { borderColor: "transparent" });
                      setOpenPopover(null);
                    }}
                    title={t.elementBar.transparent}
                  >
                    <Ban size={13} color="#64748b" />
                  </button>
                  {TEXT_COLORS.slice(0, 14).map((color) => (
                    <button
                      key={color}
                      type="button"
                      className="kairo-palette-dot"
                      style={{ background: color }}
                      onClick={() => {
                        onUpdate(selectedItem.id, {
                          borderColor: color,
                          borderWidth: selectedItem.borderWidth || 2,
                        });
                      }}
                    />
                  ))}
                </div>
                <div className="kairo-divider" style={{ margin: "10px 0 8px" }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, fontWeight: 600 }}>
                  <span>{t.elementBar.strokeWidth}</span>
                  <span>{selectedItem.borderWidth || 2}px</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={8}
                  step={1}
                  value={selectedItem.borderWidth || 2}
                  onChange={(e) =>
                    onUpdate(selectedItem.id, { borderWidth: Number(e.target.value) })
                  }
                  style={{ width: "100%", marginTop: 4 }}
                />
              </div>
            )}
          </div>

          <div className="kairo-et-sep" />

          <button
            type="button"
            className="kairo-et-btn"
            onClick={() => onDuplicate(selectedItem.id)}
            title={t.elementBar.duplicate}
          >
            <Copy size={15} />
          </button>
          <button
            type="button"
            className="kairo-et-btn danger"
            onClick={() => onDelete(selectedItem.id)}
            title={t.elementBar.delete}
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </>
  );
};

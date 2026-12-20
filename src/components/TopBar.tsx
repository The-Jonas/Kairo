import React, { useState, useRef, useEffect } from "react";
import {
  MoreVertical,
  Upload,
  FilePlus,
  FolderOpen,
  FolderKanban,
  Save,
  FileText,
  Image as ImageIcon,
  Trash2,
  Globe,
  Grid3X3,
  Palette,
  PanelLeft,
  Info,
  Sun,
  Moon,
  Maximize2,
  Minus,
  Plus,
  Map,
  ChevronRight,
  SlidersHorizontal,
  Eye,
  Pencil,
  Copy,
  Undo2,
  Redo2,
  LayoutDashboard,
  History,
  BookmarkPlus,
  Search,
  Presentation,
} from "lucide-react";
import type {
  GridStyle,
  Language,
  ToolbarPosition,
  UiTheme,
} from "../types/kairo";
import type { TranslationDictionary } from "../i18n/translations";

interface TopBarProps {
  t: TranslationDictionary;
  boardName: string;
  onBoardNameChange: (name: string) => void;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  gridStyle: GridStyle;
  onGridStyleChange: (style: GridStyle) => void;
  gridSize: number;
  onGridSizeChange: (size: number) => void;
  backgroundColor: string;
  onBackgroundColorChange: (color: string) => void;
  toolbarPosition: ToolbarPosition;
  onToolbarPositionChange: (pos: ToolbarPosition) => void;
  toolbarScale: number;
  onToolbarScaleChange: (scale: number) => void;
  showToolDescriptions: boolean;
  onToggleDescriptions: () => void;
  uiTheme: UiTheme;
  onToggleUiTheme: () => void;
  zoomPercent: number;
  onResetZoom: () => void;
  onFitToScreen: () => void;
  onZoomBy: (factor: number) => void;
  minimapOpen: boolean;
  onToggleMinimap: () => void;
  searchOpen: boolean;
  onToggleSearch: () => void;
  slidesOpen: boolean;
  slidesCount: number;
  onToggleSlides: () => void;
  onOpenBoards: () => void;
  onOpenHistory: () => void;
  onNewBoard: () => void;
  onDuplicateActiveBoard: () => void;
  onSaveAsTemplate: () => void;
  onClearBoard: () => void;
  onImportKairo: () => void;
  onSaveKairo: () => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onUndo: () => void;
  onRedo: () => void;
}

const BG_COLOR_OPTIONS = (t: TranslationDictionary) => [
  { hex: "#ffffff", label: t.menu.bgColors.white, border: "#cbd5e1" },
  { hex: "#f8fafc", label: t.menu.bgColors.lightGray, border: "#cbd5e1" },
  { hex: "#64748b", label: t.menu.bgColors.gray, border: "#475569" },
  { hex: "#1e293b", label: t.menu.bgColors.darkGray, border: "#0f172a" },
  { hex: "#000000", label: t.menu.bgColors.black, border: "#334155" },
  { hex: "#e0f2fe", label: t.menu.bgColors.lightBlue, border: "#7dd3fc" },
  { hex: "#e0e7ff", label: t.menu.bgColors.lilac, border: "#a5b4fc" },
  { hex: "#f3e8ff", label: t.menu.bgColors.lightViolet, border: "#d8b4fe" },
  { hex: "#fce7f3", label: t.menu.bgColors.lightPink, border: "#f9a8d4" },
  { hex: "#fef9c3", label: t.menu.bgColors.lightYellow, border: "#fde047" },
  { hex: "#dcfce7", label: t.menu.bgColors.lightGreen, border: "#86efac" },
];

type MainSubmenu = "board" | "edit" | "view" | "prefs" | null;

export const TopBar: React.FC<TopBarProps> = ({
  t,
  boardName,
  onBoardNameChange,
  language,
  onLanguageChange,
  gridStyle,
  onGridStyleChange,
  gridSize,
  onGridSizeChange,
  backgroundColor,
  onBackgroundColorChange,
  toolbarPosition,
  onToolbarPositionChange,
  toolbarScale,
  onToolbarScaleChange,
  showToolDescriptions,
  onToggleDescriptions,
  uiTheme,
  onToggleUiTheme,
  zoomPercent,
  onResetZoom,
  onFitToScreen,
  onZoomBy,
  minimapOpen,
  onToggleMinimap,
  searchOpen,
  onToggleSearch,
  slidesOpen,
  slidesCount,
  onToggleSlides,
  onOpenBoards,
  onOpenHistory,
  onNewBoard,
  onDuplicateActiveBoard,
  onSaveAsTemplate,
  onClearBoard,
  onImportKairo,
  onSaveKairo,
  onExportPdf,
  onExportPng,
  onUndo,
  onRedo,
}) => {
  const [openMenu, setOpenMenu] = useState<"main" | "export" | null>(null);
  const [activeSub, setActiveSub] = useState<MainSubmenu>("board");
  const [showBgSub, setShowBgSub] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
        setShowBgSub(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const closeAll = () => {
    setOpenMenu(null);
    setShowBgSub(false);
  };
  const bgOptions = BG_COLOR_OPTIONS(t);

  return (
    <>
      <div className="kairo-topbar-left" ref={wrapperRef}>
        <button
          type="button"
          className="kairo-logo-badge"
          style={{ border: "none", cursor: "pointer" }}
          onClick={onOpenBoards}
          title={t.menu.myBoards}
        >
          K
        </button>
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={onOpenBoards}
          title={t.menu.myBoards}
        >
          <FolderKanban size={17} />
        </button>
        <input
          className="kairo-board-title"
          value={boardName}
          onChange={(e) => onBoardNameChange(e.target.value)}
          placeholder={t.untitledBoard}
          aria-label="Board name"
        />

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`kairo-icon-btn ${openMenu === "main" ? "active" : ""}`}
            onClick={() => {
              setOpenMenu(openMenu === "main" ? null : "main");
              setActiveSub("board");
            }}
            title={t.menu.board}
          >
            <MoreVertical size={18} />
          </button>

          {openMenu === "main" && (
            <div className="kairo-dropdown" style={{ minWidth: 215 }}>
              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "board" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("board")}
                onClick={() => setActiveSub("board")}
              >
                <span className="kairo-dropdown-item-left">
                  <LayoutDashboard size={15} /> {t.menu.board}
                </span>
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "edit" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("edit")}
                onClick={() => setActiveSub("edit")}
              >
                <span className="kairo-dropdown-item-left">
                  <Pencil size={15} /> {t.menu.edit}
                </span>
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "view" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("view")}
                onClick={() => setActiveSub("view")}
              >
                <span className="kairo-dropdown-item-left">
                  <Eye size={15} /> {t.menu.view}
                </span>
                <ChevronRight size={14} />
              </button>

              <button
                type="button"
                className={`kairo-dropdown-item ${activeSub === "prefs" ? "active" : ""}`}
                onMouseEnter={() => setActiveSub("prefs")}
                onClick={() => setActiveSub("prefs")}
              >
                <span className="kairo-dropdown-item-left">
                  <SlidersHorizontal size={15} /> {t.menu.preferences}
                </span>
                <ChevronRight size={14} />
              </button>

              {/* Submenu: Board */}
              {activeSub === "board" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 265 }}>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      closeAll();
                      onNewBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <FilePlus size={15} /> {t.menu.newBoard}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      closeAll();
                      onDuplicateActiveBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Copy size={15} /> {t.menu.duplicateBoard}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      closeAll();
                      onSaveAsTemplate();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <BookmarkPlus size={15} /> {t.menu.saveAsTemplate}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      closeAll();
                      onImportKairo();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <FolderOpen size={15} /> {t.menu.openFile}
                    </span>
                  </button>

                  <div className="kairo-divider" />

                  <div style={{ position: "relative" }}>
                    <button
                      type="button"
                      className={`kairo-dropdown-item ${showBgSub ? "active" : ""}`}
                      onMouseEnter={() => setShowBgSub(true)}
                      onClick={() => setShowBgSub((v) => !v)}
                    >
                      <span className="kairo-dropdown-item-left">
                        <Palette size={15} /> {t.menu.backgroundColor}
                      </span>
                      <ChevronRight size={14} />
                    </button>

                    {showBgSub && (
                      <div
                        className="kairo-dropdown-sub"
                        style={{
                          minWidth: 235,
                          maxHeight: "74vh",
                          overflowY: "auto",
                        }}
                      >
                        {bgOptions.map((opt) => {
                          const selected =
                            backgroundColor.toLowerCase() === opt.hex.toLowerCase();
                          return (
                            <button
                              key={opt.hex}
                              type="button"
                              className={`kairo-dropdown-item ${selected ? "active" : ""}`}
                              onClick={() => onBackgroundColorChange(opt.hex)}
                            >
                              <span className="kairo-dropdown-item-left">
                                <span
                                  style={{
                                    width: 22,
                                    height: 22,
                                    borderRadius: "50%",
                                    background: opt.hex,
                                    border: selected
                                      ? "2px solid var(--kairo-primary)"
                                      : `1.5px solid ${opt.border}`,
                                    boxShadow: selected
                                      ? "0 0 0 2px rgba(79, 70, 229, 0.25)"
                                      : "none",
                                    display: "inline-block",
                                    flexShrink: 0,
                                  }}
                                />
                                <span>{opt.label}</span>
                              </span>
                            </button>
                          );
                        })}

                        <div className="kairo-divider" />

                        <label
                          className="kairo-dropdown-item"
                          style={{ cursor: "pointer" }}
                        >
                          <span className="kairo-dropdown-item-left">
                            <Palette size={15} /> {t.menu.customColor}
                          </span>
                          <input
                            type="color"
                            value={backgroundColor}
                            onChange={(e) => onBackgroundColorChange(e.target.value)}
                            style={{
                              width: 44,
                              height: 24,
                              border: "1px solid var(--kairo-border)",
                              borderRadius: 6,
                              padding: 0,
                              background: "transparent",
                              cursor: "pointer",
                            }}
                            title={t.menu.customColor}
                          />
                        </label>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onMouseEnter={() => setShowBgSub(false)}
                    onClick={() => {
                      closeAll();
                      onOpenHistory();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <History size={15} /> {t.menu.history}
                    </span>
                  </button>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item danger"
                    onClick={() => {
                      closeAll();
                      onClearBoard();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Trash2 size={15} /> {t.menu.clearBoard}
                    </span>
                  </button>
                </div>
              )}

              {/* Submenu: Edit */}
              {activeSub === "edit" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 220 }}>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onUndo();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Undo2 size={15} /> {t.tools.undo.name}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--kairo-text-muted)" }}>
                      Ctrl+Z
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onRedo();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Redo2 size={15} /> {t.tools.redo.name}
                    </span>
                    <span style={{ fontSize: 11, color: "var(--kairo-text-muted)" }}>
                      Ctrl+Y
                    </span>
                  </button>
                </div>
              )}

              {/* Submenu: View */}
              {activeSub === "view" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 265 }}>
                  <div className="kairo-dropdown-section">
                    <Grid3X3 size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    {t.menu.gridStyle}
                  </div>
                  <div className="kairo-segmented">
                    {(["none", "lines", "dots"] as GridStyle[]).map((style) => (
                      <button
                        key={style}
                        type="button"
                        className={`kairo-seg-btn ${gridStyle === style ? "active" : ""}`}
                        onClick={() => onGridStyleChange(style)}
                      >
                        {style === "none"
                          ? t.menu.gridNone
                          : style === "lines"
                          ? t.menu.gridLines
                          : t.menu.gridDots}
                      </button>
                    ))}
                  </div>

                  {gridStyle !== "none" && (
                    <div style={{ padding: "2px 10px 8px" }}>
                      <div
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          marginBottom: 6,
                          fontSize: 11,
                          fontWeight: 700,
                          color: "var(--kairo-text-muted)",
                        }}
                      >
                        <span>{t.menu.gridSize}</span>
                        <span className="kairo-et-popover-badge">{gridSize}px</span>
                      </div>
                      <input
                        type="range"
                        className="kairo-et-range"
                        min={16}
                        max={96}
                        step={4}
                        value={gridSize}
                        onChange={(e) => onGridSizeChange(Number(e.target.value))}
                        style={{ width: "100%" }}
                      />
                    </div>
                  )}

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() => {
                      onFitToScreen();
                      closeAll();
                    }}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Maximize2 size={15} /> {t.menu.fitToScreen}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleUiTheme}
                  >
                    <span className="kairo-dropdown-item-left">
                      {uiTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                      {t.menu.uiTheme}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--kairo-primary)" }}>
                      {uiTheme === "dark" ? t.menu.themeDark : t.menu.themeLight}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={onToggleDescriptions}
                  >
                    <span className="kairo-dropdown-item-left">
                      <Info size={15} /> {t.menu.showDescriptions}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--kairo-primary)" }}>
                      {showToolDescriptions ? "ON" : "OFF"}
                    </span>
                  </button>
                </div>
              )}

              {/* Submenu: Preferences */}
              {activeSub === "prefs" && (
                <div className="kairo-dropdown-sub" style={{ minWidth: 270 }}>
                  <div className="kairo-dropdown-section">
                    <PanelLeft size={12} style={{ verticalAlign: "middle", marginRight: 4 }} />
                    {t.menu.toolbarPosition}
                  </div>
                  <div className="kairo-segmented cols-4">
                    {(["left", "right", "top", "bottom"] as ToolbarPosition[]).map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        className={`kairo-seg-btn ${toolbarPosition === pos ? "active" : ""}`}
                        onClick={() => onToolbarPositionChange(pos)}
                      >
                        {pos === "left"
                          ? t.menu.posLeft
                          : pos === "right"
                          ? t.menu.posRight
                          : pos === "top"
                          ? t.menu.posTop
                          : t.menu.posBottom}
                      </button>
                    ))}
                  </div>

                  <div className="kairo-divider" />

                  <div
                    className="kairo-dropdown-section"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}
                  >
                    <span>{t.menu.toolbarSize}</span>
                    <span style={{ color: "var(--kairo-primary)" }}>
                      {Math.round(toolbarScale * 100)}%
                    </span>
                  </div>
                  <div style={{ padding: "2px 10px 8px" }}>
                    <input
                      type="range"
                      min={0.85}
                      max={1.5}
                      step={0.05}
                      value={toolbarScale}
                      onChange={(e) => onToolbarScaleChange(Number(e.target.value))}
                      style={{ width: "100%" }}
                    />
                  </div>

                  <div className="kairo-divider" />

                  <button
                    type="button"
                    className="kairo-dropdown-item"
                    onClick={() =>
                      onLanguageChange(language === "pt-BR" ? "en" : "pt-BR")
                    }
                  >
                    <span className="kairo-dropdown-item-left">
                      <Globe size={15} /> {t.menu.language}
                    </span>
                    <span style={{ fontSize: 11, fontWeight: 700, color: "var(--kairo-primary)" }}>
                      {language === "pt-BR" ? "PT-BR" : "EN"}
                    </span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div style={{ position: "relative" }}>
          <button
            type="button"
            className={`kairo-icon-btn ${openMenu === "export" ? "active" : ""}`}
            onClick={() => setOpenMenu(openMenu === "export" ? null : "export")}
            title={t.menu.exportMenu}
          >
            <Upload size={17} />
          </button>

          {openMenu === "export" && (
            <div className="kairo-dropdown" style={{ minWidth: 220 }}>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onSaveKairo();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <Save size={15} /> {t.menu.saveKairo}
                </span>
              </button>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onExportPdf();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <FileText size={15} /> {t.menu.exportPdf}
                </span>
              </button>
              <button
                type="button"
                className="kairo-dropdown-item"
                onClick={() => {
                  closeAll();
                  onExportPng();
                }}
              >
                <span className="kairo-dropdown-item-left">
                  <ImageIcon size={15} /> {t.menu.exportPng}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="kairo-topbar-right">
        <span className="kairo-saved-indicator" title={t.savedLocally} aria-label={t.savedLocally}>
          <span className="kairo-saved-dot" />
        </span>
        <button
          type="button"
          className={`kairo-icon-btn kairo-slides-toggle-btn ${slidesOpen ? "active" : ""}`}
          onClick={onToggleSlides}
          title={t.slides.buttonTitle}
        >
          <Presentation size={15} />
          {slidesCount > 0 && <span className="kairo-slides-dot-badge">{slidesCount}</span>}
        </button>
        <button
          type="button"
          className={`kairo-icon-btn ${searchOpen ? "active" : ""}`}
          onClick={onToggleSearch}
          title={`${t.search.buttonTitle} (Ctrl+F)`}
        >
          <Search size={15} />
        </button>
        <button type="button" className="kairo-icon-btn" onClick={onFitToScreen} title={t.menu.fitToScreen}>
          <Maximize2 size={15} />
        </button>
        <button
          type="button"
          className={`kairo-icon-btn ${minimapOpen ? "active" : ""}`}
          onClick={onToggleMinimap}
          title={t.menu.minimap}
        >
          <Map size={15} />
        </button>
        <div className="kairo-topbar-sep" />
        <div className="kairo-zoom-group">
          <button type="button" className="kairo-icon-btn" onClick={() => onZoomBy(1 / 1.25)} title={t.menu.zoomOut}>
            <Minus size={15} />
          </button>
          <button type="button" className="kairo-zoom-value" onClick={onResetZoom} title={t.menu.resetZoom}>
            {zoomPercent}%
          </button>
          <button type="button" className="kairo-icon-btn" onClick={() => onZoomBy(1.25)} title={t.menu.zoomIn}>
            <Plus size={15} />
          </button>
        </div>
        <div className="kairo-topbar-sep" />
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={onToggleUiTheme}
          title={`${t.menu.uiTheme}: ${uiTheme === "dark" ? t.menu.themeDark : t.menu.themeLight}`}
        >
          {uiTheme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
        </button>
        <button
          type="button"
          className="kairo-icon-btn"
          onClick={() => onLanguageChange(language === "pt-BR" ? "en" : "pt-BR")}
          title={`${t.menu.language}: ${language === "pt-BR" ? "PT-BR" : "EN"}`}
        >
          <Globe size={15} />
        </button>
      </div>
    </>
  );
};
